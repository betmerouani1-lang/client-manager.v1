// models/project.js
const mongoose = global.__mongoose || require('mongoose');

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  totalCost: { type: Number, required: true },
  client: { type: String }, // Client name as text (when not using clientId)
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  architectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Architect' },
  completed: { type: Boolean, default: false },
  deleted: { type: Boolean, default: false }, // Soft delete flag
  deletedAt: { type: Date, default: null }, // When deleted
  createdAt: { type: Date, default: Date.now }, // auto add date/time
  completedAt: { type: Date }, // set when marked as completed
  // Plan code fields for automatic code generation
  projectCode: { type: String }, // e.g., "VILL", "APP"
  planType: { type: String }, // e.g., "ARCH", "STRUCT"
  phase: { type: String }, // e.g., "ESQ", "APS", "APD"
  planNumber: { type: String }, // Auto-generated e.g., "01", "02"
  generatedPlanCode: { type: String }, // Full generated code from codification system
  // ✅ EMBEDDED PAYMENTS WITH FULL SCHEMA
  payments: [{
    amount: { type: Number, required: true },
    note: { type: String, default: "" },
    date: { type: Date, default: Date.now } // ✅ critical!
  }],
  // ✅ ARCHITECT TRANSFER HISTORY
  architectHistory: [{
    previousArchitectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Architect' },
    previousArchitectName: { type: String }, // Cached name for display
    newArchitectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Architect' },
    newArchitectName: { type: String }, // Cached name for display
    transferDate: { type: Date, default: Date.now },
    transferredBy: { type: String }, // User who made the transfer
    reason: { type: String }, // Why the transfer happened
  }]
}, {
  collection: 'projects' // explicitly set the collection name
});

// Indexes for better query performance
projectSchema.index({ clientId: 1 });
projectSchema.index({ architectId: 1 });
projectSchema.index({ completed: 1 });
projectSchema.index({ createdAt: -1 });
projectSchema.index({ name: 'text' }); // Text index for search

// Safe model export
module.exports = mongoose.models.Project || mongoose.model('Project', projectSchema);