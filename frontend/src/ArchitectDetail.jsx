// src/ArchitectDetail.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { formatDate, getMonthName, getLastCompletedPayrollCycle, getAllUnpaidCycles } from './utils/dateUtils';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const getAuthHeaders = () => {
  const token = localStorage.getItem('authToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default function ArchitectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [architect, setArchitect] = useState(null);
  const [loading, setLoading] = useState(true);


  // Form states
  const [newAdvance, setNewAdvance] = useState({ amount: '', date: '', notes: '' });
  const [newAbsence, setNewAbsence] = useState({ date: '', reason: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // History states
  const [activeTab, setActiveTab] = useState('current');
  const [historyPage, setHistoryPage] = useState(1);
  const [historyFilter, setHistoryFilter] = useState({ year: '', month: '' });
  const ITEMS_PER_PAGE = 6;

  // Helper: Get current payroll cycle for this architect
  const getCurrentPayrollCycle = architect => {
    if (!architect.monthlySalary || !architect.salaryPaymentDay) {
      return null;
    }

    const today = new Date();
    const paymentDay = architect.salaryPaymentDay;

    let cycleStart = new Date(today.getFullYear(), today.getMonth(), paymentDay);
    if (today.getDate() < paymentDay) {
      cycleStart = new Date(today.getFullYear(), today.getMonth() - 1, paymentDay);
    }

    const cycleEnd = new Date(cycleStart);
    cycleEnd.setMonth(cycleEnd.getMonth() + 1);

    return { start: cycleStart, end: cycleEnd };
  };

  const fetchArchitect = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/architects/${id}`, {
        headers: getAuthHeaders(),
      });

      if (res.status === 401) {
        localStorage.removeItem('authToken');
        navigate('/login');
        return;
      }

      if (!res.ok) throw new Error("Échec du chargement de l'architecte");

      const data = await res.json();
      setArchitect(data);
    } catch (err) {
      console.error('Fetch error:', err);
      toast.error(err.message || "Échec du chargement de l'architecte");
      navigate('/architects');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    if (id) fetchArchitect();
  }, [id, fetchArchitect]);

  // Record Advance
  const handleRecordAdvance = async e => {
    e.preventDefault();

    // ✅ Validate amount
    const amountNum = Number(newAdvance.amount);
    if (!amountNum || amountNum <= 0 || isNaN(amountNum)) {
      toast.error('Veuillez entrer un montant valide supérieur à 0');
      return;
    }

    if (!newAdvance.date) {
      toast.error('La date est requise');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/architects/${id}/payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          amount: amountNum,
          date: newAdvance.date,
          type: 'advance',
          notes: newAdvance.notes,
        }),
      });

      if (res.ok) {
        toast.success('Avance enregistrée avec succès !');
        setNewAdvance({ amount: '', date: '', notes: '' });
        fetchArchitect();
      } else {
        const err = await res.json();
        toast.error(err.error || "Échec de l'enregistrement de l'avance");
      }
    } catch (err) {
      console.error('Network error recording advance:', err);
      toast.error('Erreur réseau : ' + (err.message || 'Erreur inconnue'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Mark Salary Paid
  const handleMarkSalaryPaid = async () => {
    if (!architect?.monthlySalary || !architect?.salaryPaymentDay) {
      toast.error('Le salaire mensuel et le jour de paiement doivent être définis');
      return;
    }

    const cycle = getCurrentPayrollCycle(architect);
    if (!cycle) return;

    // Use TODAY's date as payment date
    const today = new Date();
    const paymentDateString = today.toISOString().split('T')[0];

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/architects/${id}/payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          amount: remainingToPay,
          date: paymentDateString,
          type: 'salary',
          notes: `Salaire du cycle ${formatDate(cycle.start)} – ${formatDate(cycle.end)}`,
        }),
      });

      if (res.ok) {
        toast.success('Salaire marqué comme payé !');
        fetchArchitect();
      } else {
        const err = await res.json();
        toast.error(err.error || "Échec de l'enregistrement du salaire");
      }
    } catch (err) {
      console.error('Network error recording salary:', err);
      toast.error('Erreur réseau : ' + (err.message || 'Erreur inconnue'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Pay an overdue cycle
  const handlePayOverdueCycle = async (cycle) => {
    if (!architect?.monthlySalary) {
      toast.error('Le salaire mensuel doit être défini');
      return;
    }

    // Use TODAY's date as payment date
    const today = new Date();
    const paymentDateString = today.toISOString().split('T')[0];

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/architects/${id}/payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          amount: cycle.amountDue,
          date: paymentDateString,
          type: 'salary',
          notes: `Salaire en retard (${formatDate(cycle.start)} – ${formatDate(cycle.end)})`,
        }),
      });

      if (res.ok) {
        toast.success('Salaire en retard payé !');
        fetchArchitect();
      } else {
        const err = await res.json();
        toast.error(err.error || "Échec de l'enregistrement du salaire");
      }
    } catch (err) {
      console.error('Network error recording overdue salary:', err);
      toast.error('Erreur réseau : ' + (err.message || 'Erreur inconnue'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Pay all overdue cycles at once
  const handlePayAllOverdue = async () => {
    if (!architect?.monthlySalary) {
      toast.error('Le salaire mensuel doit être défini');
      return;
    }

    const unpaid = getAllUnpaidCycles(architect);
    if (unpaid.length === 0) return;

    setIsSubmitting(true);
    // Use TODAY's date for all payments
    const today = new Date();
    const paymentDateString = today.toISOString().split('T')[0];
    
    try {
      // Pay each overdue cycle
      for (const cycle of unpaid) {
        const res = await fetch(`${API_BASE}/architects/${id}/payments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            amount: cycle.amountDue,
            date: paymentDateString,
            type: 'salary',
            notes: `Salaire en retard (${formatDate(cycle.start)} – ${formatDate(cycle.end)})`,
          }),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Échec de l'enregistrement");
        }
      }

      toast.success(`${unpaid.length} salaires en retard payés !`);
      fetchArchitect();
    } catch (err) {
      console.error('Network error recording overdue salaries:', err);
      toast.error('Erreur : ' + (err.message || 'Erreur inconnue'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Record Absence
  const handleRecordAbsence = async e => {
    e.preventDefault();
    if (!newAbsence.date) {
      toast.error('La date est requise');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/architects/${id}/absences`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          date: newAbsence.date,
          reason: newAbsence.reason,
        }),
      });

      if (res.ok) {
        toast.success('Absence enregistrée !');
        setNewAbsence({ date: '', reason: '' });
        fetchArchitect();
      } else {
        const err = await res.json();
        toast.error(err.error || "Échec de l'enregistrement de l'absence");
      }
    } catch (err) {
      console.error('Network error recording absence:', err);
      toast.error('Erreur réseau : ' + (err.message || 'Erreur inconnue'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Payment
  const handleDeletePayment = async paymentIndex => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cet enregistrement de paiement ?'))
      return;

    try {
      const res = await fetch(`${API_BASE}/architects/${id}/payments/${paymentIndex}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        toast.success('Enregistrement de paiement supprimé !');
        fetchArchitect();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Échec de la suppression du paiement');
      }
    } catch (err) {
      console.error('Network error deleting payment:', err);
      toast.error('Erreur réseau : ' + (err.message || 'Erreur inconnue'));
    }
  };

  // Delete Absence
  const handleDeleteAbsence = async absenceIndex => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cet enregistrement d'absence ?"))
      return;

    try {
      const res = await fetch(`${API_BASE}/architects/${id}/absences/${absenceIndex}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        toast.success("Enregistrement d'absence supprimé !");
        fetchArchitect();
      } else {
        const err = await res.json();
        toast.error(err.error || "Échec de la suppression de l'absence");
      }
    } catch (err) {
      console.error('Network error deleting absence:', err);
      toast.error('Erreur réseau : ' + (err.message || 'Erreur inconnue'));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center relative overflow-hidden">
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
        <div className="inline-flex items-center gap-3 px-8 py-4 bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20">
          <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
          <span className="text-xl text-white font-semibold">
            Chargement des détails de l'architecte...
          </span>
        </div>
      </div>
    );
  }

  if (!architect) return null;

  // === CURRENT CYCLE DATA ===
  const cycle = getCurrentPayrollCycle(architect);
  let advancesThisCycle = 0;
  let currentCyclePayments = [];
  let currentCycleAbsences = [];
  let isSalaryPaidThisCycle = false;

  if (cycle) {
    currentCyclePayments = (architect.payments || []).filter(p => {
      const paymentDate = new Date(p.date);
      return paymentDate >= cycle.start && paymentDate < cycle.end;
    });

    advancesThisCycle = currentCyclePayments
      .filter(p => p.type === 'advance')
      .reduce((sum, p) => sum + p.amount, 0);

    isSalaryPaidThisCycle = currentCyclePayments.some(p => p.type === 'salary');

    currentCycleAbsences = (architect.absences || []).filter(a => {
      const absenceDate = new Date(a.date);
      return absenceDate >= cycle.start && absenceDate < cycle.end;
    });
  }

  const remainingToPay = architect.monthlySalary
    ? Math.max(0, architect.monthlySalary - advancesThisCycle)
    : null;

  // === ALL UNPAID CYCLES (for overdue check) ===
  const unpaidCycles = getAllUnpaidCycles(architect);
  const totalOverdue = unpaidCycles.reduce((sum, c) => sum + c.amountDue, 0);

  // === HISTORY DATA ===
  const allEvents = [];

  // Add payments
  (architect.payments || []).forEach((p, index) => {
    allEvents.push({
      type: 'payment',
      id: `p-${index}`,
      date: new Date(p.date),
      amount: p.amount,
      paymentType: p.type,
      notes: p.notes,
    });
  });

  // Add absences
  (architect.absences || []).forEach((a, index) => {
    allEvents.push({
      type: 'absence',
      id: `a-${index}`,
      date: new Date(a.date),
      reason: a.reason,
    });
  });

  // Sort all events by date (newest first)
  allEvents.sort((a, b) => b.date - a.date);

  // Apply filters
  let filteredEvents = allEvents;
  if (historyFilter.year || historyFilter.month) {
    filteredEvents = allEvents.filter(event => {
      const eventYear = event.date.getFullYear().toString();
      const eventMonth = event.date.getMonth().toString();

      const yearMatch = !historyFilter.year || historyFilter.year === eventYear;
      const monthMatch = !historyFilter.month || historyFilter.month === eventMonth;

      return yearMatch && monthMatch;
    });
  }

  // Pagination
  const totalPages = Math.ceil(filteredEvents.length / ITEMS_PER_PAGE);
  const startIndex = (historyPage - 1) * ITEMS_PER_PAGE;
  const paginatedEvents = filteredEvents.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  // Stats for filtered period
  const stats = {
    totalPaid: 0,
    totalAdvances: 0,
    totalAbsences: 0,
  };

  filteredEvents.forEach(event => {
    if (event.type === 'payment') {
      if (event.paymentType === 'salary') {
        stats.totalPaid += event.amount;
      } else if (event.paymentType === 'advance') {
        stats.totalAdvances += event.amount;
      }
    } else if (event.type === 'absence') {
      stats.totalAbsences += 1;
    }
  });

  // Get unique years for filter dropdown
  const years = [...new Set(allEvents.map(e => e.date.getFullYear()))].sort((a, b) => b - a);
  const months = Array.from({ length: 12 }, (_, i) => i);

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

      <div className="flex-1 p-6 md:p-8 overflow-auto relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
            <button
              onClick={() => navigate(-1)}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-lg rounded-xl shadow-lg font-semibold transition-all duration-300 text-white border border-white/20 transform hover:scale-105"
            >
              ← Retour aux Architectes
            </button>
            <h1 className="text-3xl font-extrabold text-white drop-shadow-lg">
              👤 {architect.firstName} {architect.lastName}
            </h1>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-white/20 mb-8">
            <button
              onClick={() => setActiveTab('current')}
              className={`px-6 py-3 font-semibold text-sm ${activeTab === 'current'
                ? 'text-cyan-300 border-b-2 border-cyan-400'
                : 'text-white/70 hover:text-white'
                }`}
            >
              Cycle Actuel
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-6 py-3 font-semibold text-sm ${activeTab === 'history'
                ? 'text-cyan-300 border-b-2 border-cyan-400'
                : 'text-white/70 hover:text-white'
                }`}
            >
              Historique
            </button>
          </div>

          {activeTab === 'current' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Column */}
              <div className="space-y-6">
                {/* Employment Info */}
                <div className="bg-white/10 backdrop-blur-2xl p-6 rounded-2xl shadow-2xl border border-white/20">
                  <h2 className="text-xl font-bold text-white mb-4">💼 Détails de l'emploi</h2>
                  <div className="space-y-3 text-white/90">
                    <p>
                      <span className="font-semibold">Date de début :</span>{' '}
                      {formatDate(architect.startDate)}
                    </p>
                    <p>
                      <span className="font-semibold">Salaire mensuel :</span>{' '}
                      {architect.monthlySalary
                        ? `${architect.monthlySalary.toLocaleString()} DA`
                        : '—'}
                    </p>
                    <p>
                      <span className="font-semibold">Jour de paiement :</span>{' '}
                      {architect.salaryPaymentDay ? `${architect.salaryPaymentDay} du mois` : '—'}
                    </p>
                    <p>
                      <span className="font-semibold">Contact :</span>{' '}
                      {architect.phone || architect.email || '—'}
                    </p>
                  </div>
                </div>

                {/* Overdue Payment Warning - checks ALL unpaid cycles */}
                {unpaidCycles.length > 0 && (
                  <div className="bg-rose-500/10 border-l-4 border-rose-500 p-5 rounded-2xl mb-4">
                    <h3 className="font-bold text-rose-300 flex items-center gap-2 mb-3">
                      <span className="text-xl">⚠️</span> Paiements en retard ({unpaidCycles.length} {unpaidCycles.length === 1 ? 'mois' : 'mois'})
                    </h3>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {unpaidCycles.map((cycle, idx) => (
                        <div key={idx} className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 flex justify-between items-center">
                          <div>
                            <p className="text-rose-200 text-sm">
                              {formatDate(cycle.start)} – {formatDate(cycle.end)}
                            </p>
                            <p className="text-rose-200 font-bold">
                              {cycle.amountDue.toLocaleString()} DA
                            </p>
                          </div>
                          <button
                            onClick={() => handlePayOverdueCycle(cycle)}
                            disabled={isSubmitting}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs rounded-lg font-semibold transition-colors disabled:opacity-50"
                          >
                            💰 Payer
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 border-t border-rose-500/30 pt-3 flex justify-between items-center">
                      <p className="text-rose-200 font-bold">
                        Total dû : {totalOverdue.toLocaleString()} DA
                      </p>
                      {unpaidCycles.length > 1 && (
                        <button
                          onClick={handlePayAllOverdue}
                          disabled={isSubmitting}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm rounded-lg font-semibold transition-colors disabled:opacity-50"
                        >
                          💰 Tout payer
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Payroll Summary */}
                {architect.monthlySalary && (
                  <div className="bg-emerald-500/10 border border-emerald-500/30 p-6 rounded-2xl shadow-2xl">
                    {cycle && (
                      <div className="text-sm text-emerald-200/80 mb-3">
                        Cycle actuel : {formatDate(cycle.start)} – {formatDate(cycle.end)}
                        <br />
                        <span className="text-xs">
                          Seuls les enregistrements de cette période sont affichés
                        </span>
                      </div>
                    )}
                    <h2 className="text-xl font-bold text-emerald-300 mb-4">
                      💰 Paie Actuelle (Ce mois-ci)
                    </h2>
                    <div className="space-y-3">
                      <p>
                        <span className="font-semibold">Avances données :</span>{' '}
                        <span className="text-orange-300">
                          {advancesThisCycle.toLocaleString()} DA
                        </span>
                      </p>
                      <p>
                        <span className="font-semibold">Restant à payer :</span>{' '}
                        <span className="text-emerald-200 font-bold">
                          {remainingToPay.toLocaleString()} DA
                        </span>
                      </p>
                    </div>
                    <button
                      onClick={handleMarkSalaryPaid}
                      disabled={isSubmitting || isSalaryPaidThisCycle}
                      className="mt-5 w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-60"
                    >
                      {isSubmitting
                        ? '⏳ Traitement en cours...'
                        : isSalaryPaidThisCycle
                          ? '✅ Salaire payé'
                          : '✨ Marquer le salaire comme payé'}
                    </button>
                  </div>
                )}

                {/* Record Advance Form */}
                <div className="bg-white/10 backdrop-blur-2xl p-6 rounded-2xl shadow-2xl border border-white/20">
                  <h2 className="text-xl font-bold text-white mb-4">💸 Enregistrer une avance</h2>
                  <form onSubmit={handleRecordAdvance} className="space-y-4">
                    <div>
                      <label className="block text-white/80 text-sm font-medium mb-2">
                        Montant (DA)
                      </label>
                      <input
                        type="number"
                        value={newAdvance.amount}
                        onChange={e => setNewAdvance({ ...newAdvance, amount: e.target.value })}
                        className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                        placeholder="ex. 10000"
                        min="0"
                        step="any"
                      />
                    </div>
                    <div>
                      <label className="block text-white/80 text-sm font-medium mb-2">Date</label>
                      <input
                        type="date"
                        value={newAdvance.date}
                        onChange={e => setNewAdvance({ ...newAdvance, date: e.target.value })}
                        className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                      />
                    </div>
                    <div>
                      <label className="block text-white/80 text-sm font-medium mb-2">
                        Notes (Optionnel)
                      </label>
                      <input
                        type="text"
                        value={newAdvance.notes}
                        onChange={e => setNewAdvance({ ...newAdvance, notes: e.target.value })}
                        className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                        placeholder="ex. Avance d'urgence"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-xl font-semibold shadow-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-60"
                    >
                      {isSubmitting ? '⏳ Enregistrement...' : "✨ Enregistrer l'avance"}
                    </button>
                  </form>
                </div>
              </div>

              {/* Right Column */}
              <div className="space-y-6">
                {/* Payment History */}
                <div className="bg-white/10 backdrop-blur-2xl p-6 rounded-2xl shadow-2xl border border-white/20">
                  <h2 className="text-xl font-bold text-white mb-4">💳 Historique des paiements</h2>
                  {currentCyclePayments.length > 0 ? (
                    <div className="space-y-4">
                      {[...currentCyclePayments]
                        .sort((a, b) => new Date(b.date) - new Date(a.date))
                        .map((p, i) => (
                          <div
                            key={i}
                            className={`p-4 rounded-xl border-l-4 ${p.type === 'salary'
                              ? 'border-green-500/50 bg-green-500/10'
                              : 'border-orange-500/50 bg-orange-500/10'
                              } flex justify-between items-start`}
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`font-bold ${p.type === 'salary' ? 'text-green-300' : 'text-orange-300'
                                    }`}
                                >
                                  {p.type === 'salary' ? '💰 Salaire' : '💸 Avance'}
                                </span>
                                <span className="text-white/80">{formatDate(p.date)}</span>
                              </div>
                              <div className="mt-2 font-bold text-white">
                                {p.amount.toLocaleString()} DA
                              </div>
                              {p.notes && (
                                <div className="text-sm text-white/70 mt-1">{p.notes}</div>
                              )}
                            </div>
                            <button
                              onClick={() => handleDeletePayment(i)}
                              className="text-rose-400 hover:text-rose-300 text-2xl font-bold"
                              title="Supprimer"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <p className="text-white/60">Aucun paiement enregistré dans le cycle actuel.</p>
                  )}
                </div>

                {/* Absences */}
                <div className="bg-white/10 backdrop-blur-2xl p-6 rounded-2xl shadow-2xl border border-white/20">
                  <h2 className="text-xl font-bold text-white mb-4">📅 Absences</h2>

                  {/* Record Absence Form */}
                  <form onSubmit={handleRecordAbsence} className="mb-5 p-4 bg-white/5 rounded-xl">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <input
                          type="date"
                          value={newAbsence.date}
                          onChange={e => setNewAbsence({ ...newAbsence, date: e.target.value })}
                          className="w-full border border-white/20 rounded-xl px-3 py-2.5 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                        />
                      </div>
                      <div>
                        <input
                          type="text"
                          value={newAbsence.reason}
                          onChange={e => setNewAbsence({ ...newAbsence, reason: e.target.value })}
                          className="w-full border border-white/20 rounded-xl px-3 py-2.5 bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                          placeholder="Raison (optionnel)"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="mt-3 w-full py-2 text-sm bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white rounded-lg font-semibold disabled:opacity-60"
                    >
                      {isSubmitting ? '⏳ Enregistrement...' : "✨ Ajouter l'absence"}
                    </button>
                  </form>

                  {/* Absence List */}
                  {currentCycleAbsences.length > 0 ? (
                    <ul className="space-y-3">
                      {[...currentCycleAbsences]
                        .sort((a, b) => new Date(b.date) - new Date(a.date))
                        .map((a, i) => (
                          <li
                            key={i}
                            className="flex justify-between p-3 bg-rose-500/10 rounded-xl items-center border border-rose-500/20"
                          >
                            <span className="text-white">{formatDate(a.date)}</span>
                            <div className="flex items-center gap-3">
                              <span className="text-white/70">{a.reason || '—'}</span>
                              <button
                                onClick={() => handleDeleteAbsence(i)}
                                className="text-rose-400 hover:text-rose-300 text-xl font-bold"
                                title="Supprimer"
                              >
                                ×
                              </button>
                            </div>
                          </li>
                        ))}
                    </ul>
                  ) : (
                    <p className="text-white/60">
                      Aucune absence enregistrée dans le cycle actuel.
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            // === HISTORY TAB ===
            <div className="bg-white/10 backdrop-blur-2xl rounded-2xl shadow-2xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-6">📜 Historique complet</h2>

              {/* Stats Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-5 bg-white/5 rounded-xl">
                <div className="text-center">
                  <p className="text-sm text-white/70">Total Salaire Payé</p>
                  <p className="text-xl font-bold text-green-300">
                    {stats.totalPaid.toLocaleString()} DA
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-white/70">Total Avances</p>
                  <p className="text-xl font-bold text-orange-300">
                    {stats.totalAdvances.toLocaleString()} DA
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-white/70">Total Absences</p>
                  <p className="text-xl font-bold text-rose-300">{stats.totalAbsences}</p>
                </div>
              </div>

              {/* Filter Controls */}
              <div className="flex flex-wrap gap-4 mb-6">
                <div className="flex-1 min-w-[150px]">
                  <label className="block text-white/80 text-sm font-medium mb-2">Année</label>
                  <select
                    value={historyFilter.year}
                    onChange={e => {
                      setHistoryFilter({ ...historyFilter, year: e.target.value });
                      setHistoryPage(1);
                    }}
                    className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  >
                    <option value="" className="text-gray-800">
                      Toutes les années
                    </option>
                    {years.map(year => (
                      <option key={year} value={year} className="text-gray-800">
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 min-w-[150px]">
                  <label className="block text-white/80 text-sm font-medium mb-2">Mois</label>
                  <select
                    value={historyFilter.month}
                    onChange={e => {
                      setHistoryFilter({ ...historyFilter, month: e.target.value });
                      setHistoryPage(1);
                    }}
                    className="w-full border border-white/20 rounded-xl px-4 py-3 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  >
                    <option value="" className="text-gray-800">
                      Tous les mois
                    </option>
                    {months.map(month => (
                      <option key={month} value={month} className="text-gray-800">
                        {getMonthName(month)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Events List */}
              {paginatedEvents.length > 0 ? (
                <div className="space-y-4">
                  {paginatedEvents.map(event => (
                    <div
                      key={event.id}
                      className="p-5 border border-white/10 rounded-xl bg-white/5"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          {event.type === 'payment' ? (
                            <div>
                              <span
                                className={`inline-block px-3 py-1.5 rounded-xl text-sm font-bold ${event.paymentType === 'salary'
                                  ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                                  : 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                                  }`}
                              >
                                {event.paymentType === 'salary' ? '💰 Salaire' : '💸 Avance'}
                              </span>
                              <p className="mt-2 font-bold text-white">
                                {event.amount.toLocaleString()} DA
                              </p>
                              {event.notes && (
                                <p className="text-sm text-white/70 mt-1">{event.notes}</p>
                              )}
                            </div>
                          ) : (
                            <div>
                              <span className="inline-block px-3 py-1.5 bg-rose-500/20 text-rose-300 rounded-xl text-sm font-bold border border-rose-500/30">
                                📅 Absence
                              </span>
                              {event.reason && (
                                <p className="text-sm text-white/70 mt-2">{event.reason}</p>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="text-right text-sm text-white/60">
                          {formatDate(event.date)}
                          <div className="mt-2">
                            <button
                              onClick={() => {
                                if (event.type === 'payment') {
                                  const index = architect.payments.findIndex(
                                    p =>
                                      new Date(p.date).getTime() === event.date.getTime() &&
                                      p.amount === event.amount
                                  );
                                  if (index !== -1) handleDeletePayment(index);
                                } else {
                                  const index = architect.absences.findIndex(
                                    a => new Date(a.date).getTime() === event.date.getTime()
                                  );
                                  if (index !== -1) handleDeleteAbsence(index);
                                }
                              }}
                              className="text-rose-400 hover:text-rose-300 text-sm font-medium"
                            >
                              Supprimer
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-white/60 text-center py-8">
                  Aucun enregistrement trouvé pour la période sélectionnée.
                </p>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center mt-6 space-x-3">
                  <button
                    onClick={() => setHistoryPage(Math.max(1, historyPage - 1))}
                    disabled={historyPage === 1}
                    className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl disabled:opacity-50 transition-all backdrop-blur-sm border border-white/20"
                  >
                    Précédent
                  </button>
                  <span className="px-5 py-2.5 text-white/80 font-medium">
                    Page {historyPage} sur {totalPages}
                  </span>
                  <button
                    onClick={() => setHistoryPage(Math.min(totalPages, historyPage + 1))}
                    disabled={historyPage === totalPages}
                    className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl disabled:opacity-50 transition-all backdrop-blur-sm border border-white/20"
                  >
                    Suivant
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
