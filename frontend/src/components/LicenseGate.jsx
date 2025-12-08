// src/components/LicenseGate.jsx
/**
 * License Gate - Blocks app access when trial expired
 * Must wrap the main app component
 */
import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function LicenseGate({ children }) {
    const [licenseStatus, setLicenseStatus] = useState(null);
    const [loading, setLoading] = useState(true);
    const [licenseKey, setLicenseKey] = useState('');
    const [activating, setActivating] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        checkLicense();
    }, []);

    const checkLicense = async () => {
        try {
            const res = await fetch(`${API_BASE}/api/license/status`);
            if (res.ok) {
                const data = await res.json();
                setLicenseStatus(data);
            } else {
                // If license API fails, allow access (for development/testing)
                setLicenseStatus({ status: 'activated' });
            }
        } catch (error) {
            console.error('License check failed:', error);
            // Allow access if API is down
            setLicenseStatus({ status: 'activated' });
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
                checkLicense();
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
                toast.success(`🔌 Clé USB détectée !`);
                checkLicense();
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

    // Show loading screen
    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
                <div className="text-white text-xl">Vérification de la licence...</div>
            </div>
        );
    }

    // If license is valid or trial active, render children
    if (licenseStatus?.status === 'activated' || licenseStatus?.status === 'trial') {
        return children;
    }

    // Show activation screen when expired
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-6">
            <div className="max-w-lg w-full bg-white/10 backdrop-blur-xl rounded-2xl p-8 border border-white/20 shadow-2xl">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="text-6xl mb-4">🔐</div>
                    <h1 className="text-3xl font-bold text-white mb-2">Licence Requise</h1>
                    <p className="text-red-400 font-medium">
                        {licenseStatus?.reason || "Votre période d'essai est terminée"}
                    </p>
                </div>

                {/* Machine ID */}
                <div className="mb-6 p-4 bg-slate-800/50 rounded-lg">
                    <label className="block text-gray-300 text-sm font-medium mb-2">
                        📋 Votre ID Machine
                    </label>
                    <div className="flex items-center gap-2">
                        <code className="flex-1 px-3 py-2 bg-slate-900 text-green-400 rounded font-mono text-sm border border-slate-700 overflow-x-auto">
                            {licenseStatus?.machineId || 'Chargement...'}
                        </code>
                        <button
                            onClick={copyMachineId}
                            className={`px-3 py-2 rounded font-medium text-sm transition-all ${copied
                                    ? 'bg-green-600 text-white'
                                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                }`}
                        >
                            {copied ? '✓' : 'Copier'}
                        </button>
                    </div>
                    <p className="text-gray-400 text-xs mt-2">
                        Communiquez cet ID pour obtenir votre clé de licence
                    </p>
                </div>

                {/* Activation Form */}
                <div className="space-y-4">
                    <div>
                        <label className="block text-gray-300 text-sm font-medium mb-2">
                            🔑 Entrez votre clé de licence
                        </label>
                        <input
                            type="text"
                            value={licenseKey}
                            onChange={(e) => setLicenseKey(formatKey(e.target.value))}
                            placeholder="XXXX-XXXX-XXXX-XXXX"
                            maxLength={19}
                            className="w-full px-4 py-3 bg-slate-800 text-white rounded-lg border border-slate-600 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 font-mono text-lg tracking-wider text-center"
                        />
                    </div>

                    <button
                        onClick={handleActivate}
                        disabled={activating || licenseKey.length < 19}
                        className="w-full px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 disabled:from-gray-600 disabled:to-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-all text-lg"
                    >
                        {activating ? '⏳ Activation...' : '✨ Activer la licence'}
                    </button>

                    <div className="flex items-center justify-center gap-2 text-gray-400 text-sm">
                        <span>ou</span>
                        <button
                            onClick={handleCheckDongle}
                            className="text-indigo-400 hover:text-indigo-300 underline"
                        >
                            💾 Vérifier la clé USB
                        </button>
                    </div>
                </div>

                {/* Contact Info */}
                <div className="mt-8 pt-6 border-t border-white/10 text-center">
                    <p className="text-gray-400 text-sm">
                        Pour obtenir une licence, contactez le support
                    </p>
                </div>
            </div>
        </div>
    );
}
