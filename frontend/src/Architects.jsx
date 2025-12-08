// src/Architects.jsx
import React, { useState, useEffect } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useNavigate } from 'react-router-dom';
import AddArchitectModal from './components/AddArchitectModal';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const getAuthHeaders = () => {
  const token = localStorage.getItem('authToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default function Architects() {
  const navigate = useNavigate();

  const [architects, setArchitects] = useState([]);
  const [architectStats, setArchitectStats] = useState({});
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [isCreatingArchitect, setIsCreatingArchitect] = useState(false);
  const [isUpdatingArchitect, setIsUpdatingArchitect] = useState(false);
  const [isDeletingArchitect, setIsDeletingArchitect] = useState(false);
  const [editArchitect, setEditArchitect] = useState({
    _id: '',
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
  });
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});

  const fetchArchitects = React.useCallback(async () => {
    setLoading(true);
    try {
      const architectsRes = await fetch(`${API_BASE}/architects`, {
        headers: getAuthHeaders(),
      });

      if (architectsRes.status === 401) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        localStorage.removeItem('authToken');
        navigate('/login');
        return;
      }

      if (!architectsRes.ok) {
        const err = await architectsRes.json();
        throw new Error(err.error || 'Échec du chargement des architectes');
      }

      const architectsData = await architectsRes.json();
      const architectList = Array.isArray(architectsData)
        ? architectsData
        : architectsData.architects || [];
      setArchitects(architectList);

      const statsRes = await fetch(`${API_BASE}/api/stats/director/architects`, {
        headers: getAuthHeaders(),
      });

      if (!statsRes.ok) {
        throw new Error('Échec du chargement des statistiques des architectes');
      }

      const statsData = await statsRes.json();
      const statsLookup = {};
      statsData.forEach(stat => {
        statsLookup[stat._id] = {
          totalProjects: stat.totalProjects || 0,
          ongoingProjects: stat.ongoingProjects || 0,
          completedProjects: stat.completedProjects || 0,
          totalIncome: stat.totalIncome || 0,
          totalRemaining: stat.totalRemaining || 0,
        };
      });
      setArchitectStats(statsLookup);
    } catch (err) {
      console.error('Fetch architects error:', err);
      toast.error(err.message || 'Échec du chargement des architectes');
      setArchitects([]);
      setArchitectStats({});
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      fetch(`${API_BASE}/auth/verify`, {
        headers: getAuthHeaders(),
      })
        .then(res => {
          if (res.ok) {
            setIsAuthenticated(true);
            setShowPasswordModal(false);
          } else {
            localStorage.removeItem('authToken');
            setShowPasswordModal(true);
          }
        })
        .catch(() => {
          localStorage.removeItem('authToken');
          setShowPasswordModal(true);
        });
    } else {
      setShowPasswordModal(true);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchArchitects();
    }
  }, [isAuthenticated, fetchArchitects]);

  const handleLogin = async e => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('authToken', data.token);
        setIsAuthenticated(true);
        setShowPasswordModal(false);
        toast.success('Bienvenue !');
      } else {
        toast.error(data.error || 'Échec de la connexion');
        setPassword('');
      }
    } catch (err) {
      toast.error('Erreur réseau');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    setIsAuthenticated(false);
    setShowPasswordModal(true);
    toast.info('Déconnecté avec succès');
  };

  const handleCreateArchitect = async architectData => {
    setIsCreatingArchitect(true);
    try {
      const res = await fetch(`${API_BASE}/architects/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          
          ...getAuthHeaders(),
        },
        body: JSON.stringify(architectData),
      });
      if (res.ok) {
        setShowAddModal(false);
        toast.success('Architecte créé avec succès !');
        fetchArchitects();
      } else {
        const error = await res.json();
        toast.error(error.error || "Échec de la création de l'architecte");
      }
    } catch (err) {
      console.error('Architect creation error:', err);
      toast.error('Erreur réseau. Veuillez réessayer.');
    } finally {
      setIsCreatingArchitect(false);
    }
  };

  const openEdit = architect => {
    setEditArchitect({
      _id: architect._id || '',
      firstName: architect.firstName || architect.name || '', // fallback for migration
      lastName: architect.lastName || architect.surname || '',
      phone: architect.phone || '',
      email: architect.email || '',
      startDate: architect.startDate || null,
      monthlySalary: architect.monthlySalary || null,
      salaryPaymentDay: architect.salaryPaymentDay || null,
    });
    setShowEditModal(true);
  };

  const handleUpdateArchitect = async () => {
    setIsUpdatingArchitect(true);
    setErrors({});
    try {
      const firstName = editArchitect.firstName || '';
      const lastName = editArchitect.lastName || '';

      if (!firstName.trim()) {
        setErrors(e => ({ ...e, firstName: 'Le prénom est requis' }));
        setIsUpdatingArchitect(false);
        return;
      }
      if (!lastName.trim()) {
        setErrors(e => ({ ...e, lastName: 'Le nom est requis' }));
        setIsUpdatingArchitect(false);
        return;
      }

      const updatedData = {
        ...editArchitect,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      };

      const res = await fetch(`${API_BASE}/architects/${editArchitect._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          
          ...getAuthHeaders(),
        },
        body: JSON.stringify(updatedData),
      });

      if (res.ok) {
        await fetchArchitects();
        setShowEditModal(false);
        toast.success('Architecte mis à jour avec succès !');
      } else {
        const data = await res.json();
        toast.error(data.error || "Échec de la mise à jour de l'architecte");
      }
    } finally {
      setIsUpdatingArchitect(false);
    }
  };

  const handleDeleteArchitect = async () => {
    if (deleteConfirmation.toLowerCase() !== 'supprimer') {
      toast.error("Veuillez taper 'SUPPRIMER' pour confirmer");
      return;
    }
    setIsDeletingArchitect(true);
    try {
      const res = await fetch(`${API_BASE}/architects/${editArchitect._id}`, {
        method: 'DELETE',
        headers: {
          
          ...getAuthHeaders(),
        },
      });
      if (res.ok) {
        await fetchArchitects();
        setShowEditModal(false);
        toast.success('Architecte supprimé avec succès !');
      } else {
        const data = await res.json();
        toast.error(data.error || "Échec de la suppression de l'architecte");
      }
    } finally {
      setIsDeletingArchitect(false);
      setDeleteConfirmation('');
    }
  };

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
        <ToastContainer position="top-right" autoClose={3000} />

        {/* Login Modal */}
        {showPasswordModal && (
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
            onClick={(e) => e.target === e.currentTarget && setShowPasswordModal(false)}
          >
            <form
              onSubmit={handleLogin}
              className="bg-white/10 backdrop-blur-2xl p-8 rounded-2xl w-full max-w-md shadow-2xl border border-white/20"
              onClick={e => e.stopPropagation()}
            >
              <div className="text-center mb-6">
                <div className="text-4xl mb-3">🔐</div>
                <h2 className="text-2xl font-bold text-white">Director Login</h2>
                <p className="text-white/60 text-sm mt-2">Entrez vos identifiants pour continuer</p>
              </div>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="border border-white/20 rounded-xl px-4 py-3 w-full mb-6 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                placeholder="Mot de passe"
                autoFocus
                required
              />
              <button
                type="submit"
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white px-6 py-3 rounded-xl w-full disabled:opacity-70 transition-all duration-300 font-semibold shadow-lg transform hover:scale-105"
              >
                ✨ Connexion
              </button>
            </form>
          </div>
        )}

        <div className="max-w-[98%] mx-auto">
          <div className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
            <button
              onClick={() => navigate(-1)}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-lg rounded-xl shadow-lg font-semibold transition-all duration-300 text-white border border-white/20 transform hover:scale-105"
            >
              ← Retour
            </button>
            <h1 className="text-4xl font-extrabold text-white drop-shadow-lg">✨ Architectes</h1>
            <button
              onClick={handleLogout}
              className="px-6 py-3 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white rounded-xl shadow-lg font-semibold transition-all duration-300 transform hover:scale-105"
            >
              🚪 Déconnexion
            </button>
          </div>

          <div className="text-center mb-8">
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg transition-all duration-300 transform hover:scale-105"
            >
              ✨ + Ajouter un architecte
            </button>
          </div>

          {loading ? (
            <div className="text-center py-16">
              <div className="inline-flex items-center gap-3 px-8 py-4 bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20">
                <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span className="text-xl text-white font-semibold">
                  Chargement des architectes...
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-white/10 backdrop-blur-2xl rounded-2xl shadow-2xl overflow-hidden border border-white/20">
              <div className="overflow-x-auto">
                <table className="min-w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white/5 backdrop-blur-sm text-white text-sm">
                      <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-xs">
                        Nom
                      </th>
                      <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-xs">
                        Contact
                      </th>
                      <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-xs text-center">
                        Total Projets
                      </th>
                      <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-xs text-center">
                        En cours
                      </th>
                      <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-xs text-center">
                        Terminés
                      </th>
                      <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-xs text-right">
                        Revenu Total
                      </th>
                      <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-xs text-right">
                        Restant
                      </th>
                      <th className="p-4 border-b border-white/10 font-bold uppercase tracking-wider text-xs text-center">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {architects.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="p-8 text-center text-white/60">
                          Aucun architecte trouvé. Ajoutez votre premier architecte pour commencer.
                        </td>
                      </tr>
                    ) : (
                      architects.map(architect => {
                        const stats = architectStats[architect._id] || {
                          totalProjects: 0,
                          ongoingProjects: 0,
                          completedProjects: 0,
                          totalIncome: 0,
                          totalRemaining: 0,
                        };
                        return (
                          <tr
                            key={architect._id}
                            className="even:bg-white/5 hover:bg-white/10 transition-colors border-b border-white/5"
                          >
                            <td className="p-4 font-semibold text-white">
                              {(architect.firstName || architect.name)?.toUpperCase()}{' '}
                              {(architect.lastName || architect.surname)?.toUpperCase()}
                            </td>
                            <td className="p-4 text-white/80">
                              <div className="text-sm">
                                {architect.phone && <div>📞 {architect.phone}</div>}
                                {architect.email && <div>📧 {architect.email}</div>}
                                {!architect.phone && !architect.email && (
                                  <span className="text-white/40">No contact info</span>
                                )}
                              </div>
                            </td>
                            <td className="p-4 text-center">
                              <span className="bg-blue-500/20 text-blue-300 px-3 py-1 rounded-full text-sm font-medium border border-blue-500/30">
                                {stats.totalProjects}
                              </span>
                            </td>
                            <td className="p-4 text-center">
                              <span className="bg-yellow-500/20 text-yellow-300 px-3 py-1 rounded-full text-sm font-medium border border-yellow-500/30">
                                {stats.ongoingProjects}
                              </span>
                            </td>
                            <td className="p-4 text-center">
                              <span className="bg-green-500/20 text-green-300 px-3 py-1 rounded-full text-sm font-medium border border-green-500/30">
                                {stats.completedProjects}
                              </span>
                            </td>
                            <td className="p-4 text-right font-semibold text-white">
                              {stats.totalIncome.toLocaleString()} DA
                            </td>
                            <td className="p-4 text-right font-semibold text-orange-300">
                              {stats.totalRemaining.toLocaleString()} DA
                            </td>
                            <td className="p-4 text-center">
                              <button
                                onClick={() => openEdit(architect)}
                                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-lg text-sm font-semibold shadow transition-all transform hover:scale-105"
                              >
                                ✏️ Modifier
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reuse AddArchitectModal — it will inherit global styles if updated similarly */}
      <AddArchitectModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onCreate={handleCreateArchitect}
        isCreating={isCreatingArchitect}
      />

      {/* Edit Modal - Glass Style */}
      {showEditModal && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}
        >
          <div className="bg-white/10 backdrop-blur-2xl p-6 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto border border-white/20 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-bold mb-5 text-white">✏️ Modifier l'architecte</h3>

            <div className="space-y-4">
              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Prénom *</label>
                <input
                  type="text"
                  className={`w-full border rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 ${errors.firstName ? 'border-rose-500/50' : 'border-white/20'
                    }`}
                  value={editArchitect.firstName}
                  onChange={e => {
                    setEditArchitect({ ...editArchitect, firstName: e.target.value.toUpperCase() });
                    setErrors({ ...errors, firstName: '' });
                  }}
                  required
                />
                {errors.firstName && (
                  <p className="text-rose-400 text-sm mt-1">{errors.firstName}</p>
                )}
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Nom *</label>
                <input
                  type="text"
                  className={`w-full border rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 ${errors.lastName ? 'border-rose-500/50' : 'border-white/20'
                    }`}
                  value={editArchitect.lastName}
                  onChange={e => {
                    setEditArchitect({ ...editArchitect, lastName: e.target.value.toUpperCase() });
                    setErrors({ ...errors, lastName: '' });
                  }}
                  required
                />
                {errors.lastName && <p className="text-rose-400 text-sm mt-1">{errors.lastName}</p>}
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Téléphone</label>
                <input
                  type="tel"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editArchitect.phone || ''}
                  onChange={e => setEditArchitect({ ...editArchitect, phone: e.target.value })}
                />
              </div>

              <div>
                <label className="block mb-2 text-white/80 text-sm font-medium">Email</label>
                <input
                  type="email"
                  className={`w-full border rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 ${errors.email ? 'border-rose-500/50' : 'border-white/20'
                    }`}
                  value={editArchitect.email || ''}
                  onChange={e => {
                    setEditArchitect({ ...editArchitect, email: e.target.value });
                    setErrors({ ...errors, email: '' });
                  }}
                />
                {errors.email && <p className="text-rose-400 text-sm mt-1">{errors.email}</p>}
              </div>
            </div>

            <div className="border-t border-white/10 pt-5 mt-5">
              <h4 className="text-lg font-semibold text-cyan-300 mb-4">💼 Emploi & Paie</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block mb-2 text-white/80 text-sm font-medium">
                    Date de début
                  </label>
                  <input
                    type="date"
                    className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    value={
                      editArchitect.startDate
                        ? new Date(editArchitect.startDate).toISOString().split('T')[0]
                        : ''
                    }
                    onChange={e =>
                      setEditArchitect({
                        ...editArchitect,
                        startDate: e.target.value ? new Date(e.target.value) : null,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block mb-2 text-white/80 text-sm font-medium">
                    Salaire mensuel (DA)
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    value={editArchitect.monthlySalary || ''}
                    onChange={e =>
                      setEditArchitect({
                        ...editArchitect,
                        monthlySalary: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                </div>
              </div>
              <div className="mb-4">
                <label className="block mb-2 text-white/80 text-sm font-medium">
                  Jour de paiement du salaire (1–31)
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  value={editArchitect.salaryPaymentDay || ''}
                  onChange={e =>
                    setEditArchitect({
                      ...editArchitect,
                      salaryPaymentDay: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                />
              </div>
            </div>

            <div className="border-t border-white/10 pt-5 mt-5">
              <h4 className="text-lg font-semibold text-rose-400 mb-3">⚠️ Zone dangereuse</h4>
              <p className="text-sm text-white/70 mb-3">
                Supprimer cet architecte définitivement. Cette action ne peut pas être annulée.
              </p>
              <input
                type="text"
                placeholder="Tapez 'SUPPRIMER' pour confirmer"
                value={deleteConfirmation}
                onChange={e => setDeleteConfirmation(e.target.value)}
                className="w-full border border-rose-500/30 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-rose-500/50 mb-3"
              />
              <button
                onClick={handleDeleteArchitect}
                disabled={isDeletingArchitect || deleteConfirmation.toLowerCase() !== 'supprimer'}
                className="w-full px-4 py-3 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white rounded-xl font-semibold shadow transition-all transform hover:scale-105 disabled:opacity-70"
              >
                {isDeletingArchitect ? '⏳ Suppression en cours...' : "🗑️ Supprimer l'architecte"}
              </button>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowEditModal(false)}
                className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all backdrop-blur-sm border border-white/20"
              >
                Annuler
              </button>
              <button
                onClick={handleUpdateArchitect}
                disabled={isUpdatingArchitect}
                className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-xl font-semibold shadow transition-all transform hover:scale-105 disabled:opacity-70"
              >
                {isUpdatingArchitect
                  ? '⏳ Mise à jour en cours...'
                  : "💾 Mettre à jour l'architecte"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
