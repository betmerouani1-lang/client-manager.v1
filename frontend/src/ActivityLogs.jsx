// src/ActivityLogs.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { formatDate } from './utils/dateUtils';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Action category translations
const CATEGORY_LABELS = {
  auth: 'Authentification',
  project: 'Projets',
  client: 'Clients',
  architect: 'Architectes',
  cashflow: 'Trésorerie',
  plan: 'Plans',
  settings: 'Paramètres',
  data: 'Données',
  system: 'Système'
};

// Action type translations
const ACTION_LABELS = {
  login_success: 'Connexion réussie',
  login_failed: 'Échec de connexion',
  logout: 'Déconnexion',
  project_create: 'Création projet',
  project_update: 'Modification projet',
  project_delete: 'Suppression projet',
  project_restore: 'Restauration projet',
  project_payment_add: 'Ajout paiement',
  project_transfer: 'Transfert architecte',
  client_create: 'Création client',
  client_update: 'Modification client',
  client_delete: 'Suppression client',
  client_restore: 'Restauration client',
  client_document_upload: 'Upload document',
  client_document_delete: 'Suppression document',
  architect_create: 'Création architecte',
  architect_update: 'Modification architecte',
  architect_delete: 'Suppression architecte',
  architect_password_reset: 'Réinitialisation mot de passe',
  cashflow_create: 'Création trésorerie',
  cashflow_update: 'Modification trésorerie',
  cashflow_delete: 'Suppression trésorerie',
  cashflow_transaction_add: 'Ajout transaction',
  plan_create: 'Création plan',
  plan_update: 'Modification plan',
  plan_delete: 'Suppression plan',
  plan_status_change: 'Changement statut plan',
  settings_update: 'Modification paramètres',
  storage_path_change: 'Changement stockage',
  data_export: 'Export données',
  data_import: 'Import données',
  data_backup: 'Sauvegarde',
  data_restore: 'Restauration',
  system_error: 'Erreur système',
  system_start: 'Démarrage système',
  system_stop: 'Arrêt système'
};

// Status badge colors
const STATUS_COLORS = {
  success: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  warning: 'bg-yellow-100 text-yellow-800'
};

// Category badge colors
const CATEGORY_COLORS = {
  auth: 'bg-blue-100 text-blue-800',
  project: 'bg-purple-100 text-purple-800',
  client: 'bg-green-100 text-green-800',
  architect: 'bg-indigo-100 text-indigo-800',
  cashflow: 'bg-yellow-100 text-yellow-800',
  plan: 'bg-pink-100 text-pink-800',
  settings: 'bg-gray-100 text-gray-800',
  data: 'bg-orange-100 text-orange-800',
  system: 'bg-red-100 text-red-800'
};

export default function ActivityLogs() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [total, setTotal] = useState(0);

  // Filters
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [searchUser, setSearchUser] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);

  // Detail modal
  const [selectedLog, setSelectedLog] = useState(null);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('authToken');
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  };

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage,
        limit: itemsPerPage
      });
      if (category) params.append('category', category);
      if (status) params.append('status', status);
      if (dateFrom) params.append('startDate', dateFrom);
      if (dateTo) params.append('endDate', dateTo);
      if (searchUser) params.append('search', searchUser);

      const res = await fetch(`${API_BASE}/api/activity-logs?${params}`, {
        headers: getAuthHeaders()
      });

      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
        setTotal(data.pagination?.total || 0);
      } else {
        throw new Error('Erreur lors du chargement');
      }
    } catch (err) {
      toast.error('Échec du chargement des activités');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, category, status, dateFrom, dateTo, searchUser]);

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/activity-logs/stats`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  }, []);

  useEffect(() => {
    loadLogs();
    loadStats();
  }, [loadLogs, loadStats]);

  // Reset filters
  const handleResetFilters = () => {
    setCategory('');
    setStatus('');
    setDateFrom('');
    setDateTo('');
    setSearchUser('');
    setCurrentPage(1);
  };

  // Export to Excel
  const handleExport = async () => {
    try {
      const params = new URLSearchParams();
      if (category) params.append('category', category);
      if (status) params.append('status', status);
      if (dateFrom) params.append('dateFrom', dateFrom);
      if (dateTo) params.append('dateTo', dateTo);

      const res = await fetch(`${API_BASE}/api/activity-logs/export?${params}`, {
        headers: getAuthHeaders()
      });

      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `activites-${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
        toast.success('Export réussi');
      } else {
        throw new Error('Export failed');
      }
    } catch (err) {
      toast.error('Échec de l\'export');
      console.error(err);
    }
  };

  // Pagination
  const totalPages = Math.ceil(total / itemsPerPage);

  // Format timestamp
  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '-';
    const date = new Date(timestamp);
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Navigation */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex gap-3">
            <button
              onClick={() => navigate('/')}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-lg rounded-xl shadow-lg font-semibold transition-all duration-300 text-white border border-white/20 transform hover:scale-105"
            >
              🏠 Accueil
            </button>
            <button
              onClick={() => navigate('/director-dashboard')}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-lg rounded-xl shadow-lg font-semibold transition-all duration-300 text-white border border-white/20 transform hover:scale-105"
            >
              📊 Tableau de Bord
            </button>
          </div>
          <h1 className="text-3xl font-extrabold text-white drop-shadow-lg">
            📜 Journal d'Activité
          </h1>
          <div className="w-48"></div> {/* Spacer for centering */}
        </div>

        <p className="text-white/70 mb-6 text-center">Suivi des actions et événements du système</p>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white/10 backdrop-blur-lg rounded-xl shadow-lg p-4 border border-white/20">
            <div className="text-3xl font-bold text-blue-400">{stats.totalToday || 0}</div>
            <div className="text-white/70 text-sm">Activités aujourd'hui</div>
          </div>
          <div className="bg-white/10 backdrop-blur-lg rounded-xl shadow-lg p-4 border border-white/20">
            <div className="text-3xl font-bold text-green-400">{stats.totalWeek || 0}</div>
            <div className="text-white/70 text-sm">Cette semaine</div>
          </div>
          <div className="bg-white/10 backdrop-blur-lg rounded-xl shadow-lg p-4 border border-white/20">
            <div className="text-3xl font-bold text-red-400">{stats.failedActions || 0}</div>
            <div className="text-white/70 text-sm">Actions échouées</div>
          </div>
          <div className="bg-white/10 backdrop-blur-lg rounded-xl shadow-lg p-4 border border-white/20">
            <div className="text-3xl font-bold text-purple-400">{total}</div>
            <div className="text-white/70 text-sm">Total des activités</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white/10 backdrop-blur-lg rounded-xl shadow-lg p-4 mb-6 border border-white/20">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-white/80 mb-1">Catégorie</label>
            <select
              value={category}
              onChange={(e) => { setCategory(e.target.value); setCurrentPage(1); }}
              className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white"
            >
              <option value="" className="bg-slate-800">Toutes</option>
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key} className="bg-slate-800">{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-white/80 mb-1">Statut</label>
            <select
              value={status}
              onChange={(e) => { setStatus(e.target.value); setCurrentPage(1); }}
              className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white"
            >
              <option value="" className="bg-slate-800">Tous</option>
              <option value="success" className="bg-slate-800">Réussi</option>
              <option value="failed" className="bg-slate-800">Échoué</option>
              <option value="warning" className="bg-slate-800">Avertissement</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-white/80 mb-1">Date début</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setCurrentPage(1); }}
              className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-white/80 mb-1">Date fin</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setCurrentPage(1); }}
              className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-white/80 mb-1">Recherche</label>
            <input
              type="text"
              value={searchUser}
              onChange={(e) => { setSearchUser(e.target.value); setCurrentPage(1); }}
              placeholder="Rechercher..."
              className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-white/50"
            />
          </div>
        </div>
        <div className="flex justify-between mt-4">
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 text-white/70 hover:text-white"
          >
            Réinitialiser les filtres
          </button>
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white rounded-lg shadow-lg font-semibold transition-all duration-300"
          >
            📊 Exporter Excel
          </button>
        </div>
      </div>

      {/* Activity Table */}
      <div className="bg-white/10 backdrop-blur-lg rounded-xl shadow-lg overflow-hidden border border-white/20">
        {loading ? (
          <div className="p-8 text-center text-white/70">Chargement...</div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-white/70">Aucune activité trouvée</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/10">
              <thead className="bg-white/5">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/70 uppercase">Date/Heure</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/70 uppercase">Utilisateur</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/70 uppercase">Catégorie</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/70 uppercase">Action</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/70 uppercase">Cible</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/70 uppercase">Statut</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white/70 uppercase">IP</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-white/70 uppercase">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {logs.map((log) => (
                  <tr key={log._id} className={`hover:bg-white/5 ${log.isImportant ? 'bg-yellow-500/10' : ''}`}>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-white/80">
                      {formatTimestamp(log.timestamp)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm">
                      <div className="font-medium text-white">{log.user?.fullName || log.user?.username || '-'}</div>
                      <div className="text-xs text-white/60">{log.user?.role || ''}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${CATEGORY_COLORS[log.action?.category] || 'bg-gray-100'}`}>
                        {CATEGORY_LABELS[log.action?.category] || log.action?.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-white">
                      {ACTION_LABELS[log.action?.type] || log.action?.type}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-white/80">
                      {log.target?.name || log.target?.type || '-'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${STATUS_COLORS[log.status] || 'bg-gray-100'}`}>
                        {log.status === 'success' ? 'Réussi' : log.status === 'failed' ? 'Échoué' : log.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-white/60 font-mono">
                      {log.request?.ip || '-'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="text-blue-400 hover:text-blue-300"
                        title="Voir les détails"
                      >
                        🔍
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-white/10 flex items-center justify-between">
            <div className="text-sm text-white/70">
              Affichage de {((currentPage - 1) * itemsPerPage) + 1} à {Math.min(currentPage * itemsPerPage, total)} sur {total}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-white/20 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/10"
              >
                ← Précédent
              </button>
              <span className="px-3 py-1 text-white/70">
                Page {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border border-white/20 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/10"
              >
                Suivant →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-auto m-4 border border-white/20">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-xl font-bold text-white">Détails de l'Activité</h2>
                <button
                  onClick={() => setSelectedLog(null)}
                  className="text-white/60 hover:text-white text-2xl"
                >
                  ×
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-white/60">Date/Heure</label>
                    <p className="text-white">{formatTimestamp(selectedLog.timestamp)}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-white/60">Statut</label>
                    <p>
                      <span className={`px-2 py-1 text-xs rounded-full ${STATUS_COLORS[selectedLog.status]}`}>
                        {selectedLog.status === 'success' ? 'Réussi' : selectedLog.status === 'failed' ? 'Échoué' : selectedLog.status}
                      </span>
                    </p>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-white/60">Utilisateur</label>
                  <p className="text-white">
                    {selectedLog.user?.fullName || selectedLog.user?.username || '-'} ({selectedLog.user?.role})
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-white/60">Action</label>
                  <p className="text-white">
                    <span className={`px-2 py-1 text-xs rounded-full mr-2 ${CATEGORY_COLORS[selectedLog.action?.category]}`}>
                      {CATEGORY_LABELS[selectedLog.action?.category]}
                    </span>
                    {ACTION_LABELS[selectedLog.action?.type] || selectedLog.action?.type}
                  </p>
                  {selectedLog.action?.description && (
                    <p className="text-white/70 mt-1">{selectedLog.action.description}</p>
                  )}
                </div>

                {selectedLog.target?.name && (
                  <div>
                    <label className="text-sm font-medium text-white/60">Cible</label>
                    <p className="text-white">
                      {selectedLog.target.type}: {selectedLog.target.name}
                    </p>
                  </div>
                )}

                {selectedLog.details && Object.keys(selectedLog.details).length > 0 && (
                  <div>
                    <label className="text-sm font-medium text-white/60">Détails</label>
                    <pre className="bg-slate-900 p-3 rounded-lg text-sm overflow-x-auto text-white/80">
                      {JSON.stringify(selectedLog.details, null, 2)}
                    </pre>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-white/60">Adresse IP</label>
                    <p className="text-white font-mono">{selectedLog.request?.ip || '-'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-white/60">Méthode</label>
                    <p className="text-white">{selectedLog.request?.method} {selectedLog.request?.path}</p>
                  </div>
                </div>

                {selectedLog.request?.userAgent && (
                  <div>
                    <label className="text-sm font-medium text-white/60">User Agent</label>
                    <p className="text-white/70 text-sm break-all">{selectedLog.request.userAgent}</p>
                  </div>
                )}
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setSelectedLog(null)}
                  className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg border border-white/20"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
