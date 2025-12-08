import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDate } from './utils/dateUtils';

const API_BASE = 'http://localhost:5000';

const getAuthHeaders = () => {
  const token = localStorage.getItem('authToken');
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',

  };
};

function SuivisChantier() {
  const navigate = useNavigate();

  // États
  const [cashflows, setCashflows] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState('');
  const [projectSearch, setProjectSearch] = useState('');
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [sortField, setSortField] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [stats, setStats] = useState({
    totalCashflows: 0,
    totalIncome: 0,
    totalExpense: 0,
    totalBalance: 0,
  });
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCashflow, setEditingCashflow] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingCashflow, setDeletingCashflow] = useState(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [categories, setCategories] = useState({ income: [], expense: [] });
  const [editingCategories, setEditingCategories] = useState({ income: [], expense: [] });
  const [newIncomeCategory, setNewIncomeCategory] = useState('');
  const [newExpenseCategory, setNewExpenseCategory] = useState('');

  // Charger les données au montage
  useEffect(() => {
    fetchCashflows();
    fetchProjects();
    fetchStats();
    fetchCategories();
  }, []);

  const fetchCashflows = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/cashflows?limit=1000`, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) throw new Error('Erreur lors du chargement');

      const data = await response.json();
      setCashflows(data);
    } catch (error) {
      console.error('Erreur:', error);
      toast.error('Erreur lors du chargement des suivis');
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await fetch(`${API_BASE}/projects?limit=1000`, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) throw new Error('Erreur lors du chargement des projets');

      const data = await response.json();
      const projectsArray = Array.isArray(data) ? data : data.data || [];
      setProjects(projectsArray);
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/cashflows/stats/summary`, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) throw new Error('Erreur');

      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Erreur stats:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/categories`, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) throw new Error('Erreur');

      const data = await response.json();
      setCategories(data);
    } catch (error) {
      console.error('Erreur catégories:', error);
    }
  };

  const handleOpenCategoryModal = () => {
    setEditingCategories({
      income: [...categories.income],
      expense: [...categories.expense],
    });
    setShowCategoryModal(true);
  };

  const handleAddIncomeCategory = () => {
    if (newIncomeCategory.trim()) {
      setEditingCategories({
        ...editingCategories,
        income: [...editingCategories.income, newIncomeCategory.trim()],
      });
      setNewIncomeCategory('');
    }
  };

  const handleAddExpenseCategory = () => {
    if (newExpenseCategory.trim()) {
      setEditingCategories({
        ...editingCategories,
        expense: [...editingCategories.expense, newExpenseCategory.trim()],
      });
      setNewExpenseCategory('');
    }
  };

  const handleRemoveIncomeCategory = index => {
    setEditingCategories({
      ...editingCategories,
      income: editingCategories.income.filter((_, i) => i !== index),
    });
  };

  const handleRemoveExpenseCategory = index => {
    setEditingCategories({
      ...editingCategories,
      expense: editingCategories.expense.filter((_, i) => i !== index),
    });
  };

  const handleSaveCategories = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/categories`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(editingCategories),
      });

      if (!response.ok) throw new Error('Erreur lors de la mise à jour');

      toast.success('Catégories mises à jour avec succès');
      setCategories(editingCategories);
      setShowCategoryModal(false);
    } catch (error) {
      console.error('Erreur:', error);
      toast.error('Impossible de mettre à jour les catégories');
    }
  };

  const handleCreateCashflow = async e => {
    e.preventDefault();

    if (!selectedProject) {
      toast.error('Veuillez sélectionner un projet');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/api/cashflows`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId: selectedProject,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Erreur lors de la création');
      }

      const newCashflow = await response.json();
      toast.success('Suivi créé avec succès!');
      setShowCreateModal(false);
      setSelectedProject('');
      setProjectSearch('');
      setShowProjectDropdown(false);
      fetchCashflows();
      fetchStats();

      // Naviguer vers le détail
      navigate(`/suivis-chantier/${newCashflow._id}`);
    } catch (error) {
      console.error('Erreur:', error);
      toast.error(error.message);
    }
  };

  // Filtrer et trier les cashflows
  const filteredCashflows = cashflows
    .filter(cf => {
      const matchesStatus = filterStatus === 'all' || cf.status === filterStatus;

      // Get names from populated objects or cached strings
      const projectName = cf.projectId?.name || cf.projectName || '';
      const clientName = cf.clientId
        ? `${cf.clientId.firstName} ${cf.clientId.lastName}`
        : cf.clientName || '';
      const architectName = cf.architectId
        ? `${cf.architectId.firstName} ${cf.architectId.lastName}`
        : cf.architectName || '';

      const matchesSearch =
        searchTerm === '' ||
        projectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        architectName.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesStatus && matchesSearch;
    })
    .sort((a, b) => {
      let aVal, bVal;

      // Handle nested fields
      if (sortField === 'balance') {
        aVal = a.summary?.currentBalance || 0;
        bVal = b.summary?.currentBalance || 0;
      } else if (sortField === 'income') {
        aVal = a.summary?.totalIncome || 0;
        bVal = b.summary?.totalIncome || 0;
      } else if (sortField === 'expense') {
        aVal = a.summary?.totalExpense || 0;
        bVal = b.summary?.totalExpense || 0;
      } else if (sortField === 'projectName') {
        aVal = (a.projectName || '').toLowerCase();
        bVal = (b.projectName || '').toLowerCase();
      } else if (sortField === 'clientName') {
        aVal = (a.clientName || '').toLowerCase();
        bVal = (b.clientName || '').toLowerCase();
      } else if (sortField === 'createdAt') {
        aVal = new Date(a.createdAt || 0);
        bVal = new Date(b.createdAt || 0);
      } else {
        aVal = a[sortField];
        bVal = b[sortField];
      }

      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
      } else {
        return aVal < bVal ? 1 : aVal > bVal ? -1 : 0;
      }
    });

  // Pagination
  const totalPages = Math.ceil(filteredCashflows.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedCashflows = filteredCashflows.slice(startIndex, endIndex);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterStatus]);

  const handleSort = field => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };



  const handleDeleteClick = (e, cashflow) => {
    e.stopPropagation();
    setDeletingCashflow(cashflow);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (deletePassword.toUpperCase() !== 'SUPPRIMER') {
      toast.error('Tapez SUPPRIMER pour confirmer');
      return;
    }

    setIsDeleting(true);
    try {
      const response = await fetch(`${API_BASE}/api/cashflows/${deletingCashflow._id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (!response.ok) throw new Error('Erreur lors de la suppression');

      toast.success('Suivi supprimé avec succès');
      setShowDeleteModal(false);
      setDeletingCashflow(null);
      setDeletePassword('');
      fetchCashflows();
      fetchStats();
    } catch (error) {
      console.error('Erreur:', error);
      toast.error('Impossible de supprimer le suivi');
    } finally {
      setIsDeleting(false);
    }
  };

  // Export PDF
  const handleExportPDF = async () => {
    try {
      // Fetch logo and app name
      const [logoBlob, appNameData] = await Promise.all([
        fetch(`${API_BASE}/api/director/logo`)
          .then(res => (res.ok ? res.blob() : null))
          .catch(() => null),
        fetch(`${API_BASE}/config/app-name`)
          .then(res => (res.ok ? res.json() : { appName: 'ARCHISTAR Manager' }))
          .catch(() => ({ appName: 'ARCHISTAR Manager' })),
      ]);

      const appName = appNameData.appName || 'ARCHISTAR Manager';

      // Convert logo to base64
      let logoBase64 = null;
      if (logoBlob) {
        logoBase64 = await new Promise(resolve => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(logoBlob);
        });
      }

      // PDF-safe currency formatter
      const formatPDFCurrency = amount => {
        return new Intl.NumberFormat('fr-DZ', {
          style: 'currency',
          currency: 'DZD',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        })
          .format(amount || 0)
          .replace(/\s/g, ' '); // Use non-breaking space
      };

      const doc = new jsPDF();

      // === PROFESSIONAL HEADER ===
      // App name (left side)
      doc.setFontSize(18);
      doc.setFont(undefined, 'bold');
      doc.text(appName, 14, 15);

      doc.setFontSize(9);
      doc.setFont(undefined, 'normal');
      doc.text('Suivi Financier des Chantiers', 14, 21);

      // Add logo if available (right side, maintaining aspect ratio)
      if (logoBase64) {
        const img = new Image();
        img.src = logoBase64;
        const logoHeight = 25;
        const logoWidth = (img.width / img.height) * logoHeight;
        doc.addImage(logoBase64, 'PNG', 196 - logoWidth, 8, logoWidth, logoHeight);
      }

      // === DOCUMENT TITLE ===
      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text('LISTE DES SUIVIS CHANTIER', 105, 45, { align: 'center' });

      // Separator line
      doc.setDrawColor(71, 85, 105);
      // === SUMMARY BOX ===
      doc.setFillColor(245, 247, 250); // light gray
      doc.roundedRect(14, 68, 182, 18, 2, 2, 'F');

      doc.setFontSize(10);
      doc.setFont(undefined, 'bold');

      // Total Entrées (green)
      doc.setTextColor(34, 197, 94); // green-600
      doc.text('Total Entrées:', 20, 74);
      doc.text(formatPDFCurrency(stats.totalIncome), 20, 80);

      // Total Sorties (red)
      doc.setTextColor(220, 38, 38); // red-600
      doc.text('Total Sorties:', 80, 74);
      doc.text(formatPDFCurrency(stats.totalExpense), 80, 80);

      // Solde Total (blue or red)
      if (stats.totalBalance >= 0) {
        doc.setTextColor(79, 70, 229); // indigo-600
      } else {
        doc.setTextColor(220, 38, 38); // red-600
      }
      doc.text('Solde Total:', 145, 74);
      doc.text(formatPDFCurrency(stats.totalBalance), 145, 80);

      // Reset text color
      doc.setTextColor(0, 0, 0);

      // Table
      autoTable(doc, {
        startY: 92,
        head: [
          ['Projet', 'Client', 'Architecte', 'Entrées', 'Sorties', 'Solde', 'Statut', 'Trans.'],
        ],
        body: filteredCashflows.map(cf => [
          cf.projectId?.name || cf.projectName || '-',
          cf.clientId ? `${cf.clientId.firstName} ${cf.clientId.lastName}` : cf.clientName || '-',
          cf.architectId
            ? `${cf.architectId.firstName} ${cf.architectId.lastName}`
            : cf.architectName || '-',
          formatPDFCurrency(cf.summary?.totalIncome || 0),
          formatPDFCurrency(cf.summary?.totalExpense || 0),
          formatPDFCurrency(cf.summary?.currentBalance || 0),
          cf.status === 'active' ? 'Actif' : cf.status === 'completed' ? 'Terminé' : 'Archivé',
          (cf.transactions?.length || 0).toString(),
        ]),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [71, 85, 105] }, // slate-700
        columnStyles: {
          3: { halign: 'right' }, // Entrées
          4: { halign: 'right' }, // Sorties
          5: { halign: 'right', fontStyle: 'bold' }, // Solde
          7: { halign: 'center' }, // Trans.
        },
      });

      doc.save(`suivis-chantier-${new Date().toISOString().split('T')[0]}.pdf`);
      toast.success('PDF exporté avec succès!');
    } catch (err) {
      console.error('Export PDF error:', err);
      toast.error("Échec de l'exportation PDF");
    }
  };

  // Projets disponibles (sans cashflow existant)
  const availableProjects = projects.filter(
    project => !cashflows.some(cf => cf.projectId === project._id)
  );

  const formatCurrency = amount => {
    return new Intl.NumberFormat('fr-DZ', {
      style: 'currency',
      currency: 'DZD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl text-gray-600">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      {/* En-tête */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/')}
          className="text-indigo-400 hover:text-indigo-300 font-medium mb-4 flex items-center"
        >
          ← Retour à l'accueil
        </button>
        <h1 className="text-4xl font-bold text-white mb-2">💰 Suivis Chantier</h1>
        <p className="text-gray-300">Gestion financière des projets</p>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium">Total Suivis</p>
              <p className="text-3xl font-bold text-gray-800 mt-2">{stats.totalCashflows}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <span className="text-2xl">📊</span>
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium">Total Entrées</p>
              <p className="text-2xl font-bold text-green-600 mt-2">
                {formatCurrency(stats.totalIncome)}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <span className="text-2xl">💵</span>
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-red-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium">Total Sorties</p>
              <p className="text-2xl font-bold text-red-600 mt-2">
                {formatCurrency(stats.totalExpense)}
              </p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
              <span className="text-2xl">💸</span>
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-indigo-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium">Solde Total</p>
              <p
                className={`text-2xl font-bold mt-2 ${stats.totalBalance >= 0 ? 'text-indigo-600' : 'text-red-600'
                  }`}
              >
                {formatCurrency(stats.totalBalance)}
              </p>
            </div>
            <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
              <span className="text-2xl">💰</span>
            </div>
          </div>
        </div>
      </div>

      {/* Barre d'actions */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 mb-8 border border-gray-200">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          {/* Recherche */}
          <div className="flex-1 w-full">
            <input
              type="text"
              placeholder="🔍 Rechercher par projet, client ou architecte..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>

          {/* Filtres */}
          <div className="flex gap-2">
            {['all', 'active', 'completed', 'archived'].map(status => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${filterStatus === status
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
              >
                {status === 'all'
                  ? 'Tous'
                  : status === 'active'
                    ? 'Actifs'
                    : status === 'completed'
                      ? 'Terminés'
                      : 'Archivés'}
              </button>
            ))}
          </div>

          {/* Boutons Actions */}
          <div className="flex gap-2">
            <button
              onClick={handleOpenCategoryModal}
              className="bg-amber-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-amber-700 transform hover:scale-105 transition-all shadow-lg whitespace-nowrap flex items-center gap-2"
            >
              🏷️ Catégories
            </button>
            <button
              onClick={handleExportPDF}
              className="bg-red-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-red-700 transform hover:scale-105 transition-all shadow-lg whitespace-nowrap flex items-center gap-2"
            >
              📄 Export PDF
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-6 py-3 rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 transform hover:scale-105 transition-all shadow-lg whitespace-nowrap"
            >
              ➕ Nouveau Suivi
            </button>
          </div>
        </div>
      </div>

      {/* Table des suivis */}
      {filteredCashflows.length === 0 ? (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-12 text-center border border-gray-200">
          <div className="text-6xl mb-4">📭</div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">Aucun suivi trouvé</h3>
          <p className="text-gray-500">
            {searchTerm || filterStatus !== 'all'
              ? 'Essayez de modifier vos filtres de recherche'
              : 'Créez votre premier suivi financier'}
          </p>
        </div>
      ) : (
        <>
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg overflow-hidden border border-gray-200">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-slate-700 to-slate-800 text-white">
                  <tr>
                    <th
                      className="px-6 py-4 text-left text-sm font-semibold cursor-pointer hover:bg-slate-600"
                      onClick={() => handleSort('projectName')}
                    >
                      <div className="flex items-center gap-2">
                        Projet
                        {sortField === 'projectName' ? (
                          <span className="text-yellow-300 font-bold">
                            {sortOrder === 'asc' ? '↑' : '↓'}
                          </span>
                        ) : (
                          <span className="text-gray-400 opacity-50">↕</span>
                        )}
                      </div>
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Client</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Architecte</th>
                    <th
                      className="px-6 py-4 text-right text-sm font-semibold cursor-pointer hover:bg-slate-600"
                      onClick={() => handleSort('income')}
                    >
                      <div className="flex items-center justify-end gap-2">
                        Entrées
                        {sortField === 'income' ? (
                          <span className="text-yellow-300 font-bold">
                            {sortOrder === 'asc' ? '↑' : '↓'}
                          </span>
                        ) : (
                          <span className="text-gray-400 opacity-50">↕</span>
                        )}
                      </div>
                    </th>
                    <th
                      className="px-6 py-4 text-right text-sm font-semibold cursor-pointer hover:bg-slate-600"
                      onClick={() => handleSort('expense')}
                    >
                      <div className="flex items-center justify-end gap-2">
                        Sorties
                        {sortField === 'expense' ? (
                          <span className="text-yellow-300 font-bold">
                            {sortOrder === 'asc' ? '↑' : '↓'}
                          </span>
                        ) : (
                          <span className="text-gray-400 opacity-50">↕</span>
                        )}
                      </div>
                    </th>
                    <th
                      className="px-6 py-4 text-right text-sm font-semibold cursor-pointer hover:bg-slate-600"
                      onClick={() => handleSort('balance')}
                    >
                      <div className="flex items-center justify-end gap-2">
                        Solde
                        {sortField === 'balance' ? (
                          <span className="text-yellow-300 font-bold">
                            {sortOrder === 'asc' ? '↑' : '↓'}
                          </span>
                        ) : (
                          <span className="text-gray-400 opacity-50">↕</span>
                        )}
                      </div>
                    </th>
                    <th className="px-6 py-4 text-center text-sm font-semibold">Status</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold">Transactions</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {paginatedCashflows.map((cashflow, index) => (
                    <tr
                      key={cashflow._id}
                      onClick={() => navigate(`/suivis-chantier/${cashflow._id}`)}
                      className={`cursor-pointer hover:bg-indigo-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                        }`}
                    >
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-900">
                          {cashflow.projectId?.name || cashflow.projectName || '-'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {formatDate(new Date(cashflow.createdAt))}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-700">
                        {cashflow.clientId
                          ? `${cashflow.clientId.firstName} ${cashflow.clientId.lastName}`
                          : cashflow.clientName || '-'}
                      </td>
                      <td className="px-6 py-4 text-gray-700">
                        {cashflow.architectId
                          ? `${cashflow.architectId.firstName} ${cashflow.architectId.lastName}`
                          : cashflow.architectName || '-'}
                      </td>
                      <td className="px-6 py-4 text-right font-semibold text-green-600">
                        {formatCurrency(cashflow.summary?.totalIncome)}
                      </td>
                      <td className="px-6 py-4 text-right font-semibold text-red-600">
                        {formatCurrency(cashflow.summary?.totalExpense)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span
                          className={`font-bold text-base ${(cashflow.summary?.currentBalance || 0) >= 0
                            ? 'text-indigo-600'
                            : 'text-red-600'
                            }`}
                        >
                          {formatCurrency(cashflow.summary?.currentBalance)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${cashflow.status === 'active'
                            ? 'bg-green-100 text-green-700'
                            : cashflow.status === 'completed'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-gray-100 text-gray-700'
                            }`}
                        >
                          {cashflow.status === 'active'
                            ? 'Actif'
                            : cashflow.status === 'completed'
                              ? 'Terminé'
                              : 'Archivé'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center text-gray-700 font-medium">
                        {cashflow.transactions?.length || 0}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={e => handleDeleteClick(e, cashflow)}
                          className="p-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-colors"
                          title="Supprimer"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between bg-white/80 backdrop-blur-sm rounded-xl shadow-lg px-6 py-4 border border-gray-200">
              <div className="text-sm text-gray-600">
                Affichage de {startIndex + 1} à {Math.min(endIndex, filteredCashflows.length)} sur{' '}
                {filteredCashflows.length} suivis
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  ← Précédent
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-2 rounded-lg font-medium transition-all ${currentPage === page
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  Suivant →
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal Créer Nouveau Suivi */}
      {showCreateModal && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}
        >
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8" onClick={e => e.stopPropagation()}>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Créer un Nouveau Suivi</h2>

            <form onSubmit={handleCreateCashflow}>
              {/* Sélection du projet */}
              <div className="mb-6 relative">
                <label className="block text-sm font-medium text-gray-700 mb-2">Projet *</label>
                <input
                  type="text"
                  value={projectSearch}
                  onChange={e => {
                    setProjectSearch(e.target.value);
                    setShowProjectDropdown(true);
                    setSelectedProject('');
                  }}
                  onFocus={() => setShowProjectDropdown(true)}
                  placeholder="Rechercher un projet..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required={!selectedProject}
                />
                {selectedProject && (
                  <div className="mt-2 px-4 py-2 bg-indigo-50 border border-indigo-200 rounded-lg flex items-center justify-between">
                    <span className="text-sm text-indigo-900 font-medium">
                      ✓ {availableProjects.find(p => p._id === selectedProject)?.name || 'Sélectionné'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProject('');
                        setProjectSearch('');
                      }}
                      className="text-indigo-600 hover:text-indigo-800"
                    >
                      ✕
                    </button>
                  </div>
                )}
                {showProjectDropdown && !selectedProject && availableProjects.filter(p => {
                  const searchLower = projectSearch.toLowerCase();
                  const clientName = p.clientId
                    ? `${p.clientId.firstName} ${p.clientId.lastName}`.toLowerCase()
                    : (p.client || '').toLowerCase();
                  const projectName = (p.name || '').toLowerCase();
                  const projectCode = (p.generatedPlanCode || p.projectCode || '').toLowerCase();
                  return projectName.includes(searchLower) || clientName.includes(searchLower) || projectCode.includes(searchLower);
                }).length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                    {availableProjects
                      .filter(p => {
                        const searchLower = projectSearch.toLowerCase();
                        const clientName = p.clientId
                          ? `${p.clientId.firstName} ${p.clientId.lastName}`.toLowerCase()
                          : (p.client || '').toLowerCase();
                        const projectName = (p.name || '').toLowerCase();
                        const projectCode = (p.generatedPlanCode || p.projectCode || '').toLowerCase();
                        return projectName.includes(searchLower) || clientName.includes(searchLower) || projectCode.includes(searchLower);
                      })
                      .map(project => {
                        const clientName = project.clientId
                          ? `${project.clientId.firstName} ${project.clientId.lastName}`
                          : project.client || 'Client inconnu';
                        const projectCode = project.generatedPlanCode || project.projectCode || '';
                        const date = formatDate(new Date(project.createdAt));
                        return (
                          <button
                            key={project._id}
                            type="button"
                            onClick={() => {
                              setSelectedProject(project._id);
                              setProjectSearch('');
                              setShowProjectDropdown(false);
                            }}
                            className="w-full px-4 py-3 text-left hover:bg-indigo-50 transition-colors border-b border-gray-100 last:border-b-0"
                          >
                            <div className="font-medium text-gray-900">{project.name}</div>
                            <div className="text-sm text-gray-600">
                              {clientName} {projectCode ? `[${projectCode}]` : ''} • {date}
                            </div>
                          </button>
                        );
                      })}
                  </div>
                )}
                {availableProjects.length === 0 && (
                  <p className="text-sm text-amber-600 mt-2">
                    ⚠️ Tous les projets ont déjà un suivi
                  </p>
                )}
              </div>

              {/* Boutons */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setSelectedProject('');
                    setProjectSearch('');
                    setShowProjectDropdown(false);
                  }}
                  className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-300 transition-all"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={availableProjects.length === 0}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Créer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Modifier */}
      {showEditModal && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}
        >
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 border border-white/10" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-bold mb-5 text-white">✏️ Modifier le suivi</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-white/80 mb-2">Projet</label>
              <div className="px-4 py-3 bg-white/10 rounded-xl text-white">
                {editingCashflow?.projectName || '-'}
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-white/80 mb-2">
                Budget Initial (DZD)
              </label>
              <input
                type="number"
                value={editInitialBudget}
                onChange={e => setEditInitialBudget(e.target.value)}
                placeholder="0"
                className="w-full px-4 py-3 border border-white/20 rounded-xl bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                min="0"
                step="1000"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingCashflow(null);
                  setEditInitialBudget('');
                }}
                disabled={isUpdating}
                className="flex-1 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all backdrop-blur-sm border border-white/20 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={handleUpdateCashflow}
                disabled={isUpdating}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-xl font-semibold shadow transition-all transform hover:scale-105 disabled:opacity-50"
              >
                {isUpdating ? '⏳ Mise à jour...' : '💾 Mettre à jour'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Supprimer */}
      {showDeleteModal && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={(e) => e.target === e.currentTarget && setShowDeleteModal(false)}
        >
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 border border-white/10" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-bold mb-5 text-rose-400">⚠️ Supprimer le suivi</h3>

            <div className="mb-4">
              <p className="text-white/90 mb-2">Êtes-vous sûr de vouloir supprimer ce suivi ?</p>
              <div className="px-4 py-3 bg-white/10 rounded-xl text-white font-semibold">
                {deletingCashflow?.projectName || '-'}
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-white/80 mb-2">
                Mot de passe administrateur
              </label>
              <input
                type="password"
                value={deletePassword}
                onChange={e => setDeletePassword(e.target.value)}
                placeholder="Entrez le mot de passe"
                className="w-full px-4 py-3 border border-rose-500/30 rounded-xl bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-rose-500/50"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletingCashflow(null);
                  setDeletePassword('');
                }}
                disabled={isDeleting}
                className="flex-1 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all backdrop-blur-sm border border-white/20 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting || !deletePassword}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white rounded-xl font-semibold shadow transition-all transform hover:scale-105 disabled:opacity-50"
              >
                {isDeleting ? '⏳ Suppression...' : '🗑️ Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Catégories */}
      {showCategoryModal && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={(e) => e.target === e.currentTarget && setShowCategoryModal(false)}
        >
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl shadow-2xl max-w-4xl w-full p-6 border border-white/10 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-bold mb-5 text-white">🏷️ Gestion des Catégories</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Catégories Entrées */}
              <div>
                <h4 className="text-lg font-semibold text-green-400 mb-3">Catégories Entrées 💵</h4>
                <div className="mb-3 flex gap-2">
                  <input
                    type="text"
                    value={newIncomeCategory}
                    onChange={e => setNewIncomeCategory(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleAddIncomeCategory()}
                    placeholder="Nouvelle catégorie..."
                    className="flex-1 px-3 py-2 border border-green-500/30 rounded-lg bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-green-500/50"
                  />
                  <button
                    onClick={handleAddIncomeCategory}
                    className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg font-semibold transition-all"
                  >
                    ➕
                  </button>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {editingCategories.income.map((cat, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between bg-white/5 px-3 py-2 rounded-lg border border-white/10"
                    >
                      <span className="text-white">{cat}</span>
                      <button
                        onClick={() => handleRemoveIncomeCategory(index)}
                        className="text-red-400 hover:text-red-300 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Catégories Sorties */}
              <div>
                <h4 className="text-lg font-semibold text-red-400 mb-3">Catégories Sorties 💸</h4>
                <div className="mb-3 flex gap-2">
                  <input
                    type="text"
                    value={newExpenseCategory}
                    onChange={e => setNewExpenseCategory(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleAddExpenseCategory()}
                    placeholder="Nouvelle catégorie..."
                    className="flex-1 px-3 py-2 border border-red-500/30 rounded-lg bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-red-500/50"
                  />
                  <button
                    onClick={handleAddExpenseCategory}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg font-semibold transition-all"
                  >
                    ➕
                  </button>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {editingCategories.expense.map((cat, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between bg-white/5 px-3 py-2 rounded-lg border border-white/10"
                    >
                      <span className="text-white">{cat}</span>
                      <button
                        onClick={() => handleRemoveExpenseCategory(index)}
                        className="text-red-400 hover:text-red-300 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowCategoryModal(false);
                  setNewIncomeCategory('');
                  setNewExpenseCategory('');
                }}
                className="flex-1 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all backdrop-blur-sm border border-white/20"
              >
                Annuler
              </button>
              <button
                onClick={handleSaveCategories}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white rounded-xl font-semibold shadow transition-all transform hover:scale-105"
              >
                💾 Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SuivisChantier;
