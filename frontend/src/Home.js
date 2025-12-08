// src/Home.js
import React, { useState, useEffect } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useNavigate } from 'react-router-dom';
import { formatDate } from './utils/dateUtils';

// ✅ Simple JWT decoder
const parseJwt = token => {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch (e) {
    return null;
  }
};

export default function Home() {
  const navigate = useNavigate();
  const [logoUrl, setLogoUrl] = useState(null);
  const [user, setUser] = useState(null);
  const [upcomingPayments, setUpcomingPayments] = useState([]);
  const [, setLoadingPayments] = useState(false);
  const [appName, setAppName] = useState('ARCHISTAR Manager');

  useEffect(() => {
    // ✅ Fetch logo and app name publicly
    const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';
    fetch(`${API_BASE}/api/director/logo`)
      .then(res => (res.ok ? res.blob() : Promise.reject()))
      .then(blob => setLogoUrl(URL.createObjectURL(blob)))
      .catch(() => {});

    // Fetch app name
    fetch(`${API_BASE}/config/app-name`)
      .then(res => (res.ok ? res.json() : Promise.reject()))
      .then(data => setAppName(data.appName || 'ARCHISTAR Manager'))
      .catch(() => {});

    // ✅ Check auth token
    const token = localStorage.getItem('authToken');
    if (token) {
      const decoded = parseJwt(token);
      if (decoded && decoded.exp * 1000 > Date.now()) {
        if (decoded.role === 'admin') {
          setUser({ firstName: decoded.firstName || 'Director', role: 'admin' });
        } else if (decoded.role === 'architect') {
          setUser({ firstName: decoded.firstName || 'Architect', role: 'architect' });
        }
      } else {
        localStorage.removeItem('authToken');
      }
    }
  }, []);

  // ✅ Fetch payment reminders for directors only
  useEffect(() => {
    if (user?.role !== 'admin') return;

    const fetchPaymentReminders = async () => {
      setLoadingPayments(true);
      try {
        const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';
        const token = localStorage.getItem('authToken');
        const res = await fetch(`${API_BASE}/architects`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (!res.ok) throw new Error('Failed to load architects');

        const architects = await res.json();
        const today = new Date();
        const reminders = [];

        architects.forEach(arch => {
          if (!arch.monthlySalary || !arch.salaryPaymentDay) return;

          // Build this month's payment date
          let paymentDate = new Date(today.getFullYear(), today.getMonth(), arch.salaryPaymentDay);
          if (paymentDate < today) {
            paymentDate = new Date(
              today.getFullYear(),
              today.getMonth() + 1,
              arch.salaryPaymentDay
            );
          }

          const diffTime = paymentDate - today;
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

          // ✅ Check if already paid in this cycle
          const cycleStart = new Date(
            paymentDate.getFullYear(),
            paymentDate.getMonth() - 1,
            arch.salaryPaymentDay
          );
          const isPaid = (arch.payments || []).some(
            p =>
              p.type === 'salary' &&
              new Date(p.date) >= cycleStart &&
              new Date(p.date) < paymentDate
          );

          if (isPaid) return; // ← Skip if paid

          const advances = (arch.payments || [])
            .filter(
              p =>
                p.type === 'advance' &&
                new Date(p.date) >= cycleStart &&
                new Date(p.date) < paymentDate
            )
            .reduce((sum, p) => sum + (p.amount || 0), 0);

          const amountToPay = Math.max(0, arch.monthlySalary - advances);

          // ✅ Show if due in next 3 days OR overdue
          const isOverdue = diffDays < 0;
          if (isOverdue || (diffDays >= 0 && diffDays <= 3)) {
            reminders.push({
              id: arch._id,
              firstName: `${arch.firstName} ${arch.lastName}`,
              dueDate: paymentDate,
              amountToPay,
              daysLeft: diffDays,
              isOverdue, // ← Add this flag
            });
          }
        });

        setUpcomingPayments(reminders);
      } catch (err) {
        console.error('Failed to load payment reminders:', err);
      } finally {
        setLoadingPayments(false);
      }
    };

    fetchPaymentReminders();
  }, [user]);

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    setUser(null);
    toast.info('You have been logged out');
    navigate('/login');
  };

  const handleLogin = () => {
    navigate('/login');
  };

  return (
    <>
      <ToastContainer position="top-center" autoClose={3000} />

      {/* MAIN BACKGROUND WITH ANIMATED ELEMENTS */}
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex flex-col justify-center items-center p-4 sm:p-8 relative overflow-hidden">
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

        {/* ✅ CARD 1: WELCOME BAR */}
        <div className="w-full max-w-2xl lg:max-w-xl bg-white/10 backdrop-blur-2xl rounded-2xl shadow-2xl p-5 mb-6 flex flex-col sm:flex-row justify-between items-center border border-white/10">
          {user ? (
            <>
              <span className="text-lg font-semibold text-white">Bienvenue, {user.firstName}!</span>
              <button
                onClick={handleLogout}
                className="mt-2 sm:mt-0 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white px-4 py-2 rounded-lg font-medium text-sm shadow-lg transition-all duration-300 transform hover:scale-105"
              >
                🚪 Déconnexion
              </button>
            </>
          ) : (
            <>
              <span className="text-lg font-semibold text-white">
                Veuillez vous connecter pour accéder à votre tableau de bord
              </span>
              <button
                onClick={handleLogin}
                className="mt-2 sm:mt-0 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-4 py-2 rounded-lg font-medium text-sm shadow-lg transition-all duration-300 transform hover:scale-105"
              >
                ✨ Connexion
              </button>
            </>
          )}
        </div>

        {/* ✅ CARD 2: MAIN CONTENT */}
        <div className="w-full max-w-2xl lg:max-w-xl bg-white/10 backdrop-blur-2xl rounded-2xl shadow-2xl p-8 sm:p-10 flex flex-col items-center border border-white/10">
          {/* Logo */}
          <div className="flex flex-col items-center mb-6">
            {logoUrl ? (
              <div className="relative group">
                <img
                  src={logoUrl}
                  alt="Company Logo"
                  className="h-32 w-120 sm:h-40 sm:w-120 object-contain rounded-xl bg-white/5 p-3 border border-white/10 shadow-lg transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-purple-600/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
              </div>
            ) : (
              <div className="h-32 w-32 sm:h-40 sm:w-40 flex items-center justify-center bg-white/5 rounded-xl border-2 border-dashed border-white/20 text-xs text-white/40">
                <div className="text-center">
                  <div className="text-2xl mb-2">🖼️</div>
                  <div>Pas de logo</div>
                </div>
              </div>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-3xl font-extrabold text-white text-center tracking-tight drop-shadow-lg mb-8">
            ✨ {appName}
          </h1>

          {/* ✅ PAYMENT REMINDERS (Directors Only) */}
          {user?.role === 'admin' && upcomingPayments.length > 0 && (
            <div className="w-full mb-6 bg-yellow-500/10 border-l-4 border-yellow-500 rounded-xl p-4 backdrop-blur-sm">
              <h3 className="font-bold text-yellow-300 flex items-center gap-2 mb-3 text-sm">
                🔔{' '}
                {upcomingPayments.some(r => r.isOverdue)
                  ? 'Paiements en retard & à venir'
                  : 'Paiements de salaires à venir'}{' '}
                ({upcomingPayments.length})
              </h3>
              <div className="space-y-3">
                {upcomingPayments.map(rem => (
                  <div
                    key={rem.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white/5 rounded-lg border border-white/10"
                  >
                    <span className="font-medium text-white text-sm">{rem.firstName}</span>
                    <span
                      className={`text-xs ${rem.isOverdue ? 'text-red-300 font-bold' : 'text-white/80'}`}
                    >
                      {rem.isOverdue
                        ? `EN RETARD depuis ${formatDate(rem.dueDate)}`
                        : `Échéance ${formatDate(rem.dueDate)} ${rem.daysLeft === 0 ? "(Aujourd'hui)" : rem.daysLeft === 1 ? '(Demain)' : `dans ${rem.daysLeft} jours`}`}
                    </span>
                    <span className="font-semibold text-green-300 text-sm">
                      {rem.amountToPay.toLocaleString()} DA
                    </span>
                    <button
                      onClick={() => navigate(`/architects/${rem.id}`)}
                      className="text-cyan-400 hover:text-cyan-300 text-xs font-medium underline decoration-2 underline-offset-2 transition-colors"
                    >
                      Voir détails
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ✅ BUTTON GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full mb-8">
            <button
              onClick={() => (user ? navigate('/clients') : null)}
              disabled={!user}
              className={`w-full py-3 px-4 rounded-xl font-semibold text-base shadow-lg transition-all duration-300 ${
                user
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white transform hover:scale-105 cursor-pointer'
                  : 'bg-gray-500/30 text-gray-400 cursor-not-allowed'
              }`}
            >
              📋 Clients
            </button>
            <button
              onClick={() => (user ? navigate('/projects') : null)}
              disabled={!user}
              className={`w-full py-3 px-4 rounded-xl font-semibold text-base shadow-lg transition-all duration-300 ${
                user
                  ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white transform hover:scale-105 cursor-pointer'
                  : 'bg-gray-500/30 text-gray-400 cursor-not-allowed'
              }`}
            >
              🏗️ Projects
            </button>
            <button
              onClick={() => (user?.role === 'admin' ? navigate('/architects') : null)}
              disabled={user?.role !== 'admin'}
              className={`w-full py-3 px-4 rounded-xl font-semibold text-base shadow-lg transition-all duration-300 ${
                user?.role === 'admin'
                  ? 'bg-gradient-to-r from-yellow-600 to-amber-600 hover:from-yellow-500 hover:to-amber-500 text-white transform hover:scale-105 cursor-pointer'
                  : 'bg-gray-500/30 text-gray-400 cursor-not-allowed'
              }`}
            >
              👥 Architectes
            </button>
            <button
              onClick={() => (user?.role === 'admin' ? navigate('/director-dashboard') : null)}
              disabled={user?.role !== 'admin'}
              className={`w-full py-3 px-4 rounded-xl font-semibold text-base shadow-lg transition-all duration-300 ${
                user?.role === 'admin'
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white transform hover:scale-105 cursor-pointer'
                  : 'bg-gray-500/30 text-gray-400 cursor-not-allowed'
              }`}
            >
              📊 Tableau de Bord Directeur
            </button>
            <button
              onClick={() => (user ? navigate('/codification') : null)}
              disabled={!user}
              className={`w-full py-3 px-4 rounded-xl font-semibold text-base shadow-lg transition-all duration-300 ${
                user
                  ? 'bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white transform hover:scale-105 cursor-pointer'
                  : 'bg-gray-500/30 text-gray-400 cursor-not-allowed'
              }`}
            >
              📋 Codification
            </button>
            <button
              onClick={() => (user ? navigate('/suivis-chantier') : null)}
              disabled={!user}
              className={`w-full py-3 px-4 rounded-xl font-semibold text-base shadow-lg transition-all duration-300 ${
                user
                  ? 'bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white transform hover:scale-105 cursor-pointer'
                  : 'bg-gray-500/30 text-gray-400 cursor-not-allowed'
              }`}
            >
              💰 Suivis Chantier
            </button>

            {user?.role === 'architect' && (
              <div className="sm:col-span-2 flex justify-center">
                <button
                  onClick={() => navigate('/architect-dashboard')}
                  className="w-full max-w-xs py-3 px-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl font-semibold text-base shadow-lg transition-all duration-300 transform hover:scale-105"
                >
                  👤 Mon Tableau de Bord
                </button>
              </div>
            )}
          </div>

          <footer className="mt-8 pt-6 border-t border-white/10 text-center text-white/60 text-sm">
            <p>Designed and created by Merouani Hichem</p>
            <p>جميع الحقوق محفوظة</p>
          </footer>
        </div>
      </div>
    </>
  );
}
