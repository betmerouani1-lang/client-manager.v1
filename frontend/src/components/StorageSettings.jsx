import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { getAuthHeaders } from '../utils/auth';

const API_BASE = process.env.REACT_APP_API_URL || '';

const StorageSettings = () => {
  const [settings, setSettings] = useState({
    currentPath: '',
    status: { exists: false, writable: false },
  });
  const [newPath, setNewPath] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Fetch current settings
  const fetchSettings = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/storage/settings`, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch storage settings');
      }

      const data = await response.json();
      setSettings(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  // Update storage path
  const updateStoragePath = async path => {
    if (!path || !path.trim()) {
      toast.error('Le chemin de stockage est requis');
      return;
    }
    
    setUpdating(true);
    try {
      const cleanup = window.confirm(
        'Voulez-vous supprimer les fichiers de l\'ancien emplacement après la migration ?'
      );

      const response = await fetch(`${API_BASE}/api/storage/settings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ path: path.trim(), cleanup }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Échec de la mise à jour du chemin de stockage');
      }

      await fetchSettings();
      setNewPath(''); // Clear input after success
      toast.success('Chemin de stockage mis à jour avec succès');
    } catch (err) {
      console.error('Storage update error:', err);
      toast.error(err.message || 'Erreur lors de la mise à jour');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <div className="p-4">Loading storage settings...</div>;
  }

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Storage Settings</h2>

      {/* Current Storage Path */}
      <div className="mb-6">
        <h3 className="font-semibold mb-2">Current Storage Path</h3>
        <div className="flex items-center space-x-2">
          <span className="px-3 py-2 bg-gray-100 rounded flex-1">{settings.currentPath}</span>
          <div className="flex items-center space-x-2">
            {settings.status.exists ? (
              <span className="text-green-500">✓ Exists</span>
            ) : (
              <span className="text-red-500">× Not found</span>
            )}
            {settings.status.writable ? (
              <span className="text-green-500">✓ Writable</span>
            ) : (
              <span className="text-red-500">× Not writable</span>
            )}
          </div>
        </div>
      </div>

      {/* Update Storage Path */}
      <div>
        <h3 className="font-semibold mb-2">Mettre à jour le chemin de stockage</h3>
        <form
          onSubmit={e => {
            e.preventDefault();
            updateStoragePath(newPath);
          }}
          className="flex items-center space-x-2"
        >
          <input
            type="text"
            value={newPath}
            onChange={e => setNewPath(e.target.value)}
            placeholder="Entrez le nouveau chemin de stockage"
            className="flex-1 px-3 py-2 border rounded"
          />
          <button
            type="submit"
            disabled={!newPath || updating}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            {updating ? 'Mise à jour...' : 'Mettre à jour'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default StorageSettings;
