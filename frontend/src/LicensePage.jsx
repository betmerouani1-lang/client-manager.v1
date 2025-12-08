// src/LicensePage.jsx
/**
 * Professional License Management Page
 * Dedicated page for license activation and management
 */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function LicensePage() {
    const navigate = useNavigate();
    const [licenseStatus, setLicenseStatus] = useState(null);
    const [loading, setLoading] = useState(true);
    const [licenseKey, setLicenseKey] = useState(['', '', '', '']);
    const [activating, setActivating] = useState(false);
    const [copied, setCopied] = useState(false);
    const [appName, setAppName] = useState('BET.Merouani Manager');

    useEffect(() => {
        fetchLicenseStatus();
        fetchAppName();
    }, []);

    const fetchAppName = async () => {
        try {
            const res = await fetch(`${API_BASE}/config/app-name`);
            if (res.ok) {
                const data = await res.json();
                setAppName(data.appName || 'BET.Merouani Manager');
            }
        } catch (e) {
            // Keep default
        }
    };

    const fetchLicenseStatus = async () => {
        try {
            const res = await fetch(`${API_BASE}/api/license/status`);
            if (res.ok) {
                const data = await res.json();
                setLicenseStatus(data);
            } else {
                setLicenseStatus({
                    status: 'trial',
                    daysRemaining: 30,
                    machineId: 'Erreur'
                });
            }
        } catch (error) {
            setLicenseStatus({
                status: 'trial',
                daysRemaining: 30,
                machineId: 'Erreur de connexion'
            });
        } finally {
            setLoading(false);
        }
    };

    const handleActivate = async () => {
        const fullKey = licenseKey.join('-');
        if (fullKey.length < 19) {
            toast.error('Veuillez entrer une clé complète');
            return;
        }

        setActivating(true);
        try {
            const res = await fetch(`${API_BASE}/api/license/activate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ key: fullKey.toUpperCase() })
            });

            const data = await res.json();

            if (res.ok && data.success) {
                toast.success('🎉 Licence activée avec succès !');
                setLicenseKey(['', '', '', '']);
                fetchLicenseStatus();
            } else {
                toast.error(data.error || 'Clé de licence invalide');
            }
        } catch (error) {
            toast.error('Erreur lors de l\'activation');
        } finally {
            setActivating(false);
        }
    };

    const handleCheckDongle = async () => {
        try {
            const res = await fetch(`${API_BASE}/api/license/check-dongle`);
            const data = await res.json();

            if (data.found && data.valid) {
                toast.success('🔌 Clé USB de licence détectée !');
                fetchLicenseStatus();
            } else {
                toast.info('Aucune clé USB de licence détectée');
            }
        } catch (error) {
            toast.error('Erreur lors de la vérification');
        }
    };

    const copyMachineId = () => {
        if (licenseStatus?.machineId) {
            navigator.clipboard.writeText(licenseStatus.machineId);
            setCopied(true);
            toast.success('ID Machine copié dans le presse-papiers !');
            setTimeout(() => setCopied(false), 3000);
        }
    };

    const handleKeyChange = (index, value) => {
        // Only allow alphanumeric
        const clean = value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4);
        const newKey = [...licenseKey];
        newKey[index] = clean;
        setLicenseKey(newKey);

        // Auto-focus next input
        if (clean.length === 4 && index < 3) {
            const nextInput = document.getElementById(`key-${index + 1}`);
            if (nextInput) nextInput.focus();
        }
    };

    const handleKeyPaste = (e) => {
        e.preventDefault();
        const pasted = e.clipboardData.getData('text').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        const parts = pasted.match(/.{1,4}/g) || [];
        const newKey = ['', '', '', ''];
        parts.slice(0, 4).forEach((part, i) => {
            newKey[i] = part;
        });
        setLicenseKey(newKey);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
                <div className="text-white text-xl animate-pulse">Chargement...</div>
            </div>
        );
    }

    const isActivated = licenseStatus?.status === 'activated';
    const isTrial = licenseStatus?.status === 'trial';
    const isExpired = licenseStatus?.status === 'expired';

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-6">
            <div className="w-full max-w-xl">

                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl shadow-2xl mb-4">
                        <span className="text-4xl">🔐</span>
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">{appName}</h1>
                    <p className="text-gray-400">Gestion de Licence</p>
                </div>

                {/* Main Card */}
                <div className="bg-white/10 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl overflow-hidden">

                    {/* Status Header */}
                    <div className={`px-8 py-6 ${isActivated
                            ? 'bg-gradient-to-r from-emerald-600/20 to-teal-600/20 border-b border-emerald-500/30'
                            : isTrial
                                ? 'bg-gradient-to-r from-amber-600/20 to-orange-600/20 border-b border-amber-500/30'
                                : 'bg-gradient-to-r from-rose-600/20 to-red-600/20 border-b border-rose-500/30'
                        }`}>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isActivated ? 'bg-emerald-500/30' : isTrial ? 'bg-amber-500/30' : 'bg-rose-500/30'
                                    }`}>
                                    <span className="text-2xl">
                                        {isActivated ? '✅' : isTrial ? '⏳' : '❌'}
                                    </span>
                                </div>
                                <div>
                                    <h2 className={`text-lg font-bold ${isActivated ? 'text-emerald-300' : isTrial ? 'text-amber-300' : 'text-rose-300'
                                        }`}>
                                        {isActivated && 'Version Activée'}
                                        {isTrial && 'Version d\'Essai'}
                                        {isExpired && 'Essai Expiré'}
                                    </h2>
                                    <p className="text-sm text-gray-400">
                                        {isActivated && 'Licence permanente'}
                                        {isTrial && `${licenseStatus.daysRemaining} jours restants`}
                                        {isExpired && 'Veuillez activer votre licence'}
                                    </p>
                                </div>
                            </div>

                            {isTrial && (
                                <div className="text-right">
                                    <div className="text-4xl font-bold text-amber-400">{licenseStatus.daysRemaining}</div>
                                    <div className="text-xs text-amber-400/70 uppercase tracking-wider">Jours</div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Body */}
                    <div className="p-8 space-y-6">

                        {/* Machine ID */}
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-3">
                                Votre ID Machine
                            </label>
                            <div className="flex items-center gap-3">
                                <div className="flex-1 px-4 py-3 bg-slate-800/80 border border-slate-700 rounded-xl font-mono text-emerald-400 text-sm select-all">
                                    {licenseStatus?.machineId || '---'}
                                </div>
                                <button
                                    onClick={copyMachineId}
                                    className={`px-4 py-3 rounded-xl font-medium transition-all duration-300 ${copied
                                            ? 'bg-emerald-500 text-white'
                                            : 'bg-slate-700 hover:bg-slate-600 text-white'
                                        }`}
                                >
                                    {copied ? '✓ Copié' : 'Copier'}
                                </button>
                            </div>
                            <p className="mt-2 text-xs text-gray-500">
                                Communiquez cet identifiant pour recevoir votre clé de licence
                            </p>
                        </div>

                        {/* Activation Form - Only show if not activated */}
                        {!isActivated && (
                            <>
                                <div className="border-t border-white/10 pt-6">
                                    <label className="block text-sm font-medium text-gray-300 mb-3">
                                        Entrez votre clé de licence
                                    </label>
                                    <div className="flex gap-2 justify-center" onPaste={handleKeyPaste}>
                                        {licenseKey.map((part, index) => (
                                            <React.Fragment key={index}>
                                                <input
                                                    id={`key-${index}`}
                                                    type="text"
                                                    value={part}
                                                    onChange={(e) => handleKeyChange(index, e.target.value)}
                                                    maxLength={4}
                                                    className="w-20 h-14 text-center bg-slate-800 border-2 border-slate-700 hover:border-slate-600 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30 rounded-xl font-mono text-lg text-white uppercase tracking-widest transition-all"
                                                    placeholder="••••"
                                                />
                                                {index < 3 && (
                                                    <span className="text-gray-500 text-2xl self-center">-</span>
                                                )}
                                            </React.Fragment>
                                        ))}
                                    </div>
                                </div>

                                <button
                                    onClick={handleActivate}
                                    disabled={activating || licenseKey.join('').length < 16}
                                    className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white text-lg px-6 py-4 rounded-xl shadow-lg transition-all duration-300 font-semibold"
                                >
                                    {activating ? '⏳ Activation en cours...' : '✨ Activer la licence'}
                                </button>

                                <div className="flex items-center gap-4">
                                    <div className="flex-1 border-t border-white/10"></div>
                                    <span className="text-gray-500 text-sm">ou</span>
                                    <div className="flex-1 border-t border-white/10"></div>
                                </div>

                                <button
                                    onClick={handleCheckDongle}
                                    className="w-full bg-slate-800 hover:bg-slate-700 text-white px-6 py-3 rounded-xl transition-all duration-300 flex items-center justify-center gap-3"
                                >
                                    <span className="text-xl">💾</span>
                                    Utiliser une clé USB de licence
                                </button>
                            </>
                        )}

                        {/* If activated, show success message */}
                        {isActivated && (
                            <div className="text-center py-6">
                                <div className="text-6xl mb-4">🎉</div>
                                <h3 className="text-xl font-bold text-emerald-400 mb-2">
                                    Merci pour votre achat !
                                </h3>
                                <p className="text-gray-400">
                                    Votre licence est active en permanence sur cet ordinateur.
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Back Button */}
                <div className="mt-6 text-center">
                    <button
                        onClick={() => navigate(-1)}
                        className="text-gray-400 hover:text-white transition-colors"
                    >
                        ← Retour
                    </button>
                </div>
            </div>
        </div>
    );
}
