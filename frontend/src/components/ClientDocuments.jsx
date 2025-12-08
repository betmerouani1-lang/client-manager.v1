import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { getAuthHeaders, handleUnauthorized } from '../utils/auth';
import { formatDateTime } from '../utils/dateUtils';
import DragDropUpload from './DragDropUpload';

const API_BASE = process.env.REACT_APP_API_URL || '';

export default function ClientDocuments({ clientId }) {
  const [documents, setDocuments] = useState([]);
  const [deleting, setDeleting] = useState(null);
  const [verifying, setVerifying] = useState(false);

  // Fetch client documents
  const fetchDocs = async () => {
    if (!clientId) return;
    try {
      const res = await fetch(`${API_BASE}/clients/${clientId}`, {
        headers: getAuthHeaders(),
      });

      if (!res.ok) {
        handleUnauthorized(res, null, toast);
        throw new Error('Échec du chargement des documents');
      }

      const data = await res.json();
      setDocuments(data.documents || []);
    } catch (err) {
      toast.error(err.message || 'Erreur lors du chargement des documents');
    }
  };

  // Verify client documents
  const verifyDocs = async () => {
    if (!clientId) return;
    setVerifying(true);
    try {
      const res = await fetch(`${API_BASE}/clients/${clientId}/verify-documents`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });

      setVerifying(false);

      if (!res.ok) {
        handleUnauthorized(res, null, toast);
        const err = await res.json();
        throw new Error(err.error || 'La vérification a échoué');
      }

      const data = await res.json();
      if (data.removed > 0) {
        toast.info(`🧹 ${data.removed} référence(s) invalide(s) supprimée(s)`);
      } else {
        toast.success('✅ Tous les fichiers sont valides');
      }

      fetchDocs();
    } catch (err) {
      setVerifying(false);
      toast.error(err.message);
    }
  };

  // Auto-verify on load
  useEffect(() => {
    if (clientId) {
      verifyDocs(); // first cleanup
      fetchDocs(); // then reload list
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  // Delete
  const handleDelete = async idx => {
    setDeleting(idx);
    try {
      const res = await fetch(`${API_BASE}/clients/${clientId}/delete-doc`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ index: idx }),
      });

      setDeleting(null);

      if (!res.ok) {
        handleUnauthorized(res, null, toast);
        const err = await res.json();
        throw new Error(err.error || 'La suppression a échoué');
      }

      toast.success('🗑️ Document supprimé');
      fetchDocs();
    } catch (err) {
      setDeleting(null);
      toast.error(err.message);
    }
  };

  return (
    <div className="mt-6">
      <h3 className="font-bold mb-3 text-lg text-blue-900 flex justify-between items-center">
        📂 Documents
        <button
          onClick={verifyDocs}
          disabled={verifying}
          className="px-3 py-1 bg-gray-600 text-white rounded text-xs shadow disabled:opacity-60"
        >
          {verifying ? 'Vérification...' : 'Vérifier les fichiers'}
        </button>
      </h3>

      {/* Drag & Drop Upload */}
      <div className="mb-4">
        <DragDropUpload
          clientId={clientId}
          onUpload={() => {
            fetchDocs();
            toast.success('✅ Documents téléchargés avec succès');
          }}
        />
      </div>

      {/* Documents list */}
      {documents && documents.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full border border-gray-200 rounded-lg shadow-sm text-sm">
            <thead className="bg-gray-100 text-left">
              <tr>
                <th className="px-3 py-2">Filename</th>
                <th className="px-3 py-2">Uploaded At</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc, idx) => (
                <tr key={idx} className="border-t hover:bg-gray-50">
                  <td className="px-3 py-2">
                    <a
                      href={`${API_BASE}/client-docs/${doc.path}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 underline"
                    >
                      {doc.filename}
                    </a>
                  </td>
                  <td className="px-3 py-2 text-gray-600">
                    {doc.uploadedAt ? formatDateTime(doc.uploadedAt) : '—'}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      onClick={() => handleDelete(idx)}
                      disabled={deleting === idx}
                      className="px-3 py-1 bg-red-500 text-white rounded text-xs shadow disabled:opacity-60"
                    >
                      {deleting === idx ? 'Deleting...' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-gray-400">No documents uploaded.</p>
      )}
    </div>
  );
}
