// src/components/AddClientModal.jsx
import React, { useState } from 'react';

export default function AddClientModal({ isOpen, onClose, onCreate, isCreating }) {
  const [client, setClient] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    wilaya: '',
  });
  const [document, setDocument] = useState(null);

  const handleChange = e => {
    const { name, value } = e.target;
    setClient(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = e => {
    e.preventDefault();
    // Pass client data and file to parent
    onCreate(client, document);
  };

  // Handle click outside to close
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50"
      onClick={handleBackdropClick}
    >
      <div className="bg-white p-6 rounded-lg w-full max-w-md" onClick={e => e.stopPropagation()}>
        <h3 className="text-xl font-bold mb-4">Ajouter un nouveau client</h3>

        <form onSubmit={handleSubmit}>
          <input
            name="firstName"
            className="border rounded px-3 py-2 mb-3 w-full"
            placeholder="Prénom *"
            value={client.firstName}
            onChange={handleChange}
            required
          />
          <input
            name="lastName"
            className="border rounded px-3 py-2 mb-3 w-full"
            placeholder="Nom *"
            value={client.lastName}
            onChange={handleChange}
            required
          />
          <input
            name="email"
            type="email"
            className="border rounded px-3 py-2 mb-3 w-full"
            placeholder="Email (optionnel)"
            value={client.email}
            onChange={handleChange}
          />
          <input
            name="phone"
            className="border rounded px-3 py-2 mb-3 w-full"
            placeholder="Téléphone (optionnel)"
            value={client.phone}
            onChange={handleChange}
          />
          <input
            name="wilaya"
            className="border rounded px-3 py-2 mb-4 w-full"
            placeholder="Wilaya *"
            value={client.wilaya}
            onChange={handleChange}
            required
          />

          <input
            type="file"
            accept="application/pdf,image/*,.doc,.docx"
            className="mb-4 w-full"
            onChange={e => setDocument(e.target.files[0])}
          />
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 rounded">
              Annuler
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="px-4 py-2 bg-green-600 text-white rounded disabled:opacity-70"
            >
              {isCreating ? 'Création...' : 'Créer le client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
