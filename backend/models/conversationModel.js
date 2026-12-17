const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema({
    client: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    assignedRepresentative: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    lastMessage: {
        type: String,
        default: ""
    },

    status: {
        type: String,
        enum: ["open", "closed"],
        default: "open"
    }
}, {
    timestamps: true
});

const Conversation = mongoose.model("Conversation", conversationSchema);

module.exports = Conversation;