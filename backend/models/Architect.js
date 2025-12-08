// models/Architect.js
const mongoose = global.__mongoose || require('mongoose');

const architectSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  phone: { type: String },
  email: { type: String },
  password: { type: String },
  startDate: { type: Date },
  monthlySalary: { type: Number },
  salaryPaymentDay: { type: Number },
  
  // ✅ ADD THIS - Payments array
  payments: [{
    amount: { type: Number, required: true },
    date: { type: Date, required: true },
    type: { type: String, enum: ['salary', 'advance'], required: true },
    notes: { type: String }
  }],
  
  // ✅ ADD THIS - Absences array (THIS IS LIKELY MISSING)
  absences: [{
    date: { type: Date, required: true },
    reason: { type: String }
  }]
}, {
  timestamps: true
});

// Indexes for better query performance
architectSchema.index({ firstName: 1, lastName: 1 });
architectSchema.index({ email: 1 });

module.exports = mongoose.models.Architect || mongoose.model('Architect', architectSchema);