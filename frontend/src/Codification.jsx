// src/Codification.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { useNavigate, useLocation } from 'react-router-dom';
import { formatDate } from './utils/dateUtils';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function Codification() {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState([]);
  const [allPlans, setAllPlans] = useState([]);

  // Search state
  const [searchTerm, setSearchTerm] = useState('');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  // Selected plan for editing
  const [selectedPlan, setSelectedPlan] = useState(null);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('authToken');
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  };

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const plansRes = await fetch(`${API_BASE}/api/plans`, { headers: getAuthHeaders() });

      if (plansRes.ok) {
        const data = await plansRes.json();
        // Only show plans that are linked to projects
        const linkedPlans = (data.plans || []).filter(p => p.projectId);
        setAllPlans(linkedPlans);
        setPlans(linkedPlans);
      }
    } catch (err) {
      toast.error('Échec du chargement des données');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load data on mount
  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Handle URL search param (from Projects page click)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const searchParam = params.get('search');
    if (searchParam) {
      setSearchTerm(searchParam);
    }
  }, [location.search]);

  // Real-time filtering when searchTerm changes
  useEffect(() => {
    if (!searchTerm.trim()) {
      setPlans(allPlans);
      setCurrentPage(1);
      return;
    }

    const term = searchTerm.toLowerCase();
    const filtered = allPlans.filter(p =>
      p.clientName?.toLowerCase().includes(term) ||
      p.projectCode?.toLowerCase().includes(term) ||
      p.generatedCode?.toLowerCase().includes(term) ||
      p.architectName?.toLowerCase().includes(term) ||
      p.planType?.toLowerCase().includes(term) ||
      p.phase?.toLowerCase().includes(term) ||
      p.projectName?.toLowerCase().includes(term)
    );
    setPlans(filtered);
    setCurrentPage(1);
  }, [searchTerm, allPlans]);

  // Clear search and reset URL
  const handleReset = () => {
    setSearchTerm('');
    setPlans(allPlans);
    setCurrentPage(1);
    // Clear URL search param
    if (location.search) {
      navigate('/codification', { replace: true });
    }
  };

  const handleUpdateStatus = async (planId, updates) => {
    try {
      const res = await fetch(`${API_BASE}/api/plans/${planId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });

      if (res.ok) {
        toast.success('Statut mis à jour avec succès !');
        loadInitialData();
        setSelectedPlan(null);
      } else {
        const data = await res.json();
        toast.error(data.error || 'Échec de la mise à jour du statut');
      }
    } catch (err) {
      toast.error('Erreur réseau');
      console.error(err);
    }
  };

  const handleDeletePlan = async planId => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce plan ?')) return;

    try {
      const res = await fetch(`${API_BASE}/api/plans/${planId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        toast.success('Plan supprimé avec succès !');
        loadInitialData();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Échec de la suppression du plan');
      }
    } catch (err) {
      toast.error('Erreur réseau');
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header with Back Button */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold text-white">📋 Système de Codification des Plans</h1>
          <button
            onClick={() => navigate('/')}
            className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-lg font-semibold transition-all duration-300"
          >
            ← Retour à l'accueil
          </button>
        </div>

        {/* Info Card */}
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl shadow-2xl p-6 mb-8 border border-white/10">
          <div className="flex items-center gap-4">
            <div className="text-4xl">📊</div>
            <div>
              <h2 className="text-xl font-semibold text-white">Tableau de Suivi des Plans</h2>
              <p className="text-white/60 text-sm">Les codes de plan sont générés automatiquement lors de la création d'un projet. Cette page permet de suivre leur statut.</p>
            </div>
            <div className="ml-auto">
              <button
                onClick={() => navigate('/projects')}
                className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-6 py-2 rounded-lg font-semibold shadow-lg transition-all duration-300"
              >
                ➕ Créer un Projet
              </button>
            </div>
          </div>
        </div>

        {/* Search and Records */}
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl shadow-2xl p-8 border border-white/10">
          <h2 className="text-2xl font-semibold text-white mb-6">Registres</h2>

          {/* Search Bar */}
          <div className="mb-6 flex gap-4">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50">🔍</span>
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Rechercher par client, projet, code, architecte..."
                className="w-full pl-10 pr-4 py-2 rounded-lg bg-white/5 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            {searchTerm && (
              <button
                onClick={handleReset}
                className="bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white px-6 py-2 rounded-lg font-semibold shadow-lg transition-all duration-300"
              >
                ✕ Effacer
              </button>
            )}
          </div>

          {/* Records Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-white text-sm">
              <thead className="bg-white/5 border-b border-white/20">
                <tr>
                  <th className="px-3 py-3 text-left">Date</th>
                  <th className="px-3 py-3 text-left">Client</th>
                  <th className="px-3 py-3 text-left">Projet</th>
                  <th className="px-3 py-3 text-left">Code Généré</th>
                  <th className="px-3 py-3 text-left">Type</th>
                  <th className="px-3 py-3 text-left">Phase</th>
                  <th className="px-3 py-3 text-left">Architecte</th>
                  <th className="px-3 py-3 text-center">Paiement</th>
                  <th className="px-3 py-3 text-center">Validation</th>
                  <th className="px-3 py-3 text-center">Livraison</th>
                  <th className="px-3 py-3 text-center">Réserves</th>
                  <th className="px-3 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {plans.length === 0 ? (
                  <tr>
                    <td colSpan="12" className="px-4 py-8 text-center text-white/60">
                      Aucun plan trouvé
                    </td>
                  </tr>
                ) : (
                  plans
                    .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                    .map(plan => (
                      <tr
                        key={plan._id}
                        className="border-b border-white/10 hover:bg-white/5 transition-colors"
                      >
                        <td className="px-3 py-3">{formatDate(new Date(plan.timestamp))}</td>
                        <td className="px-3 py-3">{plan.clientName}</td>
                        <td className="px-3 py-3">
                          {plan.projectId && plan.projectName ? (
                            <button
                              onClick={() => navigate(`/projects?highlight=${plan.projectId}`)}
                              className="text-purple-300 hover:text-purple-100 hover:underline transition-colors"
                              title={`Voir le projet: ${plan.projectName}`}
                            >
                              {plan.projectName}
                            </button>
                          ) : (
                            <span className="text-white/50 italic">{plan.projectCode}</span>
                          )}
                        </td>
                        <td className="px-3 py-3 font-mono text-xs">{plan.generatedCode}</td>
                        <td className="px-3 py-3">{plan.planType}</td>
                        <td className="px-3 py-3 text-xs">{plan.phase}</td>
                        <td className="px-3 py-3">{plan.architectName}</td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`px-2 py-1 rounded text-xs ${plan.paymentStatus === 'Paid'
                              ? 'bg-green-500/20 text-green-300'
                              : 'bg-red-500/20 text-red-300'
                              }`}
                          >
                            {plan.paymentStatus === 'Paid' ? '✓' : '✗'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`px-2 py-1 rounded text-xs ${plan.validationStatus === 'Validated'
                              ? 'bg-green-500/20 text-green-300'
                              : 'bg-yellow-500/20 text-yellow-300'
                              }`}
                          >
                            {plan.validationStatus === 'Validated' ? '✓' : '✗'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`px-2 py-1 rounded text-xs ${plan.deliveryStatus === 'Delivered'
                              ? 'bg-green-500/20 text-green-300'
                              : 'bg-gray-500/20 text-gray-300'
                              }`}
                          >
                            {plan.deliveryStatus === 'Delivered' ? '✓' : '✗'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`px-2 py-1 rounded text-xs ${plan.reserveStatus === 'With Reserves'
                              ? 'bg-orange-500/20 text-orange-300'
                              : 'bg-green-500/20 text-green-300'
                              }`}
                          >
                            {plan.reserveStatus === 'With Reserves' ? '!' : '✓'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <div className="flex gap-2 justify-center">
                            <button
                              onClick={() => setSelectedPlan(plan)}
                              className="bg-blue-500/20 hover:bg-blue-500/40 text-blue-300 px-2 py-1 rounded text-xs transition-colors"
                              title="Modifier le statut"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => handleDeletePlan(plan._id)}
                              className="bg-red-500/20 hover:bg-red-500/40 text-red-300 px-2 py-1 rounded text-xs transition-colors"
                              title="Supprimer"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {plans.length > 0 && (
            <div className="mt-6 flex items-center justify-between">
              <div className="text-white/60 text-sm">
                Page {currentPage} sur {Math.ceil(plans.length / itemsPerPage)} • Total:{' '}
                {plans.length} plans
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Préc.
                </button>
                <button
                  onClick={() =>
                    setCurrentPage(prev =>
                      Math.min(Math.ceil(plans.length / itemsPerPage), prev + 1)
                    )
                  }
                  disabled={currentPage === Math.ceil(plans.length / itemsPerPage)}
                  className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Suiv.
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Status Modal */}
      {selectedPlan && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setSelectedPlan(null)}
        >
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 border border-white/10" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-bold text-white mb-4">Modifier le statut du plan</h3>
            <p className="text-white/60 mb-4 text-sm font-mono">{selectedPlan.generatedCode}</p>

            <div className="space-y-4">
              <div>
                <label className="block text-white/80 mb-2">Statut de paiement</label>
                <select
                  defaultValue={selectedPlan.paymentStatus}
                  onChange={e => {
                    handleUpdateStatus(selectedPlan._id, { paymentStatus: e.target.value });
                  }}
                  className="w-full px-4 py-2 rounded-lg bg-white/5 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="Paid" className="bg-slate-800">
                    Payé
                  </option>
                  <option value="Not Paid" className="bg-slate-800">
                    Non Payé
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-white/80 mb-2">Statut de validation</label>
                <select
                  defaultValue={selectedPlan.validationStatus}
                  onChange={e => {
                    handleUpdateStatus(selectedPlan._id, { validationStatus: e.target.value });
                  }}
                  className="w-full px-4 py-2 rounded-lg bg-white/5 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="Validated" className="bg-slate-800">
                    Validé
                  </option>
                  <option value="Not Validated" className="bg-slate-800">
                    Non Validé
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-white/80 mb-2">Statut de livraison</label>
                <select
                  defaultValue={selectedPlan.deliveryStatus}
                  onChange={e => {
                    handleUpdateStatus(selectedPlan._id, { deliveryStatus: e.target.value });
                  }}
                  className="w-full px-4 py-2 rounded-lg bg-white/5 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="Delivered" className="bg-slate-800">
                    Livré
                  </option>
                  <option value="Not Delivered" className="bg-slate-800">
                    Non Livré
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-white/80 mb-2">Statut des réserves</label>
                <select
                  defaultValue={selectedPlan.reserveStatus}
                  onChange={e => {
                    handleUpdateStatus(selectedPlan._id, { reserveStatus: e.target.value });
                  }}
                  className="w-full px-4 py-2 rounded-lg bg-white/5 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="No Reserves" className="bg-slate-800">
                    Sans Réserves
                  </option>
                  <option value="With Reserves" className="bg-slate-800">
                    Avec Réserves
                  </option>
                </select>
              </div>
            </div>

            <div className="mt-6 flex gap-4">
              <button
                onClick={() => setSelectedPlan(null)}
                className="flex-1 bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-lg font-semibold transition-all duration-300"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
