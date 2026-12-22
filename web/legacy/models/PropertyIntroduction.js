const mongoose = require('mongoose');

const propertyIntroductionSchema = new mongoose.Schema({
    promoter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    propertyType: {
        type: String,
        enum: ['land', 'building', 'shortlet', 'shop', 'business_complex'],
        required: true
    },
    location: String,
    value: Number,
    description: String,
    owner: {
        name: String,
        phone: String,
        email: String
    },
    documents: [String],
    // Revaamp Agency Scheme listing option (A: estates and special projects, B: sale or lease)
    listingOption: { type: String, enum: ['A', 'B'] },
    listingPurpose: { type: String, enum: ['sale', 'lease'] },
    propertyCount: Number,
    // Agency fee the promoter sets: a percentage of the price (Option A: at least 5%) or a fixed amount (Option B only)
    agencyFeeType: { type: String, enum: ['percent', 'fixed'] },
    agencyFeePercent: Number,
    agencyFeeAmount: Number,
    agencyFeeOwner: String,
    agencyFeePromoter: String,
    shareFrequency: { type: String, enum: ['weekly', 'twice_weekly'] },
    inspectionAgent: { name: String, phone: String },
    ownerConsent: { accepted: Boolean, acceptedAt: Date },
    adminNote: String,
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'sold'],
        default: 'pending'
    },
    commissionRate: {
        type: Number,
        default: 40
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('PropertyIntroduction', propertyIntroductionSchema);