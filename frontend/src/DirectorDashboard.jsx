// src/DirectorDashboard.jsx
import React, { useState, useEffect } from 'react';
import { formatDate, getAllUnpaidCycles, formatCurrency } from './utils/dateUtils';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useNavigate } from 'react-router-dom';
import { exportArchitectReportToPDF, exportProjectSummaryToPDF } from './utils/pdfExport';
import StorageSettings from './components/StorageSettings';
import LicenseSection from './components/LicenseSection';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const getAuthHeaders = () => {
  const token = localStorage.getItem('authToken');
  return token
    ? {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',

    }
    : {};
};

export default function DirectorDashboard() {
  const [stats, setStats] = useState({
    totalProjects: 0,
    activeProjects: 0,
    completedProjects: 0,
    totalRevenue: 0,
    totalOutstanding: 0,
  });
  const [architects, setArchitects] = useState([]);
  const [architectStats, setArchitectStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [logoUrl, setLogoUrl] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoUploading, setLogoUploading] = useState(false);

  const [loginPassword, setLoginPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [architectPasswordModal, setArchitectPasswordModal] = useState(null);
  const [architectPassword, setArchitectPassword] = useState('');
  const [isSettingPassword, setIsSettingPassword] = useState(false);

  // Backup/Restore state
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isClearingDB, setIsClearingDB] = useState(false);
  const [isResyncing, setIsResyncing] = useState(false);

  // App Name Configuration
  const [appName, setAppName] = useState('ARCHISTAR Manager');
  const [editingAppName, setEditingAppName] = useState(false);
  const [tempAppName, setTempAppName] = useState('ARCHISTAR Manager');
  const [isSavingAppName, setIsSavingAppName] = useState(false);

  // Project filtering
  const [showProjectsFilter, setShowProjectsFilter] = useState(false);
  const [filteredProjects, setFilteredProjects] = useState([]);
  const [selectedArchitectFilter, setSelectedArchitectFilter] = useState('all');
  const [projectFilterStatus, setProjectFilterStatus] = useState('active'); // 'active' or 'completed'

  // Plan Types & Phases Configuration
  const [showPlanConfig, setShowPlanConfig] = useState(false);
  const [planTypes, setPlanTypes] = useState([]);
  const [phases, setPhases] = useState([]);
  const [newPlanType, setNewPlanType] = useState('');
  const [newPhase, setNewPhase] = useState('');
  const [isAddingPlanType, setIsAddingPlanType] = useState(false);
  const [isAddingPhase, setIsAddingPhase] = useState(false);

  // Document Configuration
  const [showDocumentConfig, setShowDocumentConfig] = useState(false);
  const [documentTypes, setDocumentTypes] = useState([]);
  const [administrationSources, setAdministrationSources] = useState([]);

  // Late Payment Warnings (collapsible)
  const [showLatePayments, setShowLatePayments] = useState(true);
  const [newDocumentType, setNewDocumentType] = useState('');
  const [newAdminSource, setNewAdminSource] = useState('');
  const [isAddingDocType, setIsAddingDocType] = useState(false);
  const [isAddingAdminSource, setIsAddingAdminSource] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    return () => {
      if (logoUrl) {
        URL.revokeObjectURL(logoUrl);
      }
    };
  }, [logoUrl]);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      fetch(`${API_BASE}/auth/verify`, {
        headers: getAuthHeaders(),
      })
        .then(res => {
          if (res.ok) {
            setIsAuthenticated(true);
            setShowLoginModal(false);
          } else {
            localStorage.removeItem('authToken');
            setShowLoginModal(true);
          }
        })
        .catch(() => {
          localStorage.removeItem('authToken');
          setShowLoginModal(true);
        });
    } else {
      setShowLoginModal(true);
    }
  }, []);

  const fetchAppName = async () => {
    try {
      // First check localStorage for cached value
      const cachedName = localStorage.getItem('appName');
      if (cachedName) {
        setAppName(cachedName);
        setTempAppName(cachedName);
      }
      
      // Then try to fetch from backend
      const res = await fetch(`${API_BASE}/config/app-name`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        const name = data.appName || 'ARCHISTAR Manager';
        setAppName(name);
        setTempAppName(name);
        // Cache in localStorage
        localStorage.setItem('appName', name);
      } else if (!cachedName) {
        // If no cached value and backend failed, use default
        setAppName('ARCHISTAR Manager');
        setTempAppName('ARCHISTAR Manager');
      }
    } catch (err) {
      console.error('Failed to fetch app name:', err);
      // Use cached value if available, otherwise default
      const cachedName = localStorage.getItem('appName');
      if (!cachedName) {
        setAppName('ARCHISTAR Manager');
        setTempAppName('ARCHISTAR Manager');
      }
    }
  };

  const fetchPlanConfig = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/plans/config`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setPlanTypes(data.planTypes || []);
        setPhases(data.phases || []);
      }
    } catch (err) {
      console.error('Failed to fetch plan config:', err);
    }
  };

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    try {
      const statsRes = await fetch(`${API_BASE}/api/stats/director/summary`, {
        headers: getAuthHeaders(),
      });
      if (statsRes.status === 401) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        localStorage.removeItem('authToken');
        navigate('/login');
        return;
      }
      if (!statsRes.ok) throw new Error('Échec du chargement des statistiques');
      const statsJson = await statsRes.json();
      setStats(statsJson);

      const configRes = await fetch(`${API_BASE}/api/config/storage-path`, {
        headers: getAuthHeaders(),
      });
      if (configRes.ok) {
        await configRes.json();
        // setStoragePath(configJson.path || ''); // Removed unused state
      }

      const archRes = await fetch(`${API_BASE}/architects`, {
        headers: getAuthHeaders(),
      });
      if (archRes.ok) {
        const archJson = await archRes.json();
        setArchitects(Array.isArray(archJson) ? archJson : archJson.architects || []);
      }

      const archStatsRes = await fetch(`${API_BASE}/api/stats/director/architects`, {
        headers: getAuthHeaders(),
      });
      if (archStatsRes.ok) {
        const archStatsJson = await archStatsRes.json();
        setArchitectStats(Array.isArray(archStatsJson) ? archStatsJson : archStatsJson.stats || []);
      }

      const logoRes = await fetch(`${API_BASE}/api/director/logo`, {
        headers: getAuthHeaders(),
      });
      if (logoRes.ok) {
        const blob = await logoRes.blob();
        setLogoUrl(URL.createObjectURL(blob));
      }
    } catch (err) {
      console.error('Error fetching dashboard ', err);
      toast.error('Échec du chargement des données du tableau de bord');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
      fetchAppName();
      fetchPlanConfig();
      // fetchDocumentConfig is called when opening the modal
    }
  }, [isAuthenticated, navigate, fetchData]);

  const fetchFilteredProjects = async (status, architectId = 'all') => {
    try {
      const res = await fetch(`${API_BASE}/api/projects?limit=1000`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const response = await res.json();
        let projects = Array.isArray(response)
          ? response
          : response.data || response.projects || [];

        // Filter by status
        projects = projects.filter(p => {
          if (status === 'active') {
            return p.completed === false || p.completed === null || p.completed === undefined;
          } else {
            return p.completed === true;
          }
        });

        // Filter by architect
        if (architectId !== 'all') {
          projects = projects.filter(
            p => p.architectId?._id === architectId || p.architectId === architectId
          );
        }

        setFilteredProjects(projects);
      } else {
        toast.error('Erreur lors du chargement des projets');
      }
    } catch (err) {
      console.error('Erreur lors du chargement des projets:', err);
      toast.error('Erreur lors du chargement des projets');
    }
  };

  const fetchDocumentConfig = async () => {
    try {
      const [typesRes, sourcesRes] = await Promise.all([
        fetch(`${API_BASE}/api/document-config/document-types`, {
          headers: getAuthHeaders(),
        }),
        fetch(`${API_BASE}/api/document-config/administration-sources`, {
          headers: getAuthHeaders(),
        }),
      ]);

      if (typesRes.ok) {
        const data = await typesRes.json();
        setDocumentTypes(data.documentTypes || []);
      }
      if (sourcesRes.ok) {
        const data = await sourcesRes.json();
        setAdministrationSources(data.administrationSources || []);
      }
    } catch (err) {
      console.error('Error fetching document config:', err);
      toast.error('Erreur lors du chargement de la configuration');
    }
  };

  const handleAddDocumentType = async () => {
    if (!newDocumentType.trim()) return;
    setIsAddingDocType(true);
    try {
      const res = await fetch(`${API_BASE}/api/document-config/document-types`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ type: newDocumentType.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setDocumentTypes(data.documentTypes);
        setNewDocumentType('');
        toast.success('Type de document ajouté');
      } else {
        toast.error(data.error || "Erreur lors de l'ajout");
      }
    } catch (err) {
      toast.error('Erreur réseau');
    } finally {
      setIsAddingDocType(false);
    }
  };

  const handleDeleteDocumentType = async type => {
    try {
      const res = await fetch(
        `${API_BASE}/api/document-config/document-types/${encodeURIComponent(type)}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
        }
      );
      const data = await res.json();
      if (res.ok) {
        setDocumentTypes(data.documentTypes);
        toast.success('Type de document supprimé');
      } else {
        toast.error(data.error || 'Erreur lors de la suppression');
      }
    } catch (err) {
      toast.error('Erreur réseau');
    }
  };

  const handleAddAdminSource = async () => {
    if (!newAdminSource.trim()) return;
    setIsAddingAdminSource(true);
    try {
      const res = await fetch(`${API_BASE}/api/document-config/administration-sources`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ source: newAdminSource.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setAdministrationSources(data.administrationSources);
        setNewAdminSource('');
        toast.success("Source d'administration ajoutée");
      } else {
        toast.error(data.error || "Erreur lors de l'ajout");
      }
    } catch (err) {
      toast.error('Erreur réseau');
    } finally {
      setIsAddingAdminSource(false);
    }
  };

  const handleDeleteAdminSource = async source => {
    try {
      const res = await fetch(
        `${API_BASE}/api/document-config/administration-sources/${encodeURIComponent(source)}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
        }
      );
      const data = await res.json();
      if (res.ok) {
        setAdministrationSources(data.administrationSources);
        toast.success('Source supprimée');
      } else {
        toast.error(data.error || 'Erreur lors de la suppression');
      }
    } catch (err) {
      toast.error('Erreur réseau');
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
      fetchAppName();
      fetchPlanConfig();
      // fetchDocumentConfig is called when opening the modal
    }
  }, [isAuthenticated, navigate]);

  const handleLogoChange = e => {
    if (e.target.files && e.target.files[0]) {
      setLogoFile(e.target.files[0]);
    }
  };

  const handleLogoUpload = async e => {
    e.preventDefault();
    if (!logoFile) return;
    setLogoUploading(true);
    const formData = new FormData();
    formData.append('logo', logoFile);
    try {
      const headers = getAuthHeaders();
      delete headers['Content-Type']; // Let fetch set multipart/form-data boundary

      const res = await fetch(`${API_BASE}/api/director/logo`, {
        method: 'POST',
        body: formData,
        headers: headers,
      });
      if (res.status === 401) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        localStorage.removeItem('authToken');
        navigate('/login');
        return;
      }
      if (res.ok) {
        const logoRes = await fetch(`${API_BASE}/api/director/logo`, {
          headers: getAuthHeaders(),
        });
        if (logoRes.ok) {
          const blob = await logoRes.blob();
          setLogoUrl(URL.createObjectURL(blob));
        }
        setLogoFile(null);
        toast.success('Logo téléchargé avec succès !');
      } else {
        toast.error('Échec du téléchargement du logo');
      }
    } catch (err) {
      console.error('Logo upload error:', err);
      const errorMsg = 'Erreur lors du téléchargement du logo';
      toast.error(errorMsg);
      // DEBUG: Show full error to user
      window.alert(`DEBUG ERROR: ${errorMsg}\nDetails: ${err.message || JSON.stringify(err)}`);
    } finally {
      setLogoUploading(false);
    }
  };

  const handleLogin = async e => {
    e.preventDefault();
    setIsLoggingIn(true);

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: loginPassword }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('authToken', data.token);
        setIsAuthenticated(true);
        setShowLoginModal(false);
        toast.success('Bienvenue !');
      } else {
        toast.error(data.error || 'Échec de la connexion');
        setLoginPassword('');
      }
    } catch (err) {
      toast.error('Erreur réseau');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    setIsAuthenticated(false);
    setShowLoginModal(true);
    toast.info('Déconnecté avec succès');
  };

  const handleBackup = async () => {
    setIsBackingUp(true);
    try {
      const res = await fetch(`${API_BASE}/backup`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      if (res.status === 401) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        localStorage.removeItem('authToken');
        navigate('/login');
        return;
      }
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success('Sauvegarde téléchargée avec succès !');
      } else {
        const err = await res.json();
        toast.error(err.error || 'Échec de la sauvegarde');
      }
    } catch (err) {
      console.error('Backup error:', err);
      toast.error('Erreur réseau lors de la sauvegarde');
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleRestore = async e => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json')) {
      toast.error('Veuillez sélectionner un fichier de sauvegarde .json');
      e.target.value = '';
      return;
    }

    setIsRestoring(true);
    const formData = new FormData();
    formData.append('backupFile', file);

    try {
      const headers = getAuthHeaders();
      delete headers['Content-Type']; // Let fetch set multipart/form-data boundary

      const res = await fetch(`${API_BASE}/restore`, {
        method: 'POST',
        headers: headers,
        body: formData,
      });
      if (res.status === 401) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        localStorage.removeItem('authToken');
        navigate('/login');
        return;
      }
      if (res.ok) {
        toast.success('Restauration terminée ! Actualisation...');
        setTimeout(() => window.location.reload(), 1500);
      } else {
        const err = await res.json();
        const errorMsg = err.error || 'Échec de la restauration';
        toast.error(errorMsg);
        // DEBUG: Show full error to user
        window.alert(`DEBUG ERROR: ${errorMsg}`);
      }
    } catch (err) {
      console.error('Restore error:', err);
      toast.error('Erreur réseau lors de la restauration');
    } finally {
      setIsRestoring(false);
      e.target.value = '';
    }
  };

  const handleEmptyDatabase = async () => {
    if (
      !window.confirm(
        '⚠️ Ceci supprimera définitivement TOUTES les données (clients, projets, architectes). Êtes-vous sûr de vouloir repartir à zéro ?'
      )
    ) {
      return;
    }

    setIsClearingDB(true);
    try {
      const res = await fetch(`${API_BASE}/api/database/clear`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (res.status === 401) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        localStorage.removeItem('authToken');
        navigate('/login');
        return;
      }

      if (res.ok) {
        toast.success('Base de données vidée avec succès ! Redémarrage à zéro.');
        setTimeout(() => window.location.reload(), 1500);
      } else {
        const err = await res.json();
        toast.error(err.error || 'Échec du vidage de la base de données');
      }
    } catch (err) {
      console.error('Clear database error:', err);
      toast.error('Erreur réseau lors du vidage de la base de données');
    } finally {
      setIsClearingDB(false);
    }
  };

  const handleResyncDatabase = async () => {
    setIsResyncing(true);
    try {
      await fetchData();
      toast.success('Base de données resynchronisée avec succès !');
    } catch (err) {
      console.error('Resync error:', err);
      toast.error('Échec de la resynchronisation de la base de données');
    } finally {
      setIsResyncing(false);
    }
  };

  // App Name Management
  const handleSaveAppName = async () => {
    if (!tempAppName.trim()) {
      toast.error("Le nom de l'application est requis");
      return;
    }
    setIsSavingAppName(true);
    try {
      const res = await fetch(`${API_BASE}/config/app-name`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ appName: tempAppName }),
      });
      if (res.ok) {
        setAppName(tempAppName);
        setEditingAppName(false);
        // Store in localStorage for PDF export and other uses
        localStorage.setItem('appName', tempAppName);
        toast.success("Nom de l'application mis à jour avec succès !");
      } else {
        toast.error("Échec de la mise à jour du nom de l'application");
      }
    } catch (err) {
      console.error('App name update error:', err);
      toast.error('Erreur réseau');
    } finally {
      setIsSavingAppName(false);
    }
  };

  // Plan Types Management
  const handleAddPlanType = async () => {
    if (!newPlanType.trim()) {
      toast.error('Le type de plan est requis');
      return;
    }
    setIsAddingPlanType(true);
    try {
      const res = await fetch(`${API_BASE}/api/plans/config/plan-types`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ planType: newPlanType }),
      });
      if (res.ok) {
        const data = await res.json();
        setPlanTypes(data.planTypes);
        setNewPlanType('');
        toast.success('Type de plan ajouté avec succès !');
      } else {
        const err = await res.json();
        toast.error(err.error || "Échec de l'ajout du type de plan");
      }
    } catch (err) {
      console.error('Add plan type error:', err);
      toast.error('Erreur réseau');
    } finally {
      setIsAddingPlanType(false);
    }
  };

  const handleDeletePlanType = async index => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce type de plan ?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/plans/config/plan-types/${index}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setPlanTypes(data.planTypes);
        toast.success('Type de plan supprimé avec succès !');
      } else {
        toast.error('Échec de la suppression du type de plan');
      }
    } catch (err) {
      console.error('Delete plan type error:', err);
      toast.error('Erreur réseau');
    }
  };

  // Phases Management
  const handleAddPhase = async () => {
    if (!newPhase.trim()) {
      toast.error('La phase est requise');
      return;
    }
    setIsAddingPhase(true);
    try {
      const res = await fetch(`${API_BASE}/api/plans/config/phases`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ phase: newPhase }),
      });
      if (res.ok) {
        const data = await res.json();
        setPhases(data.phases);
        setNewPhase('');
        toast.success('Phase ajoutée avec succès !');
      } else {
        const err = await res.json();
        toast.error(err.error || "Échec de l'ajout de la phase");
      }
    } catch (err) {
      console.error('Add phase error:', err);
      toast.error('Erreur réseau');
    } finally {
      setIsAddingPhase(false);
    }
  };

  const handleDeletePhase = async index => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette phase ?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/plans/config/phases/${index}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setPhases(data.phases);
        toast.success('Phase supprimée avec succès !');
      } else {
        toast.error('Échec de la suppression de la phase');
      }
    } catch (err) {
      console.error('Delete phase error:', err);
      toast.error('Erreur réseau');
    }
  };

  const handleSetArchitectPassword = async () => {
    if (!architectPassword.trim()) {
      toast.error('Le mot de passe est requis');
      return;
    }

    setIsSettingPassword(true);
    try {
      const res = await fetch(`${API_BASE}/architects/${architectPasswordModal._id}/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ password: architectPassword }),
      });

      if (res.status === 401) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        localStorage.removeItem('authToken');
        navigate('/login');
        return;
      }

      const data = await res.json();

      if (res.ok) {
        toast.success('Mot de passe de l\'architecte défini avec succès !');
        setArchitectPasswordModal(null);
        setArchitectPassword('');
        const archRes = await fetch(`${API_BASE}/architects`, {
          headers: getAuthHeaders(),
        });
        if (archRes.ok) {
          const archJson = await archRes.json();
          setArchitects(Array.isArray(archJson) ? archJson : archJson.architects || []);
        }
      } else {
        toast.error(data.error || 'Échec de la définition du mot de passe');
      }
    } catch (err) {
      console.error('Password set error:', err);
      toast.error('Erreur réseau');
    } finally {
      setIsSettingPassword(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex relative overflow-hidden">
      {/* Toast Container */}
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} newestOnTop closeOnClick pauseOnHover />
      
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

      {/* ULTRA MODERN GLASS SIDEBAR */}
      <div className="w-72 bg-white/5 backdrop-blur-2xl border-r border-white/10 shadow-2xl flex flex-col min-h-screen sticky top-0 z-10">
        {/* Late Payment Notifications (Director Only) - Collapsible */}
        {isAuthenticated && (
          <div className="px-6 pt-4">
            {(() => {
              // Group unpaid cycles BY ARCHITECT
              const lateByArchitect = [];
              architects.forEach(arch => {
                const unpaidCycles = getAllUnpaidCycles(arch);
                if (unpaidCycles.length > 0) {
                  const totalDue = unpaidCycles.reduce((sum, c) => sum + c.amountDue, 0);
                  lateByArchitect.push({
                    architect: arch,
                    unpaidCount: unpaidCycles.length,
                    totalDue: totalDue,
                  });
                }
              });

              if (lateByArchitect.length === 0) return null;

              // Calculate grand total
              const grandTotal = lateByArchitect.reduce((sum, item) => sum + item.totalDue, 0);
              const totalUnpaidMonths = lateByArchitect.reduce((sum, item) => sum + item.unpaidCount, 0);

              return (
                <div className="mb-4">
                  {/* Header with toggle */}
                  <button
                    onClick={() => setShowLatePayments(!showLatePayments)}
                    className="w-full flex items-center justify-between px-3 py-2 bg-rose-500/20 border border-rose-500/30 rounded-lg mb-2 hover:bg-rose-500/30 transition-colors"
                  >
                    <span className="text-rose-200 text-xs font-semibold flex items-center gap-2">
                      ⚠️ Retards ({totalUnpaidMonths})
                    </span>
                    <span className="text-rose-300 text-xs font-bold">
                      {formatCurrency(grandTotal)}
                    </span>
                    <span className="text-rose-300 text-sm">
                      {showLatePayments ? '▼' : '▶'}
                    </span>
                  </button>
                  
                  {/* Collapsible content - grouped by architect */}
                  {showLatePayments && (
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {lateByArchitect.map((item, idx) => (
                        <div
                          key={idx}
                          onClick={() => navigate(`/architects/${item.architect._id}`)}
                          className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-2 cursor-pointer hover:bg-rose-500/20 transition-colors flex justify-between items-center"
                        >
                          <div>
                            <p className="text-white text-xs font-semibold">
                              {item.architect.firstName} {item.architect.lastName}
                            </p>
                            <p className="text-rose-300 text-xs">
                              {item.unpaidCount} mois
                            </p>
                          </div>
                          <span className="text-rose-200 text-xs font-bold">
                            {formatCurrency(item.totalDue)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* Logo Section */}
        <div className="p-6 border-b border-white/10">
          <h3 className="text-xs font-bold text-white/60 mb-4 uppercase tracking-wider">
            Logo de l'entreprise
          </h3>
          <div className="flex flex-col items-center gap-4">
            {logoUrl ? (
              <div className="relative group">
                <img
                  src={logoUrl}
                  alt="Logo de l'entreprise"
                  className="h-28 w-full object-contain rounded-xl bg-white/5 p-3 border border-white/10 shadow-lg transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-purple-600/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
              </div>
            ) : (
              <div className="h-28 w-full flex items-center justify-center bg-white/5 rounded-xl border-2 border-dashed border-white/20 text-xs text-white/40">
                <div className="text-center">
                  <div className="text-2xl mb-2">🖼️</div>
                  <div>Pas de logo</div>
                </div>
              </div>
            )}
            <form onSubmit={handleLogoUpload} className="w-full space-y-3">
              <label className="flex items-center justify-center px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/20 rounded-lg cursor-pointer transition-all duration-200 group">
                <span className="text-xs text-white/80 group-hover:text-white">
                  📎 Choisir un fichier
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  className="hidden"
                />
              </label>
              {logoFile && (
                <p className="text-xs text-white/60 text-center truncate">{logoFile.name}</p>
              )}
              <button
                type="submit"
                disabled={logoUploading || !logoFile}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white text-xs px-4 py-2.5 rounded-lg shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transform hover:scale-105"
              >
                {logoUploading ? '⏳ Téléchargement...' : '✨ Télécharger le logo'}
              </button>
            </form>
          </div>
        </div>

        {/* License Button */}
        <div className="p-6 border-b border-white/10">
          <h3 className="text-xs font-bold text-white/60 mb-4 uppercase tracking-wider">
            🔐 Licence
          </h3>
          <button
            onClick={() => navigate('/license')}
            className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs px-4 py-3 rounded-lg shadow-lg transition-all duration-300 flex items-center justify-center gap-2 font-semibold group transform hover:scale-105"
          >
            <span className="text-base group-hover:rotate-12 transition-transform">🔑</span>
            Gérer la Licence
          </button>
        </div>

        {/* Configuration Buttons */}
        <div className="p-6 border-b border-white/10 space-y-3">
          <button
            onClick={() => {
              setShowDocumentConfig(true);
              fetchDocumentConfig();
            }}
            className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs px-4 py-3 rounded-lg shadow-lg transition-all duration-300 flex items-center justify-center gap-2 font-semibold group transform hover:scale-105"
          >
            <span className="text-base group-hover:rotate-12 transition-transform">📋</span>
            Configuration Documents
          </button>

          <button
            onClick={() => {
              setShowPlanConfig(true);
              fetchPlanConfig();
            }}
            className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs px-4 py-3 rounded-lg shadow-lg transition-all duration-300 flex items-center justify-center gap-2 font-semibold group transform hover:scale-105"
          >
            <span className="text-base group-hover:rotate-12 transition-transform">🏗️</span>
            Configuration Plans
          </button>
        </div>

        {/* ULTRA MODERN DATA MANAGEMENT BUTTONS */}
        <div className="p-6 mt-auto">
          <h3 className="text-xs font-bold text-white/60 mb-4 uppercase tracking-wider">
            Gestion des données
          </h3>

          <div className="space-y-3">
            <button
              onClick={handleBackup}
              disabled={isBackingUp}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs px-4 py-3 rounded-lg shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-semibold group transform hover:scale-105"
            >
              <span className="text-base group-hover:animate-bounce">📥</span>
              {isBackingUp ? 'Sauvegarde en cours...' : 'Sauvegarder les données'}
            </button>

            <label className="block">
              <span className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs px-4 py-3 rounded-lg shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all duration-300 font-semibold group transform hover:scale-105">
                <span className="text-base group-hover:animate-bounce">📤</span>
                {isRestoring ? 'Restauration en cours...' : 'Restaurer les données'}
              </span>
              <input
                type="file"
                accept=".json"
                onChange={handleRestore}
                className="hidden"
                disabled={isRestoring}
              />
            </label>

            <button
              onClick={handleEmptyDatabase}
              disabled={isClearingDB}
              className="w-full bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white text-xs px-4 py-3 rounded-lg shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-semibold group transform hover:scale-105"
            >
              <span className="text-base group-hover:animate-bounce">🧹</span>
              {isClearingDB ? 'Vidage en cours...' : 'Vider la base de données'}
            </button>

            <button
              onClick={handleResyncDatabase}
              disabled={isResyncing}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs px-4 py-3 rounded-lg shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-semibold group transform hover:scale-105"
            >
              <span className="text-base group-hover:animate-spin">🔄</span>
              {isResyncing ? 'Resynchronisation...' : 'Resynchroniser la base de données'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6 md:p-8 overflow-auto relative z-10">
        {/* Login Modal */}
        {showLoginModal && (
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
            onClick={(e) => e.target === e.currentTarget && setShowLoginModal(false)}
          >
            <form
              onSubmit={handleLogin}
              className="bg-white/10 backdrop-blur-2xl p-8 rounded-2xl w-full max-w-md shadow-2xl border border-white/20"
              onClick={e => e.stopPropagation()}
            >
              <div className="text-center mb-6">
                <div className="text-4xl mb-3">🔐</div>
                <h2 className="text-2xl font-bold text-white">Connexion Directeur</h2>
                <p className="text-white/60 text-sm mt-2">Entrez vos identifiants pour continuer</p>
              </div>
              <input
                type="password"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                className="border border-white/20 rounded-xl px-4 py-3 w-full mb-6 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                placeholder="Mot de passe"
                autoFocus
                required
              />
              <button
                type="submit"
                disabled={isLoggingIn}
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white px-6 py-3 rounded-xl w-full disabled:opacity-70 transition-all duration-300 font-semibold shadow-lg transform hover:scale-105"
              >
                {isLoggingIn ? '🔄 Connexion en cours...' : '✨ Connexion'}
              </button>
            </form>
          </div>
        )}

        {/* Architect Password Modal */}
        {architectPasswordModal && (
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
            onClick={(e) => { if (e.target === e.currentTarget) { setArchitectPasswordModal(null); setArchitectPassword(''); } }}
          >
            <div className="bg-white/10 backdrop-blur-2xl p-8 rounded-2xl w-full max-w-md shadow-2xl border border-white/20" onClick={e => e.stopPropagation()}>
              <div className="text-center mb-6">
                <div className="text-4xl mb-3">👤</div>
                <h3 className="text-xl font-bold text-white">Définir le mot de passe</h3>
                <p className="text-white/60 text-sm mt-2">
                  pour {architectPasswordModal.firstName} {architectPasswordModal.lastName}
                </p>
              </div>
              <input
                type="password"
                value={architectPassword}
                onChange={e => setArchitectPassword(e.target.value)}
                className="border border-white/20 rounded-xl px-4 py-3 w-full mb-6 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                placeholder="Entrez le mot de passe"
                autoFocus
              />
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setArchitectPasswordModal(null);
                    setArchitectPassword('');
                  }}
                  className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all duration-300 font-semibold"
                  disabled={isSettingPassword}
                >
                  Annuler
                </button>
                <button
                  onClick={handleSetArchitectPassword}
                  disabled={isSettingPassword}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-xl transition-all duration-300 disabled:opacity-50 font-semibold shadow-lg transform hover:scale-105"
                >
                  {isSettingPassword ? '⏳ Définition...' : '✅ Définir le mot de passe'}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <button
              onClick={() => navigate('/')}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-lg rounded-xl shadow-lg font-semibold transition-all duration-300 text-white border border-white/20 transform hover:scale-105"
            >
              🏠 Accueil
            </button>
            <h1 className="text-4xl font-extrabold text-white drop-shadow-lg">
              ✨ Tableau de Bord Directeur
            </h1>
            <button
              onClick={handleLogout}
              className="px-6 py-3 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white rounded-xl shadow-lg font-semibold transition-all duration-300 transform hover:scale-105"
            >
              🚪 Déconnexion
            </button>
          </div>

          {loading ? (
            <div className="text-center py-24">
              <div className="inline-flex items-center gap-3 px-8 py-4 bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20">
                <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span className="text-xl text-white font-semibold">
                  Chargement des données du tableau de bord...
                </span>
              </div>
            </div>
          ) : (
            <>
              {/* Project Stats Card */}
              <div className="bg-white/10 backdrop-blur-2xl rounded-2xl shadow-2xl mb-8 border border-white/20 overflow-hidden transform transition-all duration-300 hover:shadow-purple-500/20 hover:scale-[1.01]">
                <div className="p-6 md:p-8">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <span className="text-3xl">📊</span>
                        Statistiques des Projets
                      </h2>
                      <p className="text-white/60 text-sm mt-1">
                        Vue d'ensemble de tous les projets
                      </p>
                    </div>
                    <button
                      onClick={() => exportProjectSummaryToPDF(stats, 'project-summary.pdf')}
                      className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-lg transition-all duration-300 transform hover:scale-105"
                    >
                      📄 Exporter PDF
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="p-5 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl text-center border border-white/10 backdrop-blur-sm transform transition-all duration-300 hover:scale-105 hover:shadow-lg">
                      <div className="text-3xl mb-2">📁</div>
                      <h3 className="text-xs font-semibold text-white/70 mb-2 uppercase tracking-wider">
                        Total Projets
                      </h3>
                      <p className="text-3xl font-bold text-white">{stats.totalProjects}</p>
                    </div>
                    <button
                      onClick={() => {
                        setProjectFilterStatus('active');
                        setSelectedArchitectFilter('all');
                        setShowProjectsFilter(true);
                        fetchFilteredProjects('active', 'all');
                      }}
                      className="p-5 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 rounded-xl text-center border border-white/10 backdrop-blur-sm transform transition-all duration-300 hover:scale-105 hover:shadow-lg cursor-pointer w-full"
                    >
                      <div className="text-3xl mb-2">🚀</div>
                      <h3 className="text-xs font-semibold text-white/70 mb-2 uppercase tracking-wider">
                        En cours
                      </h3>
                      <p className="text-3xl font-bold text-white">{stats.activeProjects}</p>
                    </button>
                    <button
                      onClick={() => {
                        setProjectFilterStatus('completed');
                        setSelectedArchitectFilter('all');
                        fetchFilteredProjects('completed', 'all');
                        setShowProjectsFilter(true);
                      }}
                      className="p-5 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-xl text-center border border-white/10 backdrop-blur-sm transform transition-all duration-300 hover:scale-105 hover:shadow-lg cursor-pointer"
                    >
                      <div className="text-3xl mb-2">✅</div>
                      <h3 className="text-xs font-semibold text-white/70 mb-2 uppercase tracking-wider">
                        Terminés
                      </h3>
                      <p className="text-3xl font-bold text-white">{stats.completedProjects}</p>
                    </button>
                    <div className="p-5 bg-gradient-to-br from-amber-500/20 to-orange-500/20 rounded-xl text-center border border-white/10 backdrop-blur-sm transform transition-all duration-300 hover:scale-105 hover:shadow-lg">
                      <div className="text-3xl mb-2">💰</div>
                      <h3 className="text-xs font-semibold text-white/70 mb-2 uppercase tracking-wider">
                        Revenu
                      </h3>
                      <p className="text-3xl font-bold text-white">
                        {stats.totalRevenue?.toLocaleString()} DA
                      </p>
                    </div>
                    <div className="p-5 bg-gradient-to-br from-rose-500/20 to-red-500/20 rounded-xl text-center border border-white/10 backdrop-blur-sm transform transition-all duration-300 hover:scale-105 hover:shadow-lg">
                      <div className="text-3xl mb-2">⏳</div>
                      <h3 className="text-xs font-semibold text-white/70 mb-2 uppercase tracking-wider">
                        Crédit
                      </h3>
                      <p className="text-3xl font-bold text-white">
                        {stats.totalOutstanding?.toLocaleString()} DA
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Filtered Projects Section */}
              {showProjectsFilter && (
                <div className="bg-white/10 backdrop-blur-2xl rounded-2xl shadow-2xl mb-8 border border-white/20 transform transition-all duration-300">
                  <div className="p-6 md:p-8">
                    <div className="flex justify-between items-center mb-6">
                      <div>
                        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                          <span className="text-3xl">
                            {projectFilterStatus === 'active' ? '🚀' : '✅'}
                          </span>
                          Projets {projectFilterStatus === 'active' ? 'En cours' : 'Terminés'}
                        </h2>
                        <p className="text-white/60 text-sm mt-1">
                          {filteredProjects.length} projet(s) trouvé(s)
                        </p>
                      </div>
                      <button
                        onClick={() => setShowProjectsFilter(false)}
                        className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all"
                      >
                        ✕ Fermer
                      </button>
                    </div>

                    {/* Architect Filter */}
                    <div className="mb-6">
                      <label className="block text-white/80 text-sm font-semibold mb-2">
                        Filtrer par architecte
                      </label>
                      <select
                        value={selectedArchitectFilter}
                        onChange={e => {
                          setSelectedArchitectFilter(e.target.value);
                          fetchFilteredProjects(projectFilterStatus, e.target.value);
                        }}
                        className="w-full md:w-64 px-4 py-2.5 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                      >
                        <option value="all" className="bg-gray-800">
                          Tous les architectes
                        </option>
                        {architects.map(arch => (
                          <option key={arch._id} value={arch._id} className="bg-gray-800">
                            {arch.firstName} {arch.lastName}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Projects Table */}
                    <div className="overflow-x-auto rounded-xl border border-white/20">
                      <table className="min-w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-white/5 backdrop-blur-sm text-white text-sm">
                            <th className="p-4 border-b border-white/10 font-bold">
                              Nom du projet
                            </th>
                            <th className="p-4 border-b border-white/10 font-bold">Client</th>
                            <th className="p-4 border-b border-white/10 font-bold">Architecte</th>
                            <th className="p-4 border-b border-white/10 font-bold">Prix</th>
                            <th className="p-4 border-b border-white/10 font-bold">Crédit</th>
                            <th className="p-4 border-b border-white/10 font-bold">Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredProjects.length === 0 ? (
                            <tr>
                              <td colSpan="6" className="p-8 text-center text-white/60">
                                Aucun projet trouvé
                              </td>
                            </tr>
                          ) : (
                            filteredProjects.map(project => (
                              <tr
                                key={project._id}
                                className="border-b border-white/5 hover:bg-white/5 transition-colors"
                              >
                                <td className="p-4 text-white font-semibold">{project.name}</td>
                                <td className="p-4 text-white/80">
                                  {project.clientId?.firstName} {project.clientId?.lastName}
                                </td>
                                <td className="p-4 text-white/80">
                                  {project.architectId?.firstName} {project.architectId?.lastName}
                                </td>
                                <td className="p-4 text-white/80">
                                  {project.price?.toLocaleString()} DA
                                </td>
                                <td className="p-4 text-white/80">
                                  {project.outstanding?.toLocaleString()} DA
                                </td>
                                <td className="p-4 text-white/80 text-sm">
                                  {formatDate(new Date(project.createdAt))}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Architect Stats Section */}
              <div className="bg-white/10 backdrop-blur-2xl rounded-2xl shadow-2xl p-6 md:p-8 border border-white/20 transform transition-all duration-300 hover:shadow-purple-500/20">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                      <span className="text-3xl">👥</span>
                      Vue d'ensemble des Architectes
                    </h2>
                    <p className="text-white/60 text-sm mt-1">
                      Gérez votre équipe et leurs projets
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      exportArchitectReportToPDF(
                        architects,
                        architectStats,
                        'architect-financial-report.pdf'
                      )
                    }
                    className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-lg transition-all duration-300 transform hover:scale-105"
                  >
                    📄 Exporter PDF
                  </button>
                </div>
                <div className="mt-6">
                  {architects.length === 0 ? (
                    <div className="text-center py-16">
                      <div className="text-6xl mb-4">👤</div>
                      <p className="text-white/60 text-lg">Aucun architecte trouvé.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-white/20">
                      <table className="min-w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-white/5 backdrop-blur-sm text-white text-xs">
                            <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider">
                              Nom complet
                            </th>
                            <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-center">
                              Total Projets
                            </th>
                            <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-center">
                              En cours
                            </th>
                            <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-center">
                              Terminés
                            </th>
                            <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-center">
                              Absence (Jours)
                            </th>
                            <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-center">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {architects.map(a => {
                            const rawStat = architectStats.find(s => s._id === a._id);
                            const stat = {
                              totalProjects: rawStat?.totalProjects ?? 0,
                              ongoingProjects: rawStat?.ongoingProjects ?? 0,
                              completedProjects: rawStat?.completedProjects ?? 0,
                              absenceDays: a.absenceDays ?? 0,
                            };
                            return (
                              <tr
                                key={a._id}
                                className="bg-white/5 hover:bg-white/10 backdrop-blur-sm transition-all duration-200 text-sm border-b border-white/5"
                              >
                                <td className="p-4 font-semibold">
                                  <button
                                    onClick={() => navigate(`/architects/${a._id}`)}
                                    className="text-cyan-400 hover:text-cyan-300 font-bold underline decoration-2 underline-offset-2 transition-colors"
                                  >
                                    {(a.firstName || '').toUpperCase()}{' '}
                                    {(a.lastName || '').toUpperCase()}
                                  </button>
                                </td>
                                <td className="p-4 text-center text-white font-semibold">
                                  {stat.totalProjects}
                                </td>
                                <td className="p-4 text-center text-white font-semibold">
                                  {stat.ongoingProjects}
                                </td>
                                <td className="p-4 text-center text-white font-semibold">
                                  {stat.completedProjects}
                                </td>
                                <td className="p-4 text-center text-white font-semibold">
                                  {stat.absenceDays}
                                </td>
                                <td className="p-4 text-center">
                                  <button
                                    onClick={() => setArchitectPasswordModal(a)}
                                    className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-lg text-xs font-bold shadow-lg transition-all duration-300 transform hover:scale-105"
                                  >
                                    🔑 Définir le mot de passe
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* App Name Configuration Section */}
              <div className="bg-white/10 backdrop-blur-2xl rounded-2xl shadow-2xl mt-8 border border-white/20 transform transition-all duration-300 hover:shadow-purple-500/20">
                <div className="p-6 md:p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <span className="text-3xl">✨</span>
                    <div>
                      <h2 className="text-2xl font-bold text-white">Nom de l'application</h2>
                      <p className="text-white/60 text-sm mt-1">
                        Personnaliser le nom qui apparaît sur la page d'accueil
                      </p>
                    </div>
                  </div>
                  <div className="bg-white/5 rounded-xl p-6 border border-white/10">
                    {editingAppName ? (
                      <div className="space-y-4">
                        <input
                          type="text"
                          value={tempAppName}
                          onChange={e => setTempAppName(e.target.value)}
                          className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                          placeholder="Nom de l'application"
                        />
                        <div className="flex gap-3">
                          <button
                            onClick={handleSaveAppName}
                            disabled={isSavingAppName}
                            className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-50"
                          >
                            {isSavingAppName ? 'Enregistrement...' : '💾 Enregistrer'}
                          </button>
                          <button
                            onClick={() => {
                              setEditingAppName(false);
                              setTempAppName(appName);
                            }}
                            disabled={isSavingAppName}
                            className="flex-1 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-50"
                          >
                            ❌ Annuler
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-white/60 text-sm mb-1">Nom actuel :</p>
                          <p className="text-2xl font-bold text-white">{appName}</p>
                        </div>
                        <button
                          onClick={() => setEditingAppName(true)}
                          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105"
                        >
                          ✏️ Modifier
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Storage Settings Section */}
              <div
                id="storageSettings"
                className="bg-white/10 backdrop-blur-2xl rounded-2xl shadow-2xl mt-8 border border-white/20 transform transition-all duration-300 hover:shadow-purple-500/20"
              >
                <div className="p-6 md:p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <span className="text-3xl">💾</span>
                    <div>
                      <h2 className="text-2xl font-bold text-white">Paramètres de stockage</h2>
                      <p className="text-white/60 text-sm mt-1">
                        Configurer l'emplacement de stockage des documents
                      </p>
                    </div>
                  </div>
                  <StorageSettings />
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Document Configuration Modal */}
      {showDocumentConfig && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowDocumentConfig(false)}
        >
          <div className="bg-gradient-to-br from-slate-900 via-purple-900/50 to-slate-900 border border-white/20 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
              <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                <span className="text-3xl">📋</span>
                Configuration Documents & Correspondances
              </h2>
              <button
                onClick={() => setShowDocumentConfig(false)}
                className="text-white/60 hover:text-white text-2xl transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-100px)]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Document Types Section */}
                <div className="bg-white/5 rounded-xl p-6 border border-white/10">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <span>📄</span>
                    Types de documents
                  </h3>

                  {/* Add Form */}
                  <div className="flex gap-2 mb-4">
                    <input
                      type="text"
                      value={newDocumentType}
                      onChange={e => setNewDocumentType(e.target.value)}
                      onKeyPress={e => e.key === 'Enter' && handleAddDocumentType()}
                      placeholder="Nouveau type..."
                      className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                    <button
                      onClick={handleAddDocumentType}
                      disabled={isAddingDocType || !newDocumentType.trim()}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isAddingDocType ? '...' : '➕'}
                    </button>
                  </div>

                  {/* List */}
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {documentTypes.map((type, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-center p-3 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-colors group"
                      >
                        <span className="text-white text-sm">{type}</span>
                        <button
                          onClick={() => handleDeleteDocumentType(type)}
                          className="text-red-400 hover:text-red-300 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Supprimer"
                        >
                          🗑️
                        </button>
                      </div>
                    ))}
                    {documentTypes.length === 0 && (
                      <p className="text-white/40 text-sm text-center py-4">Aucun type configuré</p>
                    )}
                  </div>
                </div>

                {/* Administration Sources Section */}
                <div className="bg-white/5 rounded-xl p-6 border border-white/10">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <span>🏛️</span>
                    Sources d'administration
                  </h3>

                  {/* Add Form */}
                  <div className="flex gap-2 mb-4">
                    <input
                      type="text"
                      value={newAdminSource}
                      onChange={e => setNewAdminSource(e.target.value)}
                      onKeyPress={e => e.key === 'Enter' && handleAddAdminSource()}
                      placeholder="Nouvelle source..."
                      className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                    <button
                      onClick={handleAddAdminSource}
                      disabled={isAddingAdminSource || !newAdminSource.trim()}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isAddingAdminSource ? '...' : '➕'}
                    </button>
                  </div>

                  {/* List */}
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {administrationSources.map((source, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-center p-3 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-colors group"
                      >
                        <span className="text-white text-sm">{source}</span>
                        <button
                          onClick={() => handleDeleteAdminSource(source)}
                          className="text-red-400 hover:text-red-300 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Supprimer"
                        >
                          🗑️
                        </button>
                      </div>
                    ))}
                    {administrationSources.length === 0 && (
                      <p className="text-white/40 text-sm text-center py-4">
                        Aucune source configurée
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Info Note */}
              <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <p className="text-blue-200 text-sm">
                  💡 <strong>Note :</strong> Les modifications s'appliquent immédiatement aux
                  nouveaux documents. Les documents existants conservent leurs anciennes valeurs.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Plan Configuration Modal */}
      {showPlanConfig && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowPlanConfig(false)}
        >
          <div className="bg-gradient-to-br from-slate-900 via-purple-900/50 to-slate-900 border border-white/20 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
              <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                <span className="text-3xl">🏗️</span>
                Configuration des Types de Plan et Phases
              </h2>
              <button
                onClick={() => setShowPlanConfig(false)}
                className="text-white/60 hover:text-white text-2xl transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-100px)]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Plan Types Section */}
                <div className="bg-white/5 rounded-xl p-6 border border-white/10">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <span>🏗️</span>
                    Types de Plan
                  </h3>

                  {/* Add Form */}
                  <div className="flex gap-2 mb-4">
                    <input
                      type="text"
                      value={newPlanType}
                      onChange={e => setNewPlanType(e.target.value)}
                      onKeyPress={e => e.key === 'Enter' && handleAddPlanType()}
                      placeholder="Nouveau type..."
                      className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                    <button
                      onClick={handleAddPlanType}
                      disabled={isAddingPlanType || !newPlanType.trim()}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isAddingPlanType ? '...' : '➕'}
                    </button>
                  </div>

                  {/* List */}
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {planTypes.map((type, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-center p-3 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-colors group"
                      >
                        <span className="text-white text-sm">{type}</span>
                        <button
                          onClick={() => handleDeletePlanType(idx)}
                          className="text-red-400 hover:text-red-300 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Supprimer"
                        >
                          🗑️
                        </button>
                      </div>
                    ))}
                    {planTypes.length === 0 && (
                      <p className="text-white/40 text-sm text-center py-4">Aucun type configuré</p>
                    )}
                  </div>
                </div>

                {/* Phases Section */}
                <div className="bg-white/5 rounded-xl p-6 border border-white/10">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <span>📊</span>
                    Phases
                  </h3>

                  {/* Add Form */}
                  <div className="flex gap-2 mb-4">
                    <input
                      type="text"
                      value={newPhase}
                      onChange={e => setNewPhase(e.target.value)}
                      onKeyPress={e => e.key === 'Enter' && handleAddPhase()}
                      placeholder="Nouvelle phase..."
                      className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                    <button
                      onClick={handleAddPhase}
                      disabled={isAddingPhase || !newPhase.trim()}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isAddingPhase ? '...' : '➕'}
                    </button>
                  </div>

                  {/* List */}
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {phases.map((phase, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-center p-3 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-colors group"
                      >
                        <span className="text-white text-sm">{phase}</span>
                        <button
                          onClick={() => handleDeletePhase(idx)}
                          className="text-red-400 hover:text-red-300 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Supprimer"
                        >
                          🗑️
                        </button>
                      </div>
                    ))}
                    {phases.length === 0 && (
                      <p className="text-white/40 text-sm text-center py-4">
                        Aucune phase configurée
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Info Note */}
              <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <p className="text-blue-200 text-sm">
                  💡 <strong>Note :</strong> Ces options apparaissent dans les listes déroulantes
                  lors de la création ou modification de projets.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
