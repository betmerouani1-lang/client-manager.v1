// models/Client.js
const mongoose = global.__mongoose || require('mongoose');

const clientSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },  // ✅ renamed from 'name'
  lastName:  { type: String, required: true, trim: true },  // ✅ renamed from 'surname'
  phone:     { type: String, required: true, trim: true },
  email:     { type: String, trim: true, lowercase: true }, // optional
  wilaya:    { type: String, trim: true },                  // optional
  category:  { type: String, enum: ['regular', 'vip', 'corporate'], default: 'regular' },
  tags:      [{ type: String, trim: true }],
  notes:     { type: String },
  status:    { type: String, enum: ['active', 'inactive', 'blocked'], default: 'active' },
  lastContact: { type: Date },
  source:    { type: String, trim: true }, // How the client was acquired
  deleted:   { type: Boolean, default: false }, // Soft delete flag
  deletedAt: { type: Date, default: null }, // When deleted
  documents: [
    {
      filename: String,
      path: String,
      uploadedAt: { type: Date, default: Date.now }
    }
  ]
}, {
  timestamps: true
});

// Migration: If scannedDocs exists, copy to documents
clientSchema.pre('save', function(next) {
  if (this.scannedDocs && (!this.documents || this.documents.length === 0)) {
    this.documents = this.scannedDocs;
    this.scannedDocs = undefined;
  }
  next();
});

// Indexes for better query performance
clientSchema.index({ firstName: 1, lastName: 1 });
clientSchema.index({ phone: 1 });
clientSchema.index({ email: 1 });
clientSchema.index({ status: 1 });

// ✅ Safe model creation: only create if not already compiled
module.exports = mongoose.models.Client || mongoose.model('Client', clientSchema);