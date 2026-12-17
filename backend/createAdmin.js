const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
require("dotenv").config();

const User = require("./models/userModel");

async function createAdmin() {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            dbName: "recovertrust"
        });

        console.log("MongoDB connected");

        const email = "YOUR_ADMIN_EMAIL";
        const password = "YOUR_ADMIN_PASSWORD";

        const existingAdmin = await User.findOne({ email });

        if (existingAdmin) {
            console.log("An account with this email already exists.");
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await User.create({
            fullName: "RecoverTrust Admin",
            email,
            password: hashedPassword,
            role: "admin",
            isVerified: true
        });

        console.log("Admin account created successfully");

    } catch (error) {
        console.error("Error:", error);
    } finally {
        await mongoose.disconnect();
    }
}

createAdmin();