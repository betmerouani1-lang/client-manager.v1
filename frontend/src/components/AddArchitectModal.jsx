// src/components/AddArchitectModal.jsx
import React, { useState } from 'react';

export default function AddArchitectModal({ isOpen, onClose, onCreate, isCreating }) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
  });
  const [errors, setErrors] = useState({});

  const handleChange = e => {
    const { name, value } = e.target;

    // ✅ Auto-convert firstName and lastName to uppercase
    let processedValue = value;
    if (name === 'firstName' || name === 'lastName') {
      processedValue = value.toUpperCase();
    }

    setFormData(prev => ({
      ...prev,
      [name]: processedValue,
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'Le prénom est requis';
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Le nom est requis';
    }

    if (formData.email && !formData.email.includes('@')) {
      newErrors.email = 'Veuillez entrer une adresse email valide';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = e => {
    e.preventDefault();

    if (validateForm()) {
      // Send the form data, removing empty fields
      const dataToSend = {};
      Object.keys(formData).forEach(key => {
        if (formData[key].trim()) {
          // ✅ Ensure data is uppercase when sending (double protection)
          if (key === 'firstName' || key === 'lastName') {
            dataToSend[key] = formData[key].trim().toUpperCase();
          } else {
            dataToSend[key] = formData[key].trim();
          }
        }
      });

      onCreate(dataToSend);

      // Reset form after successful submission
      setFormData({
        firstName: '',
        lastName: '',
        phone: '',
        email: '',
      });
      setErrors({});
    }
  };

  const handleClose = () => {
    setFormData({
      firstName: '',
      lastName: '',
      phone: '',
      email: '',
    });
    setErrors({});
    onClose();
  };

  // Handle click outside to close
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50"
      onClick={handleBackdropClick}
    >
      <div className="bg-white p-6 rounded-lg w-full max-w-md" onClick={e => e.stopPropagation()}>
        <h3 className="text-xl font-bold mb-4">Ajouter un nouvel architecte</h3>
        <form onSubmit={handleSubmit}>
          {/* First Name Field */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Prénom *</label>
            <input
              type="text"
              name="firstName"
              className={`border rounded px-3 py-2 w-full ${errors.firstName ? 'border-red-500' : 'border-gray-300'
                }`}
              placeholder="Entrez le prénom de l'architecte"
              value={formData.firstName}
              onChange={handleChange}
              required
            />
            {errors.firstName && <p className="text-red-500 text-sm mt-1">{errors.firstName}</p>}
          </div>

          {/* Last Name Field */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
            <input
              type="text"
              name="lastName"
              className={`border rounded px-3 py-2 w-full ${errors.lastName ? 'border-red-500' : 'border-gray-300'
                }`}
              placeholder="Entrez le nom de l'architecte"
              value={formData.lastName}
              onChange={handleChange}
              required
            />
            {errors.lastName && <p className="text-red-500 text-sm mt-1">{errors.lastName}</p>}
          </div>

          {/* Phone Field */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
            <input
              type="tel"
              name="phone"
              className="border border-gray-300 rounded px-3 py-2 w-full"
              placeholder="Entrez le numéro de téléphone (optionnel)"
              value={formData.phone}
              onChange={handleChange}
            />
          </div>

          {/* Email Field */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              name="email"
              className={`border rounded px-3 py-2 w-full ${errors.email ? 'border-red-500' : 'border-gray-300'
                }`}
              placeholder="Entrez l'adresse email (optionnel)"
              value={formData.email}
              onChange={handleChange}
            />
            {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isCreating || !formData.firstName.trim() || !formData.lastName.trim()}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded disabled:opacity-70 transition-colors"
            >
              {isCreating ? 'Création en cours...' : "Créer l'architecte"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
