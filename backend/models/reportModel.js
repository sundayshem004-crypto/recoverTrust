const mongoose = require ("mongoose");

const reportSchema = new mongoose.Schema({

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    scamCategory: {
        type: String,
        required: true
    },

    amount: {
        type: Number,
        required: true
    },

    currency: {
        type: String,
        required: true
    },

    platform: {
        type: String,
        required: true
    },

    description: {
        type: String,
        required: true
    },

    evidence: [{
        fileName: String,
        fileType: String,
        path: String
    }],

    status: {
        type: String,
        enum: ["Pending", "Under Review", "Resolved"],
        default: "Pending"
    }

}, { timestamps: true });

module.exports = mongoose.model("Report", reportSchema);