// src/Projects.jsx
import React, { useState, useEffect, useMemo } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useNavigate } from 'react-router-dom';
import { exportToExcel } from './utils/exportUtils';
import AddClientModal from './components/AddClientModal';
import AddArchitectModal from './components/AddArchitectModal';

import { useProjects } from './hooks/useProjects';
import { projectService } from './services/projectService';
import { formatDate, formatDateTime } from './utils/dateUtils';

export default function Projects() {
  const navigate = useNavigate();

  // API Configuration (for remaining direct API calls)
  const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  const getAuthHeaders = () => {
    const token = localStorage.getItem('authToken');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // ─── Use Hook ───────────────────────────────────────────────────────────
  const {
    projects,
    total,
    loading,
    page,
    limit,
    search,
    statusFilter,
    dateFrom,
    dateTo,
    clients,
    architects,
    planTypes,
    phases,
    setPage,
    setLimit,
    setSearch,
    setStatusFilter,
    setDateFrom,
    setDateTo,
    createProject,
    updateProject,
    deleteProject,
    createClient,
    createArchitect,
    generatePlanCode,
    linkPlanToProject,
    refreshProjects: fetchProjects,
  } = useProjects();

  // Export controls (local state as they are specific to export UI)
  const [exportDateFrom, setExportDateFrom] = useState('');
  const [exportDateTo, setExportDateTo] = useState('');
  const [exportDateType, setExportDateType] = useState('completed');

  // ─── Modal Visibility ───────────────────────────────────────────────────
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddClientModal, setShowAddClientModal] = useState(false);
  const [showAddArchitectModal, setShowAddArchitectModal] = useState(false);
  const [showPlanCodeModal, setShowPlanCodeModal] = useState(false);
  const [generatedPlanCode, setGeneratedPlanCode] = useState('');
  const [pendingProjectData, setPendingProjectData] = useState(null);

  // ─── Form State ─────────────────────────────────────────────────────────
  const emptyProj = {
    name: '',
    description: '',
    totalCost: '',
    client: '',
    architectId: '',
    projectCode: '',
    planType: '',
    phase: '',
  };
  const [newProject, setNewProject] = useState(emptyProj);
  const [editProject, setEditProject] = useState({ _id: '', ...emptyProj, completed: false });
  const [clientSearch, setClientSearch] = useState('');
  const [architectSearch, setArchitectSearch] = useState('');
  const [editClientSearch, setEditClientSearch] = useState('');
  const [editArchitectSearch, setEditArchitectSearch] = useState('');
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [showArchitectDropdown, setShowArchitectDropdown] = useState(false);
  const [showEditClientDropdown, setShowEditClientDropdown] = useState(false);
  const [showEditArchitectDropdown, setShowEditArchitectDropdown] = useState(false);

  // ─── Loading & Validation ───────────────────────────────────────────────
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [isUpdatingProject, setIsUpdatingProject] = useState(false);
  const [isCreatingClient, setIsCreatingClient] = useState(false);
  const [isCreatingArchitect, setIsCreatingArchitect] = useState(false);
  const [projectErrors, setProjectErrors] = useState({});
  const [editProjectErrors, setEditProjectErrors] = useState({});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [isDeletingProject, setIsDeletingProject] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // ─── Documents & Correspondence ─────────────────────────────────────────
  const [projectDocuments, setProjectDocuments] = useState([]);
  const [showDocumentsModal, setShowDocumentsModal] = useState(false);
  const [selectedProjectForDocs, setSelectedProjectForDocs] = useState(null);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
  const [isUploadingDocument, setIsUploadingDocument] = useState(false);
  const [newDocument, setNewDocument] = useState({
    file: null,
    documentType: 'Lettre de réserve',
    administrationSource: '',
    receivedDate: new Date().toISOString().split('T')[0],
    status: 'En attente',
    priority: 'Normale',
    notes: '',
  });
  const [editingDocument, setEditingDocument] = useState(null);
  const [previewDocument, setPreviewDocument] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // ─── Architect Transfer ─────────────────────────────────────────────────
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [projectToTransfer, setProjectToTransfer] = useState(null);
  const [transferArchitectId, setTransferArchitectId] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [architectHistory, setArchitectHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // ─── Helper Functions ───────────────────────────────────────────────────

  // ─── Export PDF Handler ─────────────────────────────────────────────────
  const handleExportPDF = async () => {
    try {
      const params = {
        page: 1,
        limit: 10000,
        search: search || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      };

      const json = await projectService.getAll(params);
      let exportList = Array.isArray(json) ? json : json.data || [];

      if (exportDateFrom || exportDateTo) {
        exportList = exportList.filter(p => {
          let dateValue;
          if (exportDateType === 'completed') {
            if (!p.completed) return false;
            dateValue = p.completedAt;
          } else {
            dateValue = p.createdAt;
          }
          if (!dateValue) return false;
          const checkDate = new Date(dateValue);
          if (exportDateFrom && checkDate < new Date(exportDateFrom)) return false;
          if (exportDateTo && checkDate > new Date(exportDateTo + 'T23:59:59')) return false;
          return true;
        });
      }
      exportList.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0);
        const dateB = new Date(b.createdAt || 0);
        return dateA - dateB;
      });
      const doc = new jsPDF();
      doc.text('Projects List', 14, 14);
      autoTable(doc, {
        startY: 22,
        head: [
          [
            'Project Name',
            'Client',
            'Architect',
            'Price',
            'Remaining',
            'Created At',
            'Completed At',
            'Status',
          ],
        ],
        body: exportList.map(p => {
          const client = clients.find(c => c._id === p.clientId);
          const architect = architects.find(a => a._id === p.architectId);
          return [
            (p.name || '').toUpperCase(),
            client
              ? `${client.firstName} ${client.lastName}`.toUpperCase()
              : (p.client || '—').toUpperCase(),
            architect ? architect.firstName.toUpperCase() : (p.architect || '—').toUpperCase(),
            p.totalCost,
            p.remainingBalance,
            formatDateTime(p.createdAt),
            formatDateTime(p.completedAt),
            p.completed ? 'Completed' : 'Ongoing',
          ];
        }),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [41, 128, 185] },
      });
      doc.save('projects.pdf');
    } catch (err) {
      console.error(err);
      toast.error("Échec de l'exportation PDF");
    }
  };

  // ─── Export Excel Handler ───────────────────────────────────────────────
  const handleExportExcel = async () => {
    try {
      const params = {
        page: 1,
        limit: 10000,
        search: search || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      };

      const json = await projectService.getAll(params);
      let exportList = Array.isArray(json) ? json : json.data || [];

      // Filter by date if needed
      if (exportDateFrom || exportDateTo) {
        exportList = exportList.filter(p => {
          let dateValue;
          if (exportDateType === 'completed') {
            if (!p.completed) return false;
            dateValue = p.completedAt;
          } else {
            dateValue = p.createdAt;
          }
          if (!dateValue) return false;
          const checkDate = new Date(dateValue);
          if (exportDateFrom && checkDate < new Date(exportDateFrom)) return false;
          if (exportDateTo && checkDate > new Date(exportDateTo + 'T23:59:59')) return false;
          return true;
        });
      }

      // Prepare data for Excel
      const excelData = exportList.map(p => ({
        'Project Name': p.name,
        Client: p.client || 'N/A',
        Architect: p.architect || 'N/A',
        'Total Cost': p.totalCost,
        'Remaining Balance': p.remainingBalance || 0,
        Status: p.completed ? 'Completed' : 'Ongoing',
        'Created Date': formatDate(p.createdAt),
        'Completed Date': p.completedAt ? formatDate(p.completedAt) : 'N/A',
      }));

      exportToExcel(excelData, 'projects');
      toast.success(`${excelData.length} projets exportés vers Excel`);
    } catch (err) {
      console.error(err);
      toast.error("Échec de l'exportation Excel");
    }
  };

  // ─── Escape Key to Close Modals ─────────────────────────────────────────
  useEffect(() => {
    const handleEsc = e => {
      if (e.key === 'Escape') {
        setShowAddModal(false);
        setShowEditModal(false);
        setShowAddClientModal(false);
        setShowAddArchitectModal(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  // ─── Filtered Lists (using firstName/lastName) ──────────────────────────
  const filteredClients = useMemo(
    () =>
      clients.filter(c => {
        const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim();
        return fullName.toLowerCase().includes(clientSearch.toLowerCase());
      }),
    [clients, clientSearch]
  );

  const filteredArchitects = useMemo(
    () =>
      architects.filter(a =>
        (a.firstName || '').toLowerCase().includes(architectSearch.toLowerCase())
      ),
    [architects, architectSearch]
  );

  const editFilteredClients = useMemo(
    () =>
      clients.filter(c => {
        const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim();
        return fullName.toLowerCase().includes(editClientSearch.toLowerCase());
      }),
    [clients, editClientSearch]
  );

  const editFilteredArchitects = useMemo(
    () =>
      architects.filter(a =>
        (a.firstName || '').toLowerCase().includes(editArchitectSearch.toLowerCase())
      ),
    [architects, editArchitectSearch]
  );

  // ─── Validation ─────────────────────────────────────────────────────────
  const validateProject = proj => {
    const errors = {};
    if (!proj.name?.trim()) errors.name = 'Le nom du projet est requis';
    if (!proj.totalCost) errors.totalCost = 'Le prix est requis';
    if (!proj.architectId) errors.architect = "L'architecte est requis";
    if (!proj.client?.trim()) errors.client = 'Le nom du client est requis';
    return errors;
  };

  // ─── Generate Plan Code Preview ─────────────────────────────────────────
  const handleGeneratePlanCode = async () => {
    const errors = validateProject(newProject);
    setProjectErrors(errors);
    if (Object.keys(errors).length > 0) return;

    // Check if plan code fields are provided
    if (
      !newProject.projectCode ||
      !newProject.planType ||
      !newProject.phase ||
      !newProject.client ||
      !newProject.architectId
    ) {
      handleFinalCreate();
      return;
    }

    setIsCreatingProject(true);
    try {
      const architect = architects.find(a => a._id === newProject.architectId);

      if (architect) {
        const planPayload = {
          clientName: newProject.client,
          projectCode: newProject.projectCode,
          planType: newProject.planType,
          phase: newProject.phase,
          architectName: architect.firstName,
        };

        const planData = await generatePlanCode(planPayload);

        if (planData && planData.generatedCode) {
          setGeneratedPlanCode(planData.generatedCode);
          setPendingProjectData({
            ...newProject,
            planNumber: planData.planNumber,
            generatedPlanCode: planData.generatedCode,
          });
          setTimeout(() => setShowPlanCodeModal(true), 50);
        }
      } else {
        toast.error('Architecte non trouvé');
      }
    } finally {
      setIsCreatingProject(false);
    }
  };

  // ─── Final Project Creation ─────────────────────────────────────────────
  const handleFinalCreate = async () => {
    setIsCreatingProject(true);
    try {
      const projectData = pendingProjectData || newProject;
      const createdProject = await createProject({
        ...projectData,
        client: projectData.client || '',
      });

      if (createdProject) {
        // If a plan code was generated, link it to the newly created project
        if (projectData.generatedPlanCode && createdProject._id) {
          await linkPlanToProject(
            projectData.generatedPlanCode,
            createdProject._id,
            createdProject.name
          );
        }
        
        setShowAddModal(false);
        setShowPlanCodeModal(false);
        setProjectErrors({});
        setGeneratedPlanCode('');
        setPendingProjectData(null);
      }
    } finally {
      setIsCreatingProject(false);
    }
  };

  // ─── Copy Plan Code ─────────────────────────────────────────────────────
  const handleCopyPlanCode = () => {
    navigator.clipboard.writeText(generatedPlanCode);
    toast.success('Code de plan copié dans le presse-papiers !');
  };

  // ─── Cancel Plan Code ───────────────────────────────────────────────────
  const handleCancelPlanCode = () => {
    setShowPlanCodeModal(false);
    setGeneratedPlanCode('');
    // Keep the modal open for modifications
  };

  // ─── Client Creation Handler ────────────────────────────────────────────
  const handleCreateClient = async clientData => {
    setIsCreatingClient(true);
    try {
      const newClient = await createClient(clientData);
      if (newClient) {
        setNewProject({ ...newProject, client: `${newClient.firstName} ${newClient.lastName}` });
        setShowAddClientModal(false);
      }
    } finally {
      setIsCreatingClient(false);
    }
  };

  // ─── Architect Creation Handler ─────────────────────────────────────────
  const handleCreateArchitect = async architectData => {
    setIsCreatingArchitect(true);
    try {
      const newArchitect = await createArchitect(architectData);
      if (newArchitect) {
        setNewProject({ ...newProject, architectId: newArchitect._id });
        setArchitectSearch(newArchitect.firstName);
        setShowAddArchitectModal(false);
      }
    } finally {
      setIsCreatingArchitect(false);
    }
  };

  // ─── Edit Handlers ──────────────────────────────────────────────────────
  const openEdit = p => {
    setEditProject({ ...p });
    const client = clients.find(c => c._id === p.clientId);
    const clientName = client ? `${client.firstName} ${client.lastName}`.trim() : p.client || '';
    const architect = architects.find(a => a._id === p.architectId);
    const architectName = architect ? architect.firstName : p.architect || '';
    setEditClientSearch(clientName);
    setEditArchitectSearch(architectName);
    setShowEditModal(true);
    setEditProjectErrors({});
  };

  const handleUpdate = async () => {
    const errors = validateProject(editProject, true);
    setEditProjectErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setIsUpdatingProject(true);
    try {
      const success = await updateProject(editProject._id, {
        ...editProject,
        client: editProject.client || '',
      });
      if (success) {
        setShowEditModal(false);
        setEditProjectErrors({});
      }
    } finally {
      setIsUpdatingProject(false);
    }
  };

  // ─── Delete Project Handler with Password Validation ────────────────────
  const handleDeleteProject = async () => {
    if (!deletePassword.trim()) {
      setDeleteError('Le mot de passe est requis');
      return;
    }

    setIsDeletingProject(true);
    setDeleteError('');

    try {
      const success = await deleteProject(editProject._id, deletePassword);

      if (success) {
        setShowEditModal(false);
        setShowDeleteConfirm(false);
        setDeletePassword('');
      } else {
        setDeleteError('Échec de la suppression');
      }
    } finally {
      setIsDeletingProject(false);
    }
  };

  const openAdd = () => {
    setNewProject(emptyProj);
    setClientSearch('');
    setArchitectSearch('');
    setShowAddModal(true);
    setProjectErrors({});
  };

  // ─── Document Management Functions ──────────────────────────────────────
  const fetchProjectDocuments = async projectId => {
    setIsLoadingDocuments(true);
    try {
      const res = await fetch(`${API_BASE}/api/documents/${projectId}/documents`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const docs = await res.json();
        setProjectDocuments(docs);
      } else {
        toast.error('Échec du chargement des documents');
      }
    } catch (err) {
      console.error('Error fetching documents:', err);
      toast.error('Erreur réseau');
    } finally {
      setIsLoadingDocuments(false);
    }
  };

  const handleOpenDocuments = project => {
    setSelectedProjectForDocs(project);
    setShowDocumentsModal(true);
    fetchProjectDocuments(project._id);
  };

  const handleCloseDocuments = () => {
    setShowDocumentsModal(false);
    setSelectedProjectForDocs(null);
    setProjectDocuments([]);
    setNewDocument({
      file: null,
      documentType: 'Lettre de réserve',
      administrationSource: '',
      receivedDate: new Date().toISOString().split('T')[0],
      status: 'En attente',
      priority: 'Normale',
      notes: '',
    });
    setEditingDocument(null);
  };

  const handleUploadDocument = async () => {
    if (!newDocument.file) {
      toast.error('Veuillez sélectionner un fichier');
      return;
    }

    setIsUploadingDocument(true);
    const formData = new FormData();
    formData.append('document', newDocument.file);
    formData.append('documentType', newDocument.documentType);
    formData.append('administrationSource', newDocument.administrationSource);
    formData.append('receivedDate', newDocument.receivedDate);
    formData.append('status', newDocument.status);
    formData.append('priority', newDocument.priority);
    formData.append('notes', newDocument.notes);

    try {
      const token = localStorage.getItem('authToken');
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE}/api/documents/${selectedProjectForDocs._id}/documents`, {
        method: 'POST',
        headers: headers,
        body: formData,
      });

      if (res.ok) {
        toast.success('Document téléchargé avec succès !');
        setNewDocument({
          file: null,
          documentType: 'Lettre de réserve',
          administrationSource: '',
          receivedDate: new Date().toISOString().split('T')[0],
          status: 'En attente',
          priority: 'Normale',
          notes: '',
        });
        document.getElementById('documentFileInput').value = '';
        fetchProjectDocuments(selectedProjectForDocs._id);
      } else {
        const err = await res.json();
        toast.error(err.error || 'Échec du téléchargement');
      }
    } catch (err) {
      console.error('Upload error:', err);
      toast.error('Erreur réseau');
    } finally {
      setIsUploadingDocument(false);
    }
  };

  const handleUpdateDocument = async docId => {
    try {
      const res = await fetch(`${API_BASE}/api/documents/${docId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify(editingDocument),
      });

      if (res.ok) {
        toast.success('Document mis à jour avec succès !');
        setEditingDocument(null);
        fetchProjectDocuments(selectedProjectForDocs._id);
      } else {
        toast.error('Échec de la mise à jour');
      }
    } catch (err) {
      console.error('Update error:', err);
      toast.error('Erreur réseau');
    }
  };

  const handleDeleteDocument = async docId => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) return;

    try {
      const res = await fetch(`${API_BASE}/api/documents/${docId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        toast.success('Document supprimé avec succès !');
        fetchProjectDocuments(selectedProjectForDocs._id);
      } else {
        toast.error('Échec de la suppression');
      }
    } catch (err) {
      console.error('Delete error:', err);
      toast.error('Erreur réseau');
    }
  };

  const handleDownloadDocument = docId => {
    window.open(`${API_BASE}/api/documents/${docId}/download`, '_blank');
  };

  const handlePreviewDocument = async doc => {
    // Pour les PDFs et images, on va charger le fichier comme blob et créer une URL locale
    if (doc.mimeType?.includes('pdf') || doc.mimeType?.includes('image')) {
      try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE}/api/documents/${doc._id}/download`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Preview error:', response.status, errorText);
          toast.error(`Erreur lors du chargement du fichier: ${response.status}`);
          return;
        }

        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        setPreviewDocument({ ...doc, blobUrl });
        setShowPreviewModal(true);
      } catch (error) {
        console.error('Error loading file:', error);
        toast.error('Erreur lors du chargement du fichier');
      }
    } else {
      // Pour les autres types de fichiers
      setPreviewDocument(doc);
      setShowPreviewModal(true);
    }
  };

  const handleClosePreview = () => {
    // Libérer l'URL blob si elle existe
    if (previewDocument?.blobUrl) {
      URL.revokeObjectURL(previewDocument.blobUrl);
    }
    setShowPreviewModal(false);
    setPreviewDocument(null);
  };

  // ─── Architect Transfer Functions ───────────────────────────────────────
  const handleOpenTransfer = async project => {
    setProjectToTransfer(project);
    setTransferArchitectId(project.architectId?._id || '');
    setTransferReason('');
    setShowTransferModal(true);
    setIsLoadingHistory(true);

    // Charger l'historique automatiquement
    try {
      const res = await fetch(`${API_BASE}/api/projects/${project._id}/architect-history`, {
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        const data = await res.json();
        setArchitectHistory(data.architectHistory || []);
      }
    } catch (err) {
      console.error('Error fetching history:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleCloseTransfer = () => {
    setShowTransferModal(false);
    setProjectToTransfer(null);
    setTransferArchitectId('');
    setTransferReason('');
    setArchitectHistory([]);
  };

  const handleTransferArchitect = async () => {
    if (!transferArchitectId) {
      toast.error('Veuillez sélectionner un architecte');
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/api/projects/${projectToTransfer._id}/transfer-architect`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            newArchitectId: transferArchitectId,
            reason: transferReason || 'Non spécifié',
          }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        toast.error(errorData.error || 'Échec du transfert');
        return;
      }

      const data = await res.json();
      toast.success(data.message || 'Architecte transféré avec succès');

      // Refresh projects list
      fetchProjects();
      handleCloseTransfer();
    } catch (err) {
      console.error('Transfer architect error:', err);
      toast.error('Erreur réseau');
    }
  };

  // ─── Sort & Filter Projects ─────────────────────────────────────────────
  const sortedProjects = useMemo(() => {
    let filtered = projects;
    if (search.trim()) {
      const s = search.trim().toLowerCase();
      filtered = projects.filter(p => {
        const projectNameMatch = p.name?.toLowerCase().includes(s);
        const client = clients.find(c => c._id === p.clientId);
        const clientName = client
          ? `${client.firstName} ${client.lastName}`.toLowerCase()
          : (p.client || '').toLowerCase();
        const clientNameMatch = clientName.includes(s);
        const architect = architects.find(a => a._id === p.architectId);
        const architectName = architect
          ? architect.firstName.toLowerCase()
          : (p.architect || '').toLowerCase();
        const architectMatch = architectName.includes(s);
        return projectNameMatch || clientNameMatch || architectMatch;
      });
    }
    return filtered;
  }, [projects, search, clients, architects]);

  // ─── Pagination ─────────────────────────────────────────────────────────
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div
          className="absolute top-1/2 -left-40 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: '1s' }}
        ></div>
        <div
          className="absolute -bottom-40 right-1/3 w-80 h-80 bg-pink-500/20 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: '2s' }}
        ></div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6 md:p-8 overflow-auto relative z-10">
        {/* Header */}
        <div className="max-w-[98%] mx-auto">
          <div className="flex justify-between items-center mb-8 gap-4 flex-wrap">
            <button
              onClick={() => navigate(-1)}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-lg rounded-xl shadow-lg font-semibold transition-all duration-300 text-white border border-white/20 transform hover:scale-105"
            >
              ← Back
            </button>
            <h1 className="text-4xl font-extrabold text-white drop-shadow-lg">✨ Projects</h1>
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/')}
                className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-lg rounded-xl shadow-lg font-semibold transition-all duration-300 text-white border border-white/20 transform hover:scale-105"
              >
                🏠 Home
              </button>

              {/* Export Controls */}
              <div className="bg-white/10 backdrop-blur-xl p-4 rounded-xl border border-white/20">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-white/70">Filtrer par :</span>
                  <label className="flex items-center gap-1">
                    <input
                      type="radio"
                      name="dateType"
                      checked={exportDateType === 'created'}
                      onChange={() => setExportDateType('created')}
                      className="h-3 w-3 accent-purple-500"
                    />
                    <span className="text-xs text-white/80">Création</span>
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="radio"
                      name="dateType"
                      checked={exportDateType === 'completed'}
                      onChange={() => setExportDateType('completed')}
                      className="h-3 w-3 accent-purple-500"
                    />
                    <span className="text-xs text-white/80">Achèvement</span>
                  </label>
                </div>
                <div className="flex gap-2 items-center">
                  <input
                    type="date"
                    value={exportDateFrom}
                    onChange={e => setExportDateFrom(e.target.value)}
                    className="border border-white/20 rounded-lg px-2 py-1 text-xs bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-purple-500/50"
                  />
                  <span className="text-white/60 text-xs">à</span>
                  <input
                    type="date"
                    value={exportDateTo}
                    onChange={e => setExportDateTo(e.target.value)}
                    className="border border-white/20 rounded-lg px-2 py-1 text-xs bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-purple-500/50"
                  />
                  <button
                    onClick={handleExportPDF}
                    className="ml-2 px-3 py-1 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded text-xs font-semibold shadow transition-all transform hover:scale-105"
                  >
                    📄 Exporter PDF
                  </button>
                  <button
                    onClick={handleExportExcel}
                    className="ml-2 px-3 py-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white rounded text-xs font-semibold shadow transition-all transform hover:scale-105"
                  >
                    📊 Exporter Excel
                  </button>
                </div>
                <p className="text-xs text-white/50 mt-1">
                  {exportDateType === 'completed'
                    ? "Projets terminés par date d'achèvement"
                    : 'Tous les projets par date de création'}
                </p>
              </div>
            </div>
          </div>

          {/* Filters & Controls */}
          <div className="flex flex-wrap gap-4 mb-6 items-center">
            <button
              onClick={openAdd}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105"
            >
              ✨ + Nouveau projet
            </button>
            <input
              type="text"
              placeholder="Rechercher projet, client ou architecte..."
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="border border-white/20 rounded-xl px-4 py-3 text-white bg-white/5 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all flex-1"
            />
            <input
              type="date"
              value={dateFrom}
              onChange={e => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="border border-white/20 rounded-xl px-4 py-3 text-white bg-white/5 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
            />
            <input
              type="date"
              value={dateTo}
              onChange={e => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="border border-white/20 rounded-xl px-4 py-3 text-white bg-white/5 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
            />
            <select
              value={statusFilter}
              onChange={e => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="border border-white/20 rounded-xl px-4 py-3 text-white bg-white/5 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
            >
              <option value="all" className="text-gray-800">
                Tous
              </option>
              <option value="ongoing" className="text-gray-800">
                En cours
              </option>
              <option value="completed" className="text-gray-800">
                Terminés
              </option>
            </select>
            <select
              value={limit}
              onChange={e => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="border border-white/20 rounded-xl px-4 py-3 text-white bg-white/5 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
            >
              {[5, 10, 20, 50].map(n => (
                <option key={n} value={n} className="text-gray-800">
                  {n} / page
                </option>
              ))}
            </select>
          </div>

          {/* Table */}
          {loading ? (
            <div className="text-center py-16">
              <div className="inline-flex items-center gap-3 px-8 py-4 bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20">
                <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span className="text-xl text-white font-semibold">Chargement des projets...</span>
              </div>
            </div>
          ) : (
            <div className="bg-white/10 backdrop-blur-2xl rounded-2xl shadow-2xl overflow-hidden border border-white/20">
              <div className="overflow-x-auto">
                <table className="min-w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white/5 backdrop-blur-sm text-white text-sm">
                      {[
                        'Nom du projet',
                        'Client',
                        'Architecte',
                        'Code Plan',
                        'Prix',
                        'Crédit',
                        'Créé le',
                        'Statut',
                        'Actions',
                      ].map(h => (
                        <th
                          key={h}
                          className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-xs"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sortedProjects.length === 0 ? (
                      <tr>
                        <td colSpan="9" className="p-8 text-center text-white/60">
                          Aucun projet trouvé.
                        </td>
                      </tr>
                    ) : (
                      sortedProjects.map(p => (
                        <tr
                          key={p._id}
                          className="even:bg-white/5 hover:bg-white/10 transition-colors border-b border-white/5"
                        >
                          <td
                            className={`p-4 ${p.completed ? 'text-green-300 font-bold' : 'text-white'}`}
                          >
                            {(p.name || '').toUpperCase()}
                          </td>
                          <td className="p-4 text-white/90">
                            {(() => {
                              console.log(`Project ${p.name} client data:`, {
                                client: p.client,
                                clientId: p.clientId,
                              });
                              // Prioritize direct client name field first (check if not empty)
                              if (p.client && p.client.trim()) return p.client.toUpperCase();
                              // Fallback to clientId lookup
                              if (p.clientId) {
                                const client = clients.find(c => c._id === p.clientId);
                                return client
                                  ? `${client.firstName} ${client.lastName}`.toUpperCase()
                                  : '—';
                              }
                              return '—';
                            })()}
                          </td>
                          <td className="p-4 text-white/90">
                            {p.architectId
                              ? (() => {
                                const architect = architects.find(a => a._id === p.architectId);
                                return architect
                                  ? architect.firstName.toUpperCase()
                                  : (p.architect || '—').toUpperCase();
                              })()
                              : (p.architect || '—').toUpperCase()}
                          </td>
                          <td className="p-4">
                            {p.generatedPlanCode ? (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => navigate(`/codification?search=${encodeURIComponent(p.generatedPlanCode)}`)}
                                  className="font-mono text-xs text-purple-300 bg-purple-500/20 px-2 py-1 rounded hover:bg-purple-500/40 transition-colors cursor-pointer"
                                  title="Voir dans Codification"
                                >
                                  {p.generatedPlanCode}
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigator.clipboard.writeText(p.generatedPlanCode);
                                    toast.success('Code copié !');
                                  }}
                                  className="text-white/50 hover:text-white transition-colors p-1"
                                  title="Copier le code"
                                >
                                  📋
                                </button>
                              </div>
                            ) : (
                              <span className="text-white/30 text-xs">—</span>
                            )}
                          </td>
                          <td className="p-4 text-white font-semibold">{p.totalCost}</td>
                          <td className="p-4 text-white font-semibold">{p.remainingBalance}</td>
                          <td className="p-4 text-white/80">{formatDateTime(p.createdAt)}</td>
                          <td className="p-4 text-center">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap ${p.completed
                                ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                                : 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                                }`}
                            >
                              {p.completed ? 'Terminé' : 'En cours'}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex flex-col gap-2">
                              <div className="flex gap-2">
                                <button
                                  onClick={() => openEdit(p)}
                                  className="px-3 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-lg text-sm font-semibold shadow transition-all transform hover:scale-105 whitespace-nowrap flex-1"
                                >
                                  ✏️ Modifier
                                </button>
                                <button
                                  onClick={() => navigate(`/projects/${p._id}/payments`)}
                                  className="px-3 py-2 bg-gradient-to-r from-yellow-600 to-amber-600 hover:from-yellow-500 hover:to-amber-500 text-white rounded-lg text-sm font-semibold shadow transition-all transform hover:scale-105 whitespace-nowrap flex-1"
                                >
                                  💰 Paiements
                                </button>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleOpenDocuments(p)}
                                  className="px-3 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-lg text-sm font-semibold shadow transition-all transform hover:scale-105 whitespace-nowrap flex-1"
                                >
                                  📄 Documents
                                </button>
                                <button
                                  onClick={() => handleOpenTransfer(p)}
                                  className="px-3 py-2 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white rounded-lg text-sm font-semibold shadow transition-all transform hover:scale-105 whitespace-nowrap flex-1"
                                  title="Transférer à un autre architecte"
                                >
                                  🔄 Transférer
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-4 mt-6">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl disabled:opacity-50 transition-all backdrop-blur-sm border border-white/20"
              >
                Préc.
              </button>
              <span className="text-white/80 font-medium">
                Page {page} sur {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl disabled:opacity-50 transition-all backdrop-blur-sm border border-white/20"
              >
                Suiv.
              </button>
            </div>
          )}
        </div>
      </div>

      {/* MODALS - Glassmorphism Style */}
      {showAddModal && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowAddModal(false)}
        >
          <div className="bg-white/10 backdrop-blur-2xl p-6 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto border border-white/20 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-bold mb-5 text-white">✨ Nouveau projet</h3>

            <div className="space-y-4">
              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">
                  Nom du projet *
                </label>
                <input
                  name="name"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={newProject.name}
                  onChange={e => {
                    setNewProject({ ...newProject, name: e.target.value });
                    setProjectErrors({ ...projectErrors, name: '' });
                  }}
                />
                {projectErrors.name && (
                  <p className="text-rose-400 text-sm mt-1">{projectErrors.name}</p>
                )}
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Description</label>
                <input
                  name="description"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={newProject.description}
                  onChange={e => setNewProject({ ...newProject, description: e.target.value })}
                />
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Prix *</label>
                <input
                  name="totalCost"
                  type="number"
                  min="0"
                  step="0.01"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={newProject.totalCost}
                  onChange={e => {
                    setNewProject({ ...newProject, totalCost: e.target.value });
                    setProjectErrors({ ...projectErrors, totalCost: '' });
                  }}
                />
                {projectErrors.totalCost && (
                  <p className="text-rose-400 text-sm mt-1">{projectErrors.totalCost}</p>
                )}
              </div>

              {/* Client */}
              <div className="relative">
                <label className="block mb-2 text-white/80 text-sm font-medium">
                  Nom du client *
                </label>
                <input
                  name="client"
                  type="text"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={clientSearch}
                  onChange={e => {
                    setClientSearch(e.target.value);
                    setNewProject({ ...newProject, client: e.target.value });
                    setProjectErrors({ ...projectErrors, client: '' });
                    setShowClientDropdown(true);
                  }}
                  onFocus={() => setShowClientDropdown(true)}
                  onBlur={() => setTimeout(() => setShowClientDropdown(false), 200)}
                  placeholder="Tapez pour rechercher ou ajouter"
                  required
                />
                {showClientDropdown && clientSearch && filteredClients.length > 0 && (
                  <ul className="absolute z-10 w-full border border-white/20 rounded-xl mt-2 max-h-40 overflow-auto bg-slate-800 shadow-lg">
                    {filteredClients.map(c => (
                      <li
                        key={c._id}
                        className="px-4 py-2.5 hover:bg-white/10 cursor-pointer border-b border-white/10 last:border-b-0 text-white transition-colors"
                        onClick={() => {
                          const fullName = `${c.firstName} ${c.lastName}`;
                          setClientSearch(fullName);
                          setNewProject({ ...newProject, client: fullName });
                          setShowClientDropdown(false);
                        }}
                      >
                        {c.firstName} {c.lastName}
                      </li>
                    ))}
                  </ul>
                )}
                {showClientDropdown && clientSearch && filteredClients.length === 0 && (
                  <p className="text-sm text-white/60 mt-2 italic">
                    Aucun client trouvé.{' '}
                    <button
                      type="button"
                      onClick={() => setShowAddClientModal(true)}
                      className="text-cyan-400 hover:text-cyan-300 underline decoration-2 underline-offset-2 transition-colors"
                    >
                      + Ajouter un nouveau client
                    </button>
                  </p>
                )}
                {projectErrors.client && (
                  <p className="text-rose-400 text-sm mt-1">{projectErrors.client}</p>
                )}
              </div>

              {/* Architect */}
              <div className="relative">
                <label className="block mb-2 text-white/80 text-sm font-medium">Architecte *</label>
                <input
                  name="architect"
                  type="text"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={architectSearch}
                  onChange={e => {
                    setArchitectSearch(e.target.value);
                    setNewProject({ ...newProject, architectId: '' });
                    setProjectErrors({ ...projectErrors, architect: '' });
                    setShowArchitectDropdown(true);
                  }}
                  onFocus={() => setShowArchitectDropdown(true)}
                  onBlur={() => setTimeout(() => setShowArchitectDropdown(false), 200)}
                  placeholder="Tapez pour rechercher ou ajouter"
                  required
                />
                {showArchitectDropdown && architectSearch && filteredArchitects.length > 0 && (
                  <ul className="absolute z-10 w-full border border-white/20 rounded-xl mt-2 max-h-40 overflow-auto bg-slate-800 shadow-lg">
                    {filteredArchitects.map(a => (
                      <li
                        key={a._id}
                        className="px-4 py-2.5 hover:bg-white/10 cursor-pointer border-b border-white/10 last:border-b-0 text-white transition-colors"
                        onClick={() => {
                          setArchitectSearch(a.firstName);
                          setNewProject({ ...newProject, architectId: a._id });
                          setShowArchitectDropdown(false);
                        }}
                      >
                        {a.firstName} {a.lastName}
                      </li>
                    ))}
                  </ul>
                )}
                {showArchitectDropdown && architectSearch && filteredArchitects.length === 0 && (
                  <p className="text-sm text-white/60 mt-2 italic">
                    Aucun architecte trouvé.{' '}
                    <button
                      type="button"
                      onClick={() => setShowAddArchitectModal(true)}
                      className="text-cyan-400 hover:text-cyan-300 underline decoration-2 underline-offset-2 transition-colors"
                    >
                      + Ajouter un nouvel architecte
                    </button>
                  </p>
                )}
                {projectErrors.architect && (
                  <p className="text-rose-400 text-sm mt-1">{projectErrors.architect}</p>
                )}
              </div>

              {/* Project Code */}
              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">
                  Code du projet * <span className="text-white/50 text-xs">(ex: VILL, BURG)</span>
                </label>
                <input
                  name="projectCode"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={newProject.projectCode}
                  onChange={e =>
                    setNewProject({ ...newProject, projectCode: e.target.value.toUpperCase() })
                  }
                  placeholder="VILL"
                />
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">
                  Type de plan *
                </label>
                <select
                  name="planType"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={newProject.planType}
                  onChange={e => setNewProject({ ...newProject, planType: e.target.value })}
                  required
                >
                  <option value="" className="bg-slate-800">
                    Sélectionner le type de plan
                  </option>
                  {planTypes.map((type, idx) => (
                    <option key={idx} value={type} className="bg-slate-800">
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Phase *</label>
                <select
                  name="phase"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={newProject.phase}
                  onChange={e => setNewProject({ ...newProject, phase: e.target.value })}
                  required
                >
                  <option value="" className="bg-slate-800">
                    Sélectionner la phase
                  </option>
                  {phases.map((ph, idx) => (
                    <option key={idx} value={ph} className="bg-slate-800">
                      {ph}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl px-4 py-3">
                <p className="text-blue-300 text-sm">
                  ℹ️ <strong>Numéro de plan</strong> sera généré automatiquement en fonction des
                  plans existants
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleGeneratePlanCode}
                disabled={isCreatingProject}
                className="flex-1 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white rounded-xl font-semibold shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCreatingProject ? 'Création...' : '✨ Créer le projet'}
              </button>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewProject(emptyProj);
                  setProjectErrors({});
                }}
                disabled={isCreatingProject}
                className="flex-1 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all disabled:opacity-50"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal - KEEPING THE SEARCHABLE VERSION FOR EDIT */}
      {showEditModal && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}
        >
          <div className="bg-white/10 backdrop-blur-2xl p-6 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto border border-white/20 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-bold mb-5 text-white">✏️ Modifier le projet</h3>

            <div className="space-y-4">
              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">
                  Nom du projet *
                </label>
                <input
                  name="name"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editProject.name}
                  onChange={e => {
                    setEditProject({ ...editProject, name: e.target.value });
                    setEditProjectErrors({ ...editProjectErrors, name: '' });
                  }}
                />
                {editProjectErrors.name && (
                  <p className="text-rose-400 text-sm mt-1">{editProjectErrors.name}</p>
                )}
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Description</label>
                <input
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editProject.description}
                  onChange={e => setEditProject({ ...editProject, description: e.target.value })}
                />
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">
                  Code du projet <span className="text-white/50 text-xs">(optionnel)</span>
                </label>
                <input
                  name="projectCode"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editProject.projectCode || ''}
                  onChange={e =>
                    setEditProject({ ...editProject, projectCode: e.target.value.toUpperCase() })
                  }
                  placeholder="VILL"
                />
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Type de plan</label>
                <select
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editProject.planType || ''}
                  onChange={e => setEditProject({ ...editProject, planType: e.target.value })}
                >
                  <option value="" className="bg-slate-800">
                    Sélectionner le type de plan
                  </option>
                  {planTypes.map((type, idx) => (
                    <option key={idx} value={type} className="bg-slate-800">
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Phase</label>
                <select
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editProject.phase || ''}
                  onChange={e => setEditProject({ ...editProject, phase: e.target.value })}
                >
                  <option value="" className="bg-slate-800">
                    Sélectionner la phase
                  </option>
                  {phases.map((ph, idx) => (
                    <option key={idx} value={ph} className="bg-slate-800">
                      {ph}
                    </option>
                  ))}
                </select>
              </div>

              {editProject.planNumber && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-xl px-4 py-3">
                  <label className="block text-green-300 text-sm font-medium mb-1">
                    Numéro de plan (Auto-généré)
                  </label>
                  <p className="text-white font-mono text-lg">{editProject.planNumber}</p>
                </div>
              )}

              {editProject.generatedPlanCode && (
                <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl px-4 py-3">
                  <label className="block text-purple-300 text-sm font-medium mb-1">
                    Code de plan généré
                  </label>
                  <p className="text-white font-mono text-lg">{editProject.generatedPlanCode}</p>
                </div>
              )}

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Prix *</label>
                <input
                  name="totalCost"
                  type="number"
                  min="0"
                  step="0.01"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editProject.totalCost}
                  onChange={e => {
                    setEditProject({ ...editProject, totalCost: e.target.value });
                    setEditProjectErrors({ ...editProjectErrors, totalCost: '' });
                  }}
                />
                {editProjectErrors.totalCost && (
                  <p className="text-rose-400 text-sm mt-1">{editProjectErrors.totalCost}</p>
                )}
              </div>

              {/* Client */}
              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">
                  Nom du client *
                </label>
                <input
                  name="client"
                  type="text"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editProject.client || ''}
                  onChange={e => {
                    setEditProject({ ...editProject, client: e.target.value });
                    setEditProjectErrors({ ...editProjectErrors, client: '' });
                  }}
                  placeholder="Entrez le nom du client"
                  required
                />
                {editProjectErrors.client && (
                  <p className="text-rose-400 text-sm mt-1">{editProjectErrors.client}</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all backdrop-blur-sm border border-white/20"
              >
                Cancel
              </button>
              <button
                onClick={handleGeneratePlanCode}
                disabled={isCreatingProject}
                className="px-5 py-2.5 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white rounded-xl font-semibold shadow transition-all transform hover:scale-105 disabled:opacity-70"
              >
                {isCreatingProject ? '⏳ Generating...' : '✅ Create Project'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}
        >
          <div className="bg-white/10 backdrop-blur-2xl p-6 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto border border-white/20 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-bold mb-5 text-white">✏️ Edit Project</h3>

            <div className="space-y-4">
              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">
                  Project Name *
                </label>
                <input
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editProject.name}
                  onChange={e => {
                    setEditProject({ ...editProject, name: e.target.value });
                    setEditProjectErrors({ ...editProjectErrors, name: '' });
                  }}
                />
                {editProjectErrors.name && (
                  <p className="text-rose-400 text-sm mt-1">{editProjectErrors.name}</p>
                )}
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Description</label>
                <input
                  name="description"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editProject.description}
                  onChange={e => setEditProject({ ...editProject, description: e.target.value })}
                />
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">
                  Project Code <span className="text-white/50 text-xs">(optional)</span>
                </label>
                <input
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editProject.projectCode || ''}
                  onChange={e =>
                    setEditProject({ ...editProject, projectCode: e.target.value.toUpperCase() })
                  }
                  placeholder="VILL"
                />
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Plan Type</label>
                <select
                  name="planType"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editProject.planType || ''}
                  onChange={e => setEditProject({ ...editProject, planType: e.target.value })}
                >
                  <option value="" className="bg-slate-800">
                    Select plan type
                  </option>
                  {planTypes.map((type, idx) => (
                    <option key={idx} value={type} className="bg-slate-800">
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Phase</label>
                <select
                  name="phase"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editProject.phase || ''}
                  onChange={e => setEditProject({ ...editProject, phase: e.target.value })}
                >
                  <option value="" className="bg-slate-800">
                    Sélectionner la phase
                  </option>
                  {phases.map((ph, idx) => (
                    <option key={idx} value={ph} className="bg-slate-800">
                      {ph}
                    </option>
                  ))}
                </select>
              </div>

              {editProject.planNumber && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-xl px-4 py-3">
                  <label className="block text-green-300 text-sm font-medium mb-1">
                    Numéro de plan (Auto-généré)
                  </label>
                  <p className="text-white font-mono text-lg">{editProject.planNumber}</p>
                </div>
              )}

              {editProject.generatedPlanCode && (
                <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl px-4 py-3">
                  <label className="block text-purple-300 text-sm font-medium mb-1">
                    Code de plan généré
                  </label>
                  <p className="text-white font-mono text-lg">{editProject.generatedPlanCode}</p>
                </div>
              )}

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Prix *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editProject.totalCost}
                  onChange={e => {
                    setEditProject({ ...editProject, totalCost: e.target.value });
                    setEditProjectErrors({ ...editProjectErrors, totalCost: '' });
                  }}
                />
                {editProjectErrors.totalCost && (
                  <p className="text-rose-400 text-sm mt-1">{editProjectErrors.totalCost}</p>
                )}
              </div>

              {/* Client */}
              <div className="relative">
                <label className="block mb-2 text-white/80 text-sm font-medium">
                  Nom du client *
                </label>
                <input
                  type="text"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editClientSearch}
                  onChange={e => {
                    setEditClientSearch(e.target.value);
                    setEditProject({ ...editProject, client: e.target.value });
                    setEditProjectErrors({ ...editProjectErrors, client: '' });
                    setShowEditClientDropdown(true);
                  }}
                  onFocus={() => setShowEditClientDropdown(true)}
                  onBlur={() => setTimeout(() => setShowEditClientDropdown(false), 200)}
                  placeholder="Tapez pour rechercher ou ajouter"
                  required
                />
                {showEditClientDropdown && editClientSearch && editFilteredClients.length > 0 && (
                  <ul className="absolute z-10 w-full border border-white/20 rounded-xl mt-2 max-h-40 overflow-auto bg-slate-800 shadow-lg">
                    {editFilteredClients.map(c => (
                      <li
                        key={c._id}
                        className="px-4 py-2.5 hover:bg-white/10 cursor-pointer border-b border-white/10 last:border-b-0 text-white transition-colors"
                        onClick={() => {
                          const fullName = `${c.firstName} ${c.lastName}`;
                          setEditClientSearch(fullName);
                          setEditProject({ ...editProject, client: fullName });
                          setShowEditClientDropdown(false);
                        }}
                      >
                        {c.firstName} {c.lastName}
                      </li>
                    ))}
                  </ul>
                )}
                {showEditClientDropdown && editClientSearch && editFilteredClients.length === 0 && (
                  <p className="text-sm text-white/60 mt-2 italic">
                    Aucun client trouvé.{' '}
                    <button
                      type="button"
                      onClick={() => setShowAddClientModal(true)}
                      className="text-cyan-400 hover:text-cyan-300 underline decoration-2 underline-offset-2 transition-colors"
                    >
                      + Ajouter un nouveau client
                    </button>
                  </p>
                )}
                {editProjectErrors.client && (
                  <p className="text-rose-400 text-sm mt-1">{editProjectErrors.client}</p>
                )}
              </div>

              {/* Architect */}
              <div className="relative">
                <label className="block mb-2 text-white/80 text-sm font-medium">Architecte *</label>
                <input
                  type="text"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editArchitectSearch}
                  onChange={e => {
                    setEditArchitectSearch(e.target.value);
                    setEditProject({ ...editProject, architectId: '' });
                    setEditProjectErrors({ ...editProjectErrors, architect: '' });
                    setShowEditArchitectDropdown(true);
                  }}
                  onFocus={() => setShowEditArchitectDropdown(true)}
                  onBlur={() => setTimeout(() => setShowEditArchitectDropdown(false), 200)}
                  placeholder="Tapez pour rechercher ou ajouter"
                  required
                />
                {showEditArchitectDropdown && editArchitectSearch && editFilteredArchitects.length > 0 && (
                  <ul className="absolute z-10 w-full border border-white/20 rounded-xl mt-2 max-h-40 overflow-auto bg-slate-800 shadow-lg">
                    {editFilteredArchitects.map(a => (
                      <li
                        key={a._id}
                        className="px-4 py-2.5 hover:bg-white/10 cursor-pointer border-b border-white/10 last:border-b-0 text-white transition-colors"
                        onClick={() => {
                          setEditProject({ ...editProject, architectId: a._id });
                          setEditArchitectSearch(a.firstName);
                          setShowEditArchitectDropdown(false);
                        }}
                      >
                        {a.firstName} {a.lastName}
                      </li>
                    ))}
                  </ul>
                )}
                {showEditArchitectDropdown && editArchitectSearch && editFilteredArchitects.length === 0 && (
                  <p className="text-sm text-white/60 mt-2 italic">Aucun architecte trouvé.</p>
                )}
                {editProjectErrors.architect && (
                  <p className="text-rose-400 text-sm mt-1">{editProjectErrors.architect}</p>
                )}
              </div>
            </div>

            {editProject._id && (
              <button
                onClick={async () => {
                  try {
                    const res = await fetch(`${API_BASE}/projects/${editProject._id}`, {
                      method: 'PUT',
                      headers: {
                        'Content-Type': 'application/json',
                        ...getAuthHeaders(),
                      },
                      body: JSON.stringify({ completed: !editProject.completed }),
                    });
                    if (res.ok) {
                      setShowEditModal(false);
                      fetchProjects();
                      toast.success(
                        `Projet marqué comme ${!editProject.completed ? 'terminé' : 'en cours'} !`
                      );
                    } else {
                      toast.error('Échec de la mise à jour du statut du projet');
                    }
                  } catch (err) {
                    console.error('Erreur mise à jour statut:', err);
                    toast.error('Erreur réseau');
                  }
                }}
                className={`mt-5 w-full px-4 py-3 rounded-xl font-semibold transition-all ${editProject.completed
                  ? 'bg-gradient-to-r from-yellow-600 to-amber-600 hover:from-yellow-500 hover:to-amber-500 text-white'
                  : 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white'
                  }`}
              >
                {editProject.completed ? '🔄 Marquer comme en cours' : '✅ Marquer comme terminé'}
              </button>
            )}

            <div className="flex flex-col gap-3 mt-6">
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all backdrop-blur-sm border border-white/20"
                >
                  Annuler
                </button>
                <button
                  onClick={handleUpdate}
                  disabled={isUpdatingProject}
                  className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-xl font-semibold shadow transition-all transform hover:scale-105 disabled:opacity-70"
                >
                  {isUpdatingProject ? '⏳ Enregistrement...' : '💾 Enregistrer'}
                </button>
              </div>

              {/* Delete Button */}
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="w-full px-5 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-xl font-semibold shadow transition-all transform hover:scale-105"
              >
                🗑️ Supprimer le projet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Plan Code Confirmation Modal */}
      {showPlanCodeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-gradient-to-br from-purple-900/95 via-blue-900/95 to-purple-900/95 backdrop-blur-2xl p-8 rounded-2xl w-full max-w-md border-2 border-purple-500/30 shadow-2xl">
            <h3 className="text-3xl font-bold mb-6 text-white text-center bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              ✨ Code de plan généré
            </h3>

            <div className="mb-6 space-y-4">
              {pendingProjectData?.planNumber && (
                <div>
                  <label className="block mb-2 text-green-300 text-sm font-medium text-center">
                    Numéro de plan :
                  </label>
                  <div className="w-full border-2 border-green-500/50 rounded-xl px-6 py-3 bg-black/30 text-green-300 text-center text-xl font-bold">
                    {pendingProjectData.planNumber}
                  </div>
                </div>
              )}

              <div>
                <label className="block mb-3 text-white/80 text-sm font-medium text-center">
                  Code de plan généré :
                </label>
                <div className="relative">
                  <div className="w-full border-2 border-purple-500/50 rounded-xl px-6 py-4 bg-black/30 text-white text-center text-2xl font-bold tracking-wider shadow-lg">
                    {generatedPlanCode || 'Chargement...'}
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-xl pointer-events-none"></div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                onClick={handleCopyPlanCode}
                className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-xl font-semibold shadow-lg transition-all transform hover:scale-105 flex items-center justify-center gap-2"
              >
                📋 Copier le code
              </button>

              <button
                onClick={handleFinalCreate}
                disabled={isCreatingProject}
                className="w-full px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white rounded-xl font-semibold shadow-lg transition-all transform hover:scale-105 disabled:opacity-70 flex items-center justify-center gap-2"
              >
                {isCreatingProject ? '⏳ Création...' : '✅ Valider et créer'}
              </button>

              <button
                onClick={handleCancelPlanCode}
                className="w-full px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all backdrop-blur-sm border border-white/30"
              >
                ← Annuler (Modifier le projet)
              </button>
            </div>

            <p className="text-xs text-white/50 text-center mt-4">
              Vérifiez le code généré avant la validation finale
            </p>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal with Password */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[70] p-4">
          <div className="bg-gradient-to-br from-red-900/95 via-rose-900/95 to-red-900/95 backdrop-blur-2xl p-8 rounded-2xl w-full max-w-md border-2 border-red-500/30 shadow-2xl">
            <h3 className="text-2xl font-bold mb-4 text-white text-center">
              ⚠️ Confirmer la suppression
            </h3>

            <p className="text-white/80 text-center mb-6">
              Vous êtes sur le point de supprimer le projet :{' '}
              <strong className="text-red-300">{editProject.name}</strong>
            </p>

            <p className="text-white/70 text-sm text-center mb-6">
              Pour confirmer, veuillez entrer votre mot de passe :
            </p>

            <input
              type="password"
              className="w-full border border-red-500/50 rounded-xl px-4 py-3 bg-black/30 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-red-500/50 mb-2"
              placeholder="Votre mot de passe"
              value={deletePassword}
              onChange={e => {
                setDeletePassword(e.target.value);
                setDeleteError('');
              }}
              onKeyPress={e => {
                if (e.key === 'Enter') handleDeleteProject();
              }}
            />

            {deleteError && (
              <p className="text-rose-300 text-sm mb-4 text-center bg-red-500/20 rounded-lg px-3 py-2">
                {deleteError}
              </p>
            )}

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeletePassword('');
                  setDeleteError('');
                }}
                className="flex-1 px-5 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all border border-white/20"
              >
                Annuler
              </button>
              <button
                onClick={handleDeleteProject}
                disabled={isDeletingProject || !deletePassword.trim()}
                className="flex-1 px-5 py-3 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-xl font-semibold shadow transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeletingProject ? '⏳ Suppression...' : '🗑️ Supprimer'}
              </button>
            </div>

            <p className="text-xs text-white/50 text-center mt-4">Cette action est irréversible</p>
          </div>
        </div>
      )}

      {/* Documents Modal */}
      {showDocumentsModal && selectedProjectForDocs && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && handleCloseDocuments()}
        >
          <div className="bg-white/10 backdrop-blur-2xl p-6 rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto border border-white/20 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                  📄 Documents & Correspondances
                </h3>
                <p className="text-white/60 text-sm mt-1">Projet: {selectedProjectForDocs.name}</p>
              </div>
              <button
                onClick={handleCloseDocuments}
                className="text-white/60 hover:text-white text-2xl"
              >
                ✕
              </button>
            </div>

            {/* Upload Form */}
            <div className="bg-white/5 rounded-xl p-6 border border-white/10 mb-6">
              <h4 className="text-lg font-bold text-white mb-4">
                📤 Télécharger un nouveau document
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block mb-2 text-white/80 text-sm font-medium">Fichier *</label>
                  <input
                    id="documentFileInput"
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.xls,.xlsx"
                    onChange={e => setNewDocument({ ...newDocument, file: e.target.files[0] })}
                    className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-500"
                  />
                  <p className="text-xs text-white/50 mt-1">PDF, Images, Word, Excel (Max 10MB)</p>
                </div>

                <div>
                  <label className="block mb-2 text-white/80 text-sm font-medium">
                    Type de document *
                  </label>
                  <select
                    value={newDocument.documentType}
                    onChange={e => setNewDocument({ ...newDocument, documentType: e.target.value })}
                    className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 [&>option]:bg-gray-800 [&>option]:text-white"
                  >
                    <option value="Lettre de réserve">Lettre de réserve</option>
                    <option value="Notification">Notification</option>
                    <option value="Demande d'autorisation">Demande d'autorisation</option>
                    <option value="Réponse administration">Réponse administration</option>
                    <option value="Certificat">Certificat</option>
                    <option value="Rapport">Rapport</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>

                <div>
                  <label className="block mb-2 text-white/80 text-sm font-medium">
                    Administration source
                  </label>
                  <select
                    value={newDocument.administrationSource}
                    onChange={e =>
                      setNewDocument({ ...newDocument, administrationSource: e.target.value })
                    }
                    className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 [&>option]:bg-gray-800 [&>option]:text-white"
                  >
                    <option value="">Sélectionner...</option>
                    <option value="APC">APC</option>
                    <option value="DUC">DUC</option>
                    <option value="Wilaya">Wilaya</option>
                    <option value="Direction de l'Urbanisme">Direction de l'Urbanisme</option>
                    <option value="Protection Civile">Protection Civile</option>
                    <option value="Sonelgaz">Sonelgaz</option>
                    <option value="ADE">ADE</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>

                <div>
                  <label className="block mb-2 text-white/80 text-sm font-medium">
                    Date de réception
                  </label>
                  <input
                    type="date"
                    value={newDocument.receivedDate}
                    onChange={e => setNewDocument({ ...newDocument, receivedDate: e.target.value })}
                    className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>

                <div>
                  <label className="block mb-2 text-white/80 text-sm font-medium">Statut</label>
                  <select
                    value={newDocument.status}
                    onChange={e => setNewDocument({ ...newDocument, status: e.target.value })}
                    className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 [&>option]:bg-gray-800 [&>option]:text-white"
                  >
                    <option value="En attente">En attente</option>
                    <option value="En cours">En cours</option>
                    <option value="Résolu">Résolu</option>
                    <option value="Archivé">Archivé</option>
                  </select>
                </div>

                <div>
                  <label className="block mb-2 text-white/80 text-sm font-medium">Priorité</label>
                  <select
                    value={newDocument.priority}
                    onChange={e => setNewDocument({ ...newDocument, priority: e.target.value })}
                    className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 [&>option]:bg-gray-800 [&>option]:text-white"
                  >
                    <option value="Normale">Normale</option>
                    <option value="Urgente">Urgente</option>
                    <option value="Très urgente">Très urgente</option>
                  </select>
                </div>
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-white/80 text-sm font-medium">Notes</label>
                <textarea
                  value={newDocument.notes}
                  onChange={e => setNewDocument({ ...newDocument, notes: e.target.value })}
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  rows="3"
                  placeholder="Notes ou commentaires additionnels..."
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setNewDocument({
                      file: null,
                      documentType: 'Lettre de réserve',
                      administrationSource: '',
                      receivedDate: new Date().toISOString().split('T')[0],
                      status: 'En attente',
                      priority: 'Normale',
                      notes: '',
                    });
                    document.getElementById('documentFileInput').value = '';
                  }}
                  disabled={isUploadingDocument}
                  className="flex-1 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  ❌ Annuler
                </button>
                <button
                  onClick={handleUploadDocument}
                  disabled={isUploadingDocument || !newDocument.file}
                  className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUploadingDocument ? '⏳ Téléchargement...' : '✅ Valider'}
                </button>
              </div>
            </div>

            {/* Documents List */}
            <div className="bg-white/5 rounded-xl p-6 border border-white/10">
              <h4 className="text-lg font-bold text-white mb-4">
                📚 Documents ({projectDocuments.length})
              </h4>

              {isLoadingDocuments ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-2">⏳</div>
                  <p className="text-white/60">Chargement des documents...</p>
                </div>
              ) : projectDocuments.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-2">📭</div>
                  <p className="text-white/60">Aucun document pour ce projet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {projectDocuments.map(doc => (
                    <div
                      key={doc._id}
                      className="bg-white/5 rounded-lg p-4 border border-white/10 hover:bg-white/10 transition-all"
                    >
                      {editingDocument && editingDocument._id === doc._id ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <select
                              value={editingDocument.documentType}
                              onChange={e =>
                                setEditingDocument({
                                  ...editingDocument,
                                  documentType: e.target.value,
                                })
                              }
                              className="border border-white/20 rounded-lg px-3 py-2 bg-white/5 text-white text-sm [&>option]:bg-gray-800 [&>option]:text-white"
                            >
                              <option value="Lettre de réserve">Lettre de réserve</option>
                              <option value="Notification">Notification</option>
                              <option value="Demande d'autorisation">
                                Demande d'autorisation
                              </option>
                              <option value="Réponse administration">Réponse administration</option>
                              <option value="Certificat">Certificat</option>
                              <option value="Rapport">Rapport</option>
                              <option value="Autre">Autre</option>
                            </select>

                            <select
                              value={editingDocument.administrationSource}
                              onChange={e =>
                                setEditingDocument({
                                  ...editingDocument,
                                  administrationSource: e.target.value,
                                })
                              }
                              className="border border-white/20 rounded-lg px-3 py-2 bg-white/5 text-white text-sm [&>option]:bg-gray-800 [&>option]:text-white"
                            >
                              <option value="">Administration...</option>
                              <option value="APC">APC</option>
                              <option value="DUC">DUC</option>
                              <option value="Wilaya">Wilaya</option>
                              <option value="Direction de l'Urbanisme">
                                Direction de l'Urbanisme
                              </option>
                              <option value="Protection Civile">Protection Civile</option>
                              <option value="Sonelgaz">Sonelgaz</option>
                              <option value="ADE">ADE</option>
                              <option value="Autre">Autre</option>
                            </select>

                            <input
                              type="date"
                              value={editingDocument.receivedDate?.split('T')[0] || ''}
                              onChange={e =>
                                setEditingDocument({
                                  ...editingDocument,
                                  receivedDate: e.target.value,
                                })
                              }
                              className="border border-white/20 rounded-lg px-3 py-2 bg-white/5 text-white text-sm"
                            />

                            <select
                              value={editingDocument.status}
                              onChange={e =>
                                setEditingDocument({ ...editingDocument, status: e.target.value })
                              }
                              className="border border-white/20 rounded-lg px-3 py-2 bg-white/5 text-white text-sm [&>option]:bg-gray-800 [&>option]:text-white"
                            >
                              <option value="En attente">En attente</option>
                              <option value="En cours">En cours</option>
                              <option value="Résolu">Résolu</option>
                              <option value="Archivé">Archivé</option>
                            </select>

                            <select
                              value={editingDocument.priority}
                              onChange={e =>
                                setEditingDocument({ ...editingDocument, priority: e.target.value })
                              }
                              className="border border-white/20 rounded-lg px-3 py-2 bg-white/5 text-white text-sm [&>option]:bg-gray-800 [&>option]:text-white"
                            >
                              <option value="Normale">Normale</option>
                              <option value="Urgente">Urgente</option>
                              <option value="Très urgente">Très urgente</option>
                            </select>
                          </div>

                          <textarea
                            value={editingDocument.notes || ''}
                            onChange={e =>
                              setEditingDocument({ ...editingDocument, notes: e.target.value })
                            }
                            className="w-full border border-white/20 rounded-lg px-3 py-2 bg-white/5 text-white text-sm"
                            rows="2"
                            placeholder="Notes..."
                          />

                          <div className="flex gap-2">
                            <button
                              onClick={() => handleUpdateDocument(doc._id)}
                              className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow transition-all"
                            >
                              💾 Enregistrer
                            </button>
                            <button
                              onClick={() => setEditingDocument(null)}
                              className="flex-1 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow transition-all"
                            >
                              Annuler
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <div
                              className="flex-1 cursor-pointer"
                              onClick={() => handlePreviewDocument(doc)}
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <h5 className="text-white font-semibold hover:text-cyan-300 transition-colors">
                                  👁️ {doc.originalFileName}
                                </h5>
                                <span
                                  className={`px-2 py-0.5 rounded text-xs font-bold ${doc.status === 'En attente'
                                    ? 'bg-yellow-500/20 text-yellow-300'
                                    : doc.status === 'En cours'
                                      ? 'bg-blue-500/20 text-blue-300'
                                      : doc.status === 'Résolu'
                                        ? 'bg-green-500/20 text-green-300'
                                        : 'bg-gray-500/20 text-gray-300'
                                    }`}
                                >
                                  {doc.status}
                                </span>
                                {doc.priority !== 'Normale' && (
                                  <span
                                    className={`px-2 py-0.5 rounded text-xs font-bold ${doc.priority === 'Très urgente'
                                      ? 'bg-red-500/20 text-red-300'
                                      : 'bg-orange-500/20 text-orange-300'
                                      }`}
                                  >
                                    {doc.priority}
                                  </span>
                                )}
                              </div>
                              <p className="text-white/60 text-sm">
                                📋 {doc.documentType}
                                {doc.administrationSource && ` • 🏛️ ${doc.administrationSource}`}
                              </p>
                              <p className="text-white/50 text-xs">
                                📅 Reçu le {formatDate(new Date(doc.receivedDate))} • Ajouté par{' '}
                                {doc.uploadedBy || 'N/A'} le {formatDate(new Date(doc.uploadedAt))}
                              </p>
                              {doc.notes && (
                                <p className="text-white/70 text-sm mt-2 italic">💬 {doc.notes}</p>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleDownloadDocument(doc._id)}
                                className="px-3 py-1.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-lg text-xs font-semibold shadow transition-all"
                                title="Télécharger"
                              >
                                ⬇️
                              </button>
                              <button
                                onClick={() => setEditingDocument(doc)}
                                className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-lg text-xs font-semibold shadow transition-all"
                                title="Modifier"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => handleDeleteDocument(doc._id)}
                                className="px-3 py-1.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-lg text-xs font-semibold shadow transition-all"
                                title="Supprimer"
                              >
                                🗑️
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reuse existing modals but they'll inherit global styles */}
      <AddClientModal
        isOpen={showAddClientModal}
        onClose={() => setShowAddClientModal(false)}
        onCreate={handleCreateClient}
        isCreating={isCreatingClient}
      />
      <AddArchitectModal
        isOpen={showAddArchitectModal}
        onClose={() => setShowAddArchitectModal(false)}
        onCreate={handleCreateArchitect}
        isCreating={isCreatingArchitect}
      />

      {/* Document Preview Modal */}
      {showPreviewModal && previewDocument && (
        <div 
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4"
          onClick={(e) => e.target === e.currentTarget && setShowPreviewModal(false)}
        >
          <div className="bg-white/10 backdrop-blur-2xl rounded-2xl w-full max-w-6xl max-h-[95vh] border border-white/20 shadow-2xl overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex justify-between items-center p-6 border-b border-white/20">
              <div>
                <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                  👁️ Prévisualisation du document
                </h3>
                <p className="text-white/60 text-sm mt-1">{previewDocument.originalFileName}</p>
              </div>
              <button
                onClick={handleClosePreview}
                className="text-white/60 hover:text-white text-2xl transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Document Info */}
            <div className="p-4 bg-white/5 border-b border-white/10 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-white/60">Type</p>
                <p className="text-white font-semibold">{previewDocument.documentType}</p>
              </div>
              <div>
                <p className="text-white/60">Administration</p>
                <p className="text-white font-semibold">
                  {previewDocument.administrationSource || 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-white/60">Statut</p>
                <p className="text-white font-semibold">{previewDocument.status}</p>
              </div>
              <div>
                <p className="text-white/60">Priorité</p>
                <p className="text-white font-semibold">{previewDocument.priority}</p>
              </div>
            </div>

            {/* Preview Content */}
            <div className="flex-1 overflow-auto p-6 bg-black/20 min-h-[600px]">
              {previewDocument.mimeType?.includes('pdf') ? (
                previewDocument.blobUrl ? (
                  <iframe
                    src={previewDocument.blobUrl}
                    className="w-full h-full min-h-[600px] rounded-lg bg-white"
                    title="PDF Preview"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <div className="text-6xl mb-4">⏳</div>
                    <p className="text-white text-lg">Chargement du PDF...</p>
                  </div>
                )
              ) : previewDocument.mimeType?.includes('image') ? (
                previewDocument.blobUrl ? (
                  <div className="flex items-center justify-center min-h-[600px] w-full">
                    <img
                      src={previewDocument.blobUrl}
                      alt={previewDocument.originalFileName}
                      className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <div className="text-6xl mb-4">⏳</div>
                    <p className="text-white text-lg">Chargement de l'image...</p>
                  </div>
                )
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="text-6xl mb-4">📄</div>
                  <p className="text-white text-lg mb-2">
                    Prévisualisation non disponible pour ce type de fichier
                  </p>
                  <p className="text-white/60 mb-6">
                    Type: {previewDocument.mimeType || 'Inconnu'}
                  </p>
                  <button
                    onClick={() => handleDownloadDocument(previewDocument._id)}
                    className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg transition-all"
                  >
                    ⬇️ Télécharger le fichier
                  </button>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="p-4 border-t border-white/10 flex gap-3 justify-end bg-white/5">
              <button
                onClick={handleClosePreview}
                className="px-6 py-2.5 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white rounded-lg font-semibold shadow transition-all"
              >
                Fermer
              </button>
              <button
                onClick={() => handleDownloadDocument(previewDocument._id)}
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-lg font-semibold shadow transition-all"
              >
                ⬇️ Télécharger
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transfer Architect Modal */}
      {showTransferModal && projectToTransfer && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && handleCloseTransfer()}
        >
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl shadow-2xl w-full max-w-6xl border border-white/20 max-h-[90vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex justify-between items-center p-6 border-b border-white/10">
              <div>
                <h2 className="text-2xl font-bold text-white">🔄 Transférer le Projet</h2>
                <p className="text-white/60 text-sm mt-1">{projectToTransfer.name}</p>
              </div>
              <button
                onClick={handleCloseTransfer}
                className="text-white/60 hover:text-white text-2xl transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-auto p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Column - Transfer Form */}
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-white mb-4">Nouveau Transfert</h3>

                  <div>
                    <label className="block text-white/80 font-semibold mb-2">
                      Architecte Actuel
                    </label>
                    <div className="px-4 py-3 bg-white/5 rounded-lg text-white/60">
                      {projectToTransfer.architectId
                        ? `${projectToTransfer.architectId.firstName} ${projectToTransfer.architectId.lastName}`
                        : 'Non assigné'}
                    </div>
                  </div>

                  <div>
                    <label className="block text-white/80 font-semibold mb-2">
                      Nouvel Architecte *
                    </label>
                    <select
                      value={transferArchitectId}
                      onChange={e => setTransferArchitectId(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800 border border-white/20 rounded-lg text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/50 transition-all [&>option]:bg-gray-800"
                    >
                      <option value="">-- Sélectionner un architecte --</option>
                      {architects.map(arch => (
                        <option key={arch._id} value={arch._id}>
                          {arch.firstName} {arch.lastName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-white/80 font-semibold mb-2">
                      Raison du Transfert
                    </label>
                    <textarea
                      value={transferReason}
                      onChange={e => setTransferReason(e.target.value)}
                      placeholder="Expliquez pourquoi le projet est transféré..."
                      rows={6}
                      className="w-full px-4 py-3 bg-gray-800 border border-white/20 rounded-lg text-white placeholder-white/40 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/50 transition-all resize-none"
                    />
                  </div>
                </div>

                {/* Right Column - History */}
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-white mb-4">
                    📜 Historique des Transferts
                  </h3>

                  {isLoadingHistory ? (
                    <div className="text-center py-12 text-white/60">
                      <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-cyan-500 border-t-transparent mb-4"></div>
                      <p>Chargement...</p>
                    </div>
                  ) : architectHistory.length === 0 ? (
                    <div className="text-center py-12 text-white/60">
                      <div className="text-4xl mb-3">📜</div>
                      <p>Aucun transfert enregistré</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[400px] overflow-y-auto">
                      {architectHistory.map((entry, index) => (
                        <div
                          key={index}
                          className="bg-white/5 border border-white/10 rounded-lg p-4 hover:bg-white/10 transition-all"
                        >
                          <div className="flex items-center gap-3 mb-2">
                            <span className="px-2 py-1 bg-red-500/20 text-red-400 rounded text-xs font-semibold">
                              {entry.previousArchitectName || 'Non assigné'}
                            </span>
                            <span className="text-white/40">→</span>
                            <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs font-semibold">
                              {entry.newArchitectName}
                            </span>
                          </div>
                          <p className="text-white/70 text-sm mb-2">
                            {entry.reason || 'Non spécifié'}
                          </p>
                          <div className="flex gap-3 text-xs text-white/50">
                            <span>📅 {formatDate(new Date(entry.transferDate))}</span>
                            <span>👤 {entry.transferredBy}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-white/10 flex gap-3 justify-end">
              <button
                onClick={handleCloseTransfer}
                className="px-6 py-2.5 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white rounded-lg font-semibold shadow transition-all"
              >
                Annuler
              </button>
              <button
                onClick={handleTransferArchitect}
                className="px-6 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white rounded-lg font-semibold shadow transition-all"
              >
                🔄 Transférer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Container */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="dark"
      />
    </div>
  );
}
