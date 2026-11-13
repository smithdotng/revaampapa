// models/InvoiceConfig.js
// Single settings document for listing invoices: the running invoice number,
// the rate charged per listing/edit, and who the invoices are addressed to.
const mongoose = require('mongoose');

const invoiceConfigSchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true
    },
    seq: {
        type: Number,
        default: 0
    },

    // Rate per listing or edit: Shedfactory charges Revacom ₦5,000
    currency: {
        type: String,
        enum: ['NGN', 'USD'],
        default: 'NGN'
    },
    unitPrice: {
        type: Number,
        default: 5000
    },
    // Naira per US dollar, used when currency is USD
    fxRate: {
        type: Number,
        default: 1400
    },
    // Optional flat fee added to every invoice (same currency as unitPrice)
    transactionFee: {
        type: Number,
        default: 0
    },

    billToName: {
        type: String,
        default: 'Barrister Chijioke Orji'
    },
    billToCompany: {
        type: String,
        default: 'Revacom Nigeria Limited'
    },

    // One-off rebuild of past listings from each property's createdAt / updatedAt
    backfillStartedAt: Date,
    backfilledAt: Date,
    backfillCount: Number,

    updatedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.models.InvoiceConfig || mongoose.model('InvoiceConfig', invoiceConfigSchema);
