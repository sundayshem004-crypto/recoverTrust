const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true
    },

    email: {
        type: String,
        required: true,
        unique: true
    },

    password: {
        type: String,
        required: true
    },

    role: {
    type: String,
    enum: ["client", "admin", "representative"],
    default: "client"
},

    isVerified: {
    type: Boolean,
    default: false
    },

    verificationToken: {
    type: String,
    default: null
},
verificationTokenExpires: {
    type: Date,
    default: null
}
});

const User = mongoose.model("User", userSchema);

module.exports = User;