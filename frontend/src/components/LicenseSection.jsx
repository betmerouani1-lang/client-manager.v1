// src/components/LicenseSection.jsx
/**
 * License management section for Director Settings
 * Matches the Director Dashboard modern dark theme
 */
import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function LicenseSection() {
    const [licenseStatus, setLicenseStatus] = useState(null);
    const [loading, setLoading] = useState(true);
    const [licenseKey, setLicenseKey] = useState('');
    const [activating, setActivating] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        fetchLicenseStatus();
    }, []);

    const fetchLicenseStatus = async () => {
        try {
            const res = await fetch(`${API_BASE}/api/license/status`);
            if (res.ok) {
                const data = await res.json();
                setLicenseStatus(data);
            } else {
                // Fallback if API fails
                setLicenseStatus({
                    status: 'trial',
                    daysRemaining: 30,
                    machineId: 'Erreur de connexion'
                });
            }
        } catch (error) {
            console.error('Failed to fetch license status:', error);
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
        if (!licenseKey.trim()) {
            toast.error('Veuillez entrer une clé de licence');
            return;
        }

        setActivating(true);
        try {
            const res = await fetch(`${API_BASE}/api/license/activate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ key: licenseKey.trim().toUpperCase() })
            });

            const data = await res.json();

            if (res.ok && data.success) {
                toast.success('🎉 Licence activée avec succès !');
                setLicenseKey('');
                fetchLicenseStatus();
            } else {
                toast.error(data.error || 'Clé de licence invalide');
            }
        } catch (error) {
            console.error('Activation error:', error);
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
                toast.success(`🔌 Clé USB détectée !`);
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
            toast.success('ID Machine copié !');
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const formatKey = (value) => {
        const clean = value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        const parts = clean.match(/.{1,4}/g) || [];
        return parts.slice(0, 4).join('-');
    };

    if (loading) {
        return (
            <div className="animate-pulse">
                <h3 className="text-xs font-bold text-white/60 mb-4 uppercase tracking-wider">
                    🔐 Licence
                </h3>
                <div className="h-32 bg-white/5 rounded-xl"></div>
            </div>
        );
    }

    const isActivated = licenseStatus?.status === 'activated';
    const isTrial = licenseStatus?.status === 'trial';
    const isExpired = licenseStatus?.status === 'expired';

    return (
        <div>
            <h3 className="text-xs font-bold text-white/60 mb-4 uppercase tracking-wider">
                🔐 Licence
            </h3>

            {/* Status Badge */}
            <div className={`mb-4 p-3 rounded-xl border ${isActivated
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : isTrial
                        ? 'bg-amber-500/10 border-amber-500/30'
                        : 'bg-rose-500/10 border-rose-500/30'
                }`}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${isActivated ? 'bg-emerald-400' : isTrial ? 'bg-amber-400' : 'bg-rose-400'
                            }`}></span>
                        <span className={`text-sm font-semibold ${isActivated ? 'text-emerald-300' : isTrial ? 'text-amber-300' : 'text-rose-300'
                            }`}>
                            {isActivated && 'Version Activée'}
                            {isTrial && `Essai: ${licenseStatus.daysRemaining}j restants`}
                            {isExpired && 'Essai expiré'}
                        </span>
                    </div>
                    {isTrial && (
                        <span className="text-2xl font-bold text-amber-400">
                            {licenseStatus.daysRemaining}
                        </span>
                    )}
                </div>
            </div>

            {/* Machine ID */}
            <div className="mb-4">
                <label className="block text-xs text-white/50 mb-2">ID Machine</label>
                <div className="flex gap-2">
                    <div className="flex-1 px-3 py-2 bg-white/5 rounded-lg border border-white/10 font-mono text-xs text-emerald-400 truncate">
                        {licenseStatus?.machineId || '---'}
                    </div>
                    <button
                        onClick={copyMachineId}
                        className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${copied
                                ? 'bg-emerald-500 text-white'
                                : 'bg-white/10 hover:bg-white/20 text-white/80'
                            }`}
                    >
                        {copied ? '✓' : '📋'}
                    </button>
                </div>
            </div>

            {/* Activation Form - Only show if not activated */}
            {!isActivated && (
                <>
                    <div className="mb-3">
                        <label className="block text-xs text-white/50 mb-2">Clé de licence</label>
                        <input
                            type="text"
                            value={licenseKey}
                            onChange={(e) => setLicenseKey(formatKey(e.target.value))}
                            placeholder="XXXX-XXXX-XXXX-XXXX"
                            maxLength={19}
                            className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white font-mono text-sm tracking-wider placeholder:text-white/30 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                        />
                    </div>

                    <button
                        onClick={handleActivate}
                        disabled={activating || licenseKey.length < 19}
                        className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:from-gray-600 disabled:to-gray-600 disabled:cursor-not-allowed text-white text-xs px-4 py-2.5 rounded-lg shadow-lg transition-all duration-300 font-semibold"
                    >
                        {activating ? '⏳ Activation...' : '✨ Activer'}
                    </button>

                    <button
                        onClick={handleCheckDongle}
                        className="w-full mt-2 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs px-4 py-2 rounded-lg transition-all duration-300"
                    >
                        💾 Vérifier clé USB
                    </button>
                </>
            )}

            {isActivated && (
                <div className="text-center text-xs text-white/50 py-2">
                    ✅ Licence permanente activée
                </div>
            )}
        </div>
    );
}
