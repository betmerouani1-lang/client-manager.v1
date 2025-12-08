// models/Plan.js
const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  clientName: { type: String, required: true },
  projectCode: { type: String, required: true },
  planType: { type: String, required: true },
  phase: { type: String, required: true },
  planNumber: { type: String, required: true },
  version: { type: String, default: 'A' },
  generatedCode: { type: String, required: true, unique: true },
  architectName: { type: String, required: true },
  // Link to Project
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
  projectName: { type: String, default: null },
  // Status fields
  paymentStatus: { type: String, default: 'Not Paid', enum: ['Paid', 'Not Paid'] },
  validationStatus: { type: String, default: 'Not Validated', enum: ['Validated', 'Not Validated'] },
  deliveryStatus: { type: String, default: 'Not Delivered', enum: ['Delivered', 'Not Delivered'] },
  reserveStatus: { type: String, default: 'No Reserves', enum: ['With Reserves', 'No Reserves'] }
}, {
  collection: 'clientManager.plans'
});

// Index for faster project lookups
planSchema.index({ projectId: 1 });
planSchema.index({ generatedCode: 1 });

module.exports = mongoose.models.Plan || mongoose.model('Plan', planSchema);
