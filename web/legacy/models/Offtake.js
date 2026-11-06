// models/Offtake.js
// Premium Discount Scheme: a block of hotel rooms taken up in advance by
// Revaamp Business Partners and Promoters. Partners fund it in lots at
// `offtakePercent` of the room rate; when the period ends the gross profit is
// shared (usually 80% hotel / 20% partners) and each partner's advance plus
// profit share is credited to their Revaamp wallet.
const mongoose = require('mongoose');

const offtakeSchema = new mongoose.Schema({
    reference: { type: String, unique: true, index: true },
    hotel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', required: true },
    partnerHotel: { type: mongoose.Schema.Types.ObjectId, ref: 'PartnerHotel' },
    hotelName: String,

    roomsPerDay: { type: Number, required: true, min: 1 },
    days: { type: Number, required: true, min: 1 },
    roomRate: { type: Number, required: true, min: 1 },      // the hotel's daily (market) rate
    offtakePercent: { type: Number, default: 40, min: 1, max: 100 },
    partnerProfitShare: { type: Number, default: 20, min: 0, max: 100 },
    totalAdvance: { type: Number, required: true },           // rooms × days × rate × offtake%
    totalLots: { type: Number, required: true, min: 1 },
    lotAmount: { type: Number, required: true },              // totalAdvance / totalLots

    startDate: Date,
    endDate: Date,
    fundingDeadline: Date,
    notes: String,

    guarantee: {
        type: { type: String, enum: ['deposit', 'bank_guarantee', 'payment_instruction', 'none'], default: 'deposit' },
        reference: String
    },

    // open → funded (all lots paid) → running (rooms taken up) → settled; or cancelled
    status: { type: String, enum: ['open', 'funded', 'running', 'settled', 'cancelled'], default: 'open', index: true },

    settlement: {
        roomNightsSold: Number,
        grossProfit: Number,
        advanceReturned: Number,
        partnerProfit: Number,
        settledAt: Date,
        settledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        note: String
    },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

offtakeSchema.pre('validate', function (next) {
    if (!this.reference) {
        this.reference = 'OT-' + Date.now().toString(36).toUpperCase().slice(-6) + Math.random().toString(36).slice(2, 4).toUpperCase();
    }
    next();
});

module.exports = mongoose.models.Offtake || mongoose.model('Offtake', offtakeSchema);
