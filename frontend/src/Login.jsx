// src/Login.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function Login() {
  const [loginType, setLoginType] = useState('architect'); // 'architect' or 'director'
  const [firstName, setFirstName] = useState(''); // ✅ renamed from 'name' to 'firstName'
  const [password, setPassword] = useState('');
  const [directorPassword, setDirectorPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleArchitectLogin = async e => {
    e.preventDefault();
    setLoading(true);

    try {
      // ✅ Send 'firstName' instead of 'name'
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, password }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('authTokenTime', Date.now().toString());
        // ✅ Use firstName from response (or fallback)
        toast.success(`Bienvenue, ${data.firstName || firstName} !`);
        navigate('/architect-dashboard');
      } else {
        toast.error(data.error || 'Identifiants invalides');
      }
    } catch (err) {
      toast.error('Erreur réseau');
    } finally {
      setLoading(false);
    }
  };

  const handleDirectorLogin = async e => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: directorPassword }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('authTokenTime', Date.now().toString());
        toast.success('Bienvenue, Directeur !');
        navigate('/'); // ✅ Go to HOME (director dashboard)
      } else {
        toast.error(data.error || 'Identifiants invalides');
      }
    } catch (err) {
      toast.error('Erreur réseau');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center relative overflow-hidden p-4">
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

      <div className="bg-white/10 backdrop-blur-2xl p-8 rounded-2xl shadow-2xl w-full max-w-md border border-white/20 z-10">
        <h2 className="text-3xl font-extrabold text-center text-white drop-shadow-lg mb-6">
          ✨ Bienvenue
        </h2>

        {/* Login Type Selector */}
        <div className="flex mb-6 rounded-xl bg-white/5 p-1 border border-white/20">
          <button
            onClick={() => setLoginType('architect')}
            className={`flex-1 py-3 px-4 rounded-lg text-center font-semibold text-sm transition-all duration-300 transform hover:scale-105 ${loginType === 'architect'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg'
                : 'text-white/80 hover:text-white'
              }`}
          >
            👤 Architecte
          </button>
          <button
            onClick={() => setLoginType('director')}
            className={`flex-1 py-3 px-4 rounded-lg text-center font-semibold text-sm transition-all duration-300 transform hover:scale-105 ${loginType === 'director'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg'
                : 'text-white/80 hover:text-white'
              }`}
          >
            👑 Directeur
          </button>
        </div>

        {/* Architect Login Form */}
        {loginType === 'architect' && (
          <form onSubmit={handleArchitectLogin}>
            <div className="mb-4">
              <input
                type="text"
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                className="w-full px-4 py-3.5 border border-white/20 rounded-xl bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                placeholder="Prénom"
                name="firstName"
                required
                autoFocus
              />
            </div>
            <div className="mb-6">
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-4 py-3.5 border border-white/20 rounded-xl bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                placeholder="Mot de passe"
                name="password"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white py-3.5 rounded-xl font-bold shadow-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-70"
            >
              {loading ? '🔄 Connexion...' : '✨ Connexion Architecte'}
            </button>
          </form>
        )}

        {/* Director Login Form */}
        {loginType === 'director' && (
          <form onSubmit={handleDirectorLogin}>
            <div className="mb-6">
              <input
                type="password"
                value={directorPassword}
                onChange={e => setDirectorPassword(e.target.value)}
                className="w-full px-4 py-3.5 border border-white/20 rounded-xl bg-white/5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                placeholder="Mot de passe directeur"
                name="directorPassword"
                required
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white py-3.5 rounded-xl font-bold shadow-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-70"
            >
              {loading ? '🔄 Connexion...' : '👑 Connexion Directeur'}
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <button
            onClick={() => navigate('/')}
            className="text-cyan-300 hover:text-cyan-200 font-semibold text-sm transition-colors flex items-center justify-center gap-1 mx-auto"
          >
            ← Retour à l'accueil
          </button>
        </div>
      </div>
    </div>
  );
}
