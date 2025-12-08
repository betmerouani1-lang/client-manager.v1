// src/PaymentsPage.jsx
import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { exportPaymentsToPDF } from './utils/pdfExport';
import { formatDate } from './utils/dateUtils';
import { useParams, useNavigate } from 'react-router-dom';


const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Inline auth helper
const getAuthHeaders = () => {
  const token = localStorage.getItem('authToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default function PaymentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [projectDetails, setProjectDetails] = useState({
    name: '',
    client: '',
    totalCost: 0,
    remainingBalance: 0,
  });

  const formatAmount = amount => {
    return `${amount} DA`;
  };



  // Fetch project + payments (reused on add/delete)
  const fetchData = React.useCallback(async () => {
    setLoading(true);
    try {
      const projectRes = await fetch(`${API_BASE}/projects/${id}`, {
        headers: getAuthHeaders(),
      });
      if (!projectRes.ok) {
        if (projectRes.status === 401) {
          toast.error('Session expirée. Veuillez vous reconnecter.');
          localStorage.removeItem('authToken');
          navigate('/login');
          return;
        }
        const err = await projectRes.json().catch(() => ({}));
        throw new Error(err.error || `Échec de la récupération du projet (${projectRes.status})`);
      }
      const project = await projectRes.json();

      const totalPaid = (project.payments || []).reduce((sum, p) => sum + (p.amount || 0), 0);
      const remainingBalance = Math.max(0, (project.totalCost || 0) - totalPaid);

      // Backend returns client as formatted string, or as object with firstName/lastName
      let clientName = 'Client inconnu';
      if (project.client) {
        if (typeof project.client === 'string') {
          clientName = project.client;
        } else if (project.client.firstName || project.client.lastName) {
          clientName = `${project.client.firstName || ''} ${project.client.lastName || ''}`.trim();
        }
      }

      setProjectDetails({
        name: project.name || 'Projet',
        client: clientName,
        totalCost: project.totalCost || 0,
        remainingBalance,
      });

      setPayments(project.payments || []);
    } catch (err) {
      console.error('Failed to load data:', err);
      if (!err.message.includes('Session expirée')) {
        toast.error('Échec du chargement des données.');
      }
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Add Payment
  const [newPayment, setNewPayment] = useState({ amount: '', note: '' });
  const [isAdding, setIsAdding] = useState(false);

  const handleAddPayment = async e => {
    e.preventDefault();
    const amount = parseFloat(newPayment.amount);
    if (!amount || amount <= 0) {
      toast.error('Veuillez entrer un montant valide supérieur à zéro');
      return;
    }

    setIsAdding(true);
    try {
      const res = await fetch(`${API_BASE}/projects/${id}/payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          amount,
          note: newPayment.note.trim() || undefined,
        }),
      });

      if (res.status === 401) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        localStorage.removeItem('authToken');
        navigate('/login');
        return;
      }

      if (!res.ok) {
        let errorMessage = "Échec de l'ajout du paiement";
        try {
          const errData = await res.json();
          errorMessage = errData.error || errorMessage;
        } catch (e) {
          // Ignore JSON parse error
        }
        toast.error(errorMessage);
        return;
      }

      await fetchData();
      setNewPayment({ amount: '', note: '' });
      toast.success('Paiement ajouté avec succès !');
    } catch (err) {
      console.error('Error adding payment:', err);
      toast.error('Erreur réseau. Veuillez réessayer.');
    } finally {
      setIsAdding(false);
    }
  };

  // Delete Payment
  const handleDeletePayment = async index => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce paiement ?')) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/projects/${id}/payments/${index}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (res.status === 401) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        localStorage.removeItem('authToken');
        navigate('/login');
        return;
      }

      if (!res.ok) {
        let errorMessage = 'Échec de la suppression du paiement';
        try {
          const errData = await res.json();
          errorMessage = errData.error || errorMessage;
        } catch (e) {
          // Ignore
        }
        toast.error(errorMessage);
        return;
      }

      await fetchData();
      toast.success('Paiement supprimé');
    } catch (err) {
      console.error('Error deleting payment:', err);
      toast.error('Erreur réseau');
    }
  };

  const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);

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

      <div className="container mx-auto max-w-6xl relative z-10">
        <button
          onClick={() => navigate(-1)}
          className="mb-6 px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-lg rounded-xl shadow-lg font-semibold transition-all duration-300 text-white border border-white/20 transform hover:scale-105"
        >
          ← Retour aux Projets
        </button>

        {/* Project Header Card */}
        <div className="bg-white/10 backdrop-blur-2xl p-8 rounded-2xl shadow-2xl mb-8 border border-white/20">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">{projectDetails.name}</h1>
              <p className="text-white/70 text-lg">
                Client : <span className="font-semibold text-white">{projectDetails.client}</span>
              </p>
            </div>
            <button
              onClick={() => exportPaymentsToPDF(projectDetails, payments)}
              className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105"
            >
              📄 Exporter PDF
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/10">
            <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur-sm p-5 rounded-xl border border-white/10 transform transition-all duration-300 hover:scale-105">
              <div className="text-3xl mb-2">💵</div>
              <p className="text-sm text-white/70 font-semibold uppercase tracking-wider">
                Prix Total
              </p>
              <p className="text-2xl font-bold text-white mt-1">
                {formatAmount(projectDetails.totalCost)}
              </p>
            </div>
            <div className="bg-gradient-to-br from-emerald-500/20 to-teal-500/20 backdrop-blur-sm p-5 rounded-xl border border-white/10 transform transition-all duration-300 hover:scale-105">
              <div className="text-3xl mb-2">✅</div>
              <p className="text-sm text-white/70 font-semibold uppercase tracking-wider">
                Total Payé
              </p>
              <p className="text-2xl font-bold text-white mt-1">{formatAmount(totalPaid)}</p>
            </div>
            <div className="bg-gradient-to-br from-amber-500/20 to-orange-500/20 backdrop-blur-sm p-5 rounded-xl border border-white/10 transform transition-all duration-300 hover:scale-105">
              <div className="text-3xl mb-2">⏳</div>
              <p className="text-sm text-white/70 font-semibold uppercase tracking-wider">
                Restant
              </p>
              <p className="text-2xl font-bold text-white mt-1">
                {formatAmount(projectDetails.remainingBalance)}
              </p>
            </div>
          </div>
        </div>

        {/* Add Payment Form */}
        <div className="bg-white/10 backdrop-blur-2xl p-6 rounded-2xl shadow-2xl mb-8 border border-white/20">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span className="text-2xl">➕</span>
            Ajouter un nouveau paiement
          </h2>
          <form onSubmit={handleAddPayment} className="flex flex-wrap gap-3">
            <input
              name="montant"
              type="number"
              placeholder="Montant"
              value={newPayment.amount}
              onChange={e => setNewPayment({ ...newPayment, amount: e.target.value })}
              className="border border-white/20 rounded-xl px-4 py-3 w-full md:w-40 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
              required
            />
            <input
              name="note"
              type="text"
              placeholder="Note (optionnel)"
              value={newPayment.note}
              onChange={e => setNewPayment({ ...newPayment, note: e.target.value })}
              className="border border-white/20 rounded-xl px-4 py-3 flex-1 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
            />
            <button
              type="submit"
              disabled={isAdding}
              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg transition-all duration-300 disabled:opacity-50 transform hover:scale-105"
            >
              {isAdding ? 'Ajout en cours...' : '✓ Ajouter le paiement'}
            </button>
          </form>
        </div>

        {/* Payments List */}
        {loading ? (
          <div className="text-center py-24">
            <div className="inline-flex items-center gap-3 px-8 py-4 bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20">
              <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span className="text-xl text-white font-semibold">Chargement des paiements...</span>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {payments.length === 0 ? (
              <div className="bg-white/10 backdrop-blur-2xl p-12 rounded-2xl shadow-2xl border border-white/20 text-center">
                <div className="text-6xl mb-4">💳</div>
                <p className="text-white/60 text-xl">Aucun paiement enregistré pour le moment.</p>
              </div>
            ) : (
              payments.map((payment, index) => (
                <div
                  key={payment._id || index}
                  className="bg-white/10 backdrop-blur-2xl p-6 rounded-2xl shadow-2xl border border-white/10 flex justify-between items-start transform transition-all duration-300 hover:bg-white/15 hover:scale-[1.01]"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-2xl">💰</span>
                      <p className="text-2xl font-bold text-white">
                        {formatAmount(payment.amount)}
                      </p>
                    </div>
                    <p className="text-white/70 text-sm mb-1">
                      📅 Date : <span className="font-medium">{formatDate(payment.date)}</span>
                    </p>
                    {payment.note && (
                      <p className="text-white/60 text-sm mt-2">
                        📝 Note : <span className="italic">{payment.note}</span>
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeletePayment(index)}
                    className="px-4 py-2 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105"
                  >
                    🗑️ Supprimer
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
