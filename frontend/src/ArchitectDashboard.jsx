// src/ArchitectDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Helper: decode JWT
const parseJwt = token => {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch (e) {
    return null;
  }
};

// Helper: get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('authToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default function ArchitectDashboard() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [architectInfo, setArchitectInfo] = useState(null);


  // Decode user from token on mount
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      navigate('/login');
      return;
    }

    const decoded = parseJwt(token);
    if (!decoded || decoded.role !== 'architect' || decoded.exp * 1000 <= Date.now()) {
      toast.error('Accès refusé. Redirection vers la connexion.');
      localStorage.removeItem('authToken');
      navigate('/login');
      return;
    }

    setArchitectInfo(decoded);
  }, [navigate]);

  // Fetch projects once architectInfo is available
  useEffect(() => {
    if (!architectInfo) return;

    const fetchProjects = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/projects`, {
          headers: getAuthHeaders(),
        });

        if (!res.ok) {
          if (res.status === 401) {
            toast.error('Session expirée. Veuillez vous reconnecter.');
            localStorage.removeItem('authToken');
            navigate('/login');
            return;
          }
          const errorData = await res.json().catch(() => ({}));
          throw new Error(errorData.error || `Échec du chargement des projets (${res.status})`);
        }

        const data = await res.json();
        const projectsList = Array.isArray(data) ? data : data.data || [];
        setProjects(projectsList);
      } catch (err) {
        console.error('Error fetching projects:', err);
        toast.error(err.message || 'Échec du chargement des projets. Veuillez réessayer.');
        setProjects([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [architectInfo, navigate]);

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    navigate('/login');
    toast.info('Déconnecté avec succès');
  };

  const formatDateTime = dt => {
    if (!dt) return '—';
    const d = new Date(dt);
    if (isNaN(d.getTime())) return '—';
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden py-10 px-4">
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

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-lg rounded-xl shadow-lg font-semibold transition-all duration-300 text-white border border-white/20 transform hover:scale-105"
          >
            🏠 Accueil
          </button>
          <h1 className="text-4xl font-extrabold text-white drop-shadow-lg">
            {architectInfo
              ? `✨ Bonjour, ${architectInfo.firstName}`
              : '✨ Tableau de Bord Architecte'}
          </h1>
          <button
            onClick={handleLogout}
            className="px-6 py-3 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white rounded-xl shadow-lg font-semibold transition-all duration-300 transform hover:scale-105"
          >
            🚪 Déconnexion
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="p-6 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur-xl rounded-xl shadow-2xl text-center border border-white/10 transform transition-all duration-300 hover:scale-105 hover:shadow-blue-500/20">
            <div className="text-4xl mb-3">📁</div>
            <h3 className="text-sm font-bold text-white/70 uppercase tracking-wider mb-2">
              Total Projets
            </h3>
            <p className="text-4xl font-bold text-white">{projects.length}</p>
          </div>
          <div className="p-6 bg-gradient-to-br from-amber-500/20 to-orange-500/20 backdrop-blur-xl rounded-xl shadow-2xl text-center border border-white/10 transform transition-all duration-300 hover:scale-105 hover:shadow-amber-500/20">
            <div className="text-4xl mb-3">🚀</div>
            <h3 className="text-sm font-bold text-white/70 uppercase tracking-wider mb-2">
              En cours
            </h3>
            <p className="text-4xl font-bold text-white">
              {projects.filter(p => !p.completed).length}
            </p>
          </div>
          <div className="p-6 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 backdrop-blur-xl rounded-xl shadow-2xl text-center border border-white/10 transform transition-all duration-300 hover:scale-105 hover:shadow-emerald-500/20">
            <div className="text-4xl mb-3">✅</div>
            <h3 className="text-sm font-bold text-white/70 uppercase tracking-wider mb-2">
              Terminés
            </h3>
            <p className="text-4xl font-bold text-white">
              {projects.filter(p => p.completed).length}
            </p>
          </div>
          <div className="p-6 bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-xl rounded-xl shadow-2xl text-center border border-white/10 transform transition-all duration-300 hover:scale-105 hover:shadow-purple-500/20">
            <div className="text-4xl mb-3">💰</div>
            <h3 className="text-sm font-bold text-white/70 uppercase tracking-wider mb-2">
              Revenu Total
            </h3>
            <p className="text-4xl font-bold text-white">
              {projects.reduce((sum, p) => sum + (p.totalCost || 0), 0).toLocaleString()} DA
            </p>
          </div>
        </div>

        {/* Projects Table */}
        <div className="bg-white/10 backdrop-blur-2xl rounded-2xl shadow-2xl overflow-hidden border border-white/20 transform transition-all duration-300 hover:shadow-purple-500/20">
          <div className="px-6 py-5 bg-white/5 backdrop-blur-sm border-b border-white/10">
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <span className="text-3xl">📊</span>
              Vos Projets
            </h2>
            <p className="text-white/60 text-sm mt-1">Tous les projets qui vous sont assignés</p>
          </div>

          {loading ? (
            <div className="text-center py-24">
              <div className="inline-flex items-center gap-3 px-8 py-4 bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20">
                <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span className="text-xl text-white font-semibold">Chargement des projets...</span>
              </div>
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-24">
              <div className="text-6xl mb-4">📋</div>
              <p className="text-white/60 text-xl font-medium">
                Aucun projet ne vous a encore été assigné.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="bg-white/5 backdrop-blur-sm text-white">
                    <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider">
                      Nom du Projet
                    </th>
                    <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider">
                      Client
                    </th>
                    <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider">
                      Coût Total
                    </th>
                    <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider">
                      Restant
                    </th>
                    <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider">
                      Créé
                    </th>
                    <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-4 text-left font-bold text-xs uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map(project => (
                    <tr
                      key={project._id}
                      className="bg-white/5 hover:bg-white/10 backdrop-blur-sm transition-all duration-200 border-b border-white/5"
                    >
                      <td className="px-6 py-4 font-bold text-white">
                        {project.name?.toUpperCase()}
                      </td>
                      <td className="px-6 py-4 text-white/80">{project.client || '—'}</td>
                      <td className="px-6 py-4 text-white/80 font-semibold">
                        {project.totalCost?.toLocaleString()} DA
                      </td>
                      <td className="px-6 py-4 text-white/80 font-semibold">
                        {project.remainingBalance?.toLocaleString()} DA
                      </td>
                      <td className="px-6 py-4 text-sm text-white/70">
                        {formatDateTime(project.createdAt)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1.5 rounded-full text-xs font-bold shadow-lg backdrop-blur-sm whitespace-nowrap ${project.completed
                            ? 'bg-emerald-500/30 text-emerald-100 border border-emerald-400/50'
                            : 'bg-amber-500/30 text-amber-100 border border-amber-400/50'
                            }`}
                        >
                          {project.completed ? '✓ Terminé' : '⏳ En cours'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => navigate(`/projects/${project._id}/payments`)}
                          className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-lg text-sm font-bold shadow-lg transition-all duration-300 transform hover:scale-105"
                        >
                          💳 Paiements
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
}
