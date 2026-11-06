// models/OfftakeCommitment.js
// One partner's lots in an Offtake. Paid by bank transfer, confirmed by superadmin,
// and paid back (advance + profit share) to the partner's wallet at settlement.
const mongoose = require('mongoose');

const commitmentSchema = new mongoose.Schema({
    offtake: { type: mongoose.Schema.Types.ObjectId, ref: 'Offtake', required: true, index: true },
    partner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    lots: { type: Number, required: true, min: 1 },
    amount: { type: Number, required: true },
    paymentReference: String,
    paymentProof: String,
    status: { type: String, enum: ['pending', 'confirmed', 'rejected', 'refunded'], default: 'pending', index: true },
    adminNote: String,
    confirmedAt: Date,
    payout: {
        advance: Number,
        profit: Number,
        total: Number,
        creditedAt: Date
    }
}, { timestamps: true });

module.exports = mongoose.models.OfftakeCommitment || mongoose.model('OfftakeCommitment', commitmentSchema);
