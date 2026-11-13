// models/ListingEvent.js
// One row per billable listing action: a property being listed, or any later
// edit to it. Each row is its own invoice from Shed Factory Limited to
// Revacom Nigeria Limited, dated on the day the listing or edit happened.
const mongoose = require('mongoose');

const listingEventSchema = new mongoose.Schema({
    property: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Property',
        required: true,
        index: true
    },
    kind: {
        type: String,
        enum: ['listing', 'edit'],
        required: true
    },
    // When the listing or edit happened (the invoice date)
    at: {
        type: Date,
        required: true,
        index: true
    },
    // Global running number; invoiceNumber is built from it and never changes
    seq: {
        type: Number,
        required: true,
        unique: true
    },
    invoiceNumber: {
        type: String,
        required: true,
        unique: true
    },
    // Copy of the listing as it was, so the invoice survives later edits or deletion
    snapshot: {
        title: String,
        slug: String,
        propertyType: String,
        transactionType: String,
        price: Number,
        city: String,
        state: String
    },
    actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    actorName: String,
    // Who did it: the owner from their dashboard, the superadmin, or rebuilt from
    // the property's own dates when this log was first switched on
    source: {
        type: String,
        enum: ['property_owner', 'superadmin', 'backfill'],
        required: true
    },
    voided: {
        type: Boolean,
        default: false,
        index: true
    },
    voidedAt: Date,
    voidReason: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Stops the one-off backfill from ever writing the same event twice
listingEventSchema.index({ property: 1, kind: 1, at: 1 }, { unique: true });

module.exports = mongoose.models.ListingEvent || mongoose.model('ListingEvent', listingEventSchema);
