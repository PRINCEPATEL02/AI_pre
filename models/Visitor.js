const mongoose = require('mongoose');

const visitorSchema = new mongoose.Schema({
    visitorId: {
        type: String,
        required: true,
        unique: true
    },
    lastActive: {
        type: Date,
        default: Date.now
    },
    // Optional: store IP or other metadata if needed for analytics later
    ip: String,
    userAgent: String
});

module.exports = mongoose.model('Visitor', visitorSchema);
