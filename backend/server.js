require("dotenv").config();
const bcrypt = require("bcrypt");
const cloudinary = require("cloudinary").v2;

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const connectDB = require("./config/db");
const User = require("./models/userModel");

const Report = require("./models/reportModel");
const upload = require("./middleware/upload");

const Message = require("./models/messageModel");
const chatUpload = require("./middleware/chatUpload");

const authMiddleware = require("./middleware/authMiddleware");
const Conversation = require("./models/conversationModel");
const adminMiddleware = require("./middleware/adminMiddleware");

const http = require("http");
const { Server } = require("socket.io");

const express = require("express");

const mongoose = require("mongoose")
const cors = require("cors")

const jwt = require("jsonwebtoken");

const crypto = require("crypto")
const nodemailer = require("nodemailer");
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const path = require("path");
app.use(express.static(path.join(__dirname, "..")));

console.log("Frontend folder:", path.join(__dirname, ".."));
console.log("Report file exists:", require("fs").existsSync(path.join(__dirname, "..", "report.html")));

app.use("/upload", express.static(path.join(__dirname, "upload")));

app.get("/check-uploads", (req, res) => {
    const fs = require("fs");

    const folder = path.join(__dirname, "upload", "chat");

    res.json({
        folderExists: fs.existsSync(folder),
        files: fs.existsSync(folder) ? fs.readdirSync(folder) : []
    });
});

app.get("/", (req, res) => {
    res.send("RecoverTrust server is running!");
});
app.get("/report.html", (req, res) => {
    console.log("REPORT HTML ROUTE HIT");
    res.sendFile(path.join(__dirname, "..", "report.html"));
});


 app.post("/test", (req, res) => {
    console.log(req.body);

    res.send("Data received successfully!");
});

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    await connectDB();

    console.log("Connected database:", mongoose.connection.name);
    console.log("Report database:", Report.db.name);
console.log("Report collection:", Report.collection.name);
console.log("MongoDB host:", mongoose.connection.host);

  app.post("/register", async (req, res) => {
    try {
        const { fullName, email, password } = req.body;

        const cleanName = fullName?.trim();
        const cleanEmail = email?.trim().toLowerCase();

        if (!cleanName || !cleanEmail || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(cleanEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email address"
            });
        }

        const existingUser = await User.findOne({
            email: cleanEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters long"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Generate email verification token
        const verificationToken = crypto.randomBytes(32).toString("hex");

        const newUser = new User({
            fullName: cleanName,
            email: cleanEmail,
            password: hashedPassword,
            role: "client",
            isVerified: false,
            verificationToken,
            verificationTokenExpires: Date.now() + 24 * 60 * 60 * 1000
        });

        await newUser.save();

        // Generate automatic login token
        const token = jwt.sign(
            {
                userId: newUser._id,
                role: newUser.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        // Send verification email
        let verificationEmailSent = false;

        try {
            const verificationLink =
                `${process.env.BACKEND_URL}/verify-email?token=${verificationToken}`;

            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: newUser.email,
                subject: "Verify your RecoverTrust email",
                html: `
                    <h2>Welcome to RecoverTrust, ${newUser.fullName}!</h2>
                    <p>Please verify your email address by clicking below:</p>
                    <a href="${verificationLink}">
                        Verify My Email
                    </a>
                    <p>This link expires in 24 hours.</p>
                `
            });

            verificationEmailSent = true;

        } catch (emailError) {
            console.error("Verification email error:", emailError);
        }

        res.status(201).json({
            message: "Registration successful",
            verificationEmailSent,
            token,
            user: {
                id: newUser._id,
                fullName: newUser.fullName,
                email: newUser.email,
                role: newUser.role
            }
        });

    } catch (error) {
        console.error("Registration error:", error);

        res.status(500).json({
            message: "Registration failed. Please try again later."
        });
    }
});

app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const cleanEmail = email?.trim().toLowerCase();

        if (!cleanEmail || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({ email: cleanEmail });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
           userId: user._id,
           role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.status(200).json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                role:user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Login failed. Please try again."
        });
    }
});

app.get(
    "/admin/check",
    authMiddleware,
    adminMiddleware,
    (req, res) => {
        res.status(200).json({
            message: "Admin access verified",
            admin: {
                id: req.user._id,
                fullName: req.user.fullName,
                email: req.user.email,
                role: req.user.role
            }
        });
    }
);

app.get("/verify-email", async (req, res) => {
    try {
        const token = req.query.token;

        const user = await User.findOne({
            verificationToken: token,
            verificationTokenExpires: { $gt: Date.now() }
        });

        if  (!user) {
            return res.status(400).send("Invalid or expired verification link.");
        }

        user.isVerified = true;
        user.verificationToken = null;
        user.verificationTokenExpires = null;

        await user.save();

        res.send("Your RecoverTrust email has been verified successfully!");

    } catch (error) {
        console.error("Email verification error:", error);
        res.status(500).send("Email verification failed. Please try again.");
    }
});

console.log("Reports route registered");

app.post("/reports", (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Please log in to submit a report."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.userId;
        next();
    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired login session."
        });
    }
},upload.array("evidence"),
(req, res, next) => {
    console.log("Uploaded files:", req.files);
    next();
},
async (req, res) => {
    try{
        const {
            scamCategory,
            amount,
            currency,
            platform,
            description
        } = req.body;

        const parsedAmount = Number(amount);

        if (
            !scamCategory ||
            !Number.isFinite(parsedAmount) ||
            parsedAmount <= 0 ||
            !currency ||
            !platform ||
            !description
        ) {
            return res.status(400).json({
                message: "Please provide all required report details."
            });
        }

        const evidenceFiles = (req.files || []).map(file => ({
            fileName: file.originalname,
            fileType: file.mimetype,
            path: `/upload/${file.filename}`
        }));

        const newReport = new Report({
            user: req.userId,
            scamCategory,
            amount: parsedAmount,
            currency,
            platform,
            description,
            evidence: evidenceFiles
        });

        await newReport.save();
        console.log("REPORT SAVED SUCCESSFULLY");

        res.on("finish", () => console.log("RESPONSE SENT"));
res.on("close", () => console.log("RESPONSE CONNECTION CLOSED"));

console.log("EXECUTING RESPONSE STATEMENT");

        res.status(201).json({
            message: "Report submitted successfully.",
            report: newReport
        });
        console.log("json response call completed");

    } catch (error) {
        console.error("Report submission error:", error);

        res.status(500).json({
            message: "Report submission failed. Please try again."
        });
    }
});

app.get("/admin/reports", authMiddleware, adminMiddleware,
     async (req, res) => {
    try {
        const reports = await Report.find()
            .populate("user", "fullName email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: reports.length,
            reports
        });

    } catch (error) {
        console.error("Fetch reports error:", error);

        res.status(500).json({
            message: "Failed to retrieve reports."
        });
    }
});

app.patch("/admin/reports/:id/status", authMiddleware, adminMiddleware,
     async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "Pending",
            "Under Review",
            "Resolved"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid report status."
            });
        }

        const report = await Report.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        );

        if (!report) {
            return res.status(404).json({
                message: "Report not found."
            });
        }

        res.status(200).json({
            message: "Report status updated successfully.",
            report
        });

    } catch (error) {
        console.error("Status update error:", error);

        res.status(500).json({
            message: "Failed to update report status."
        });
    }
});

// Get or create client's support conversation
app.get("/conversations/my-support", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "client") {
            return res.status(403).json({
                message: "Access restricted to clients."
            });
        }

        let conversation = await Conversation.findOne({
            client: req.user._id
        });

        if (!conversation) {
            conversation = await Conversation.create({
                client: req.user._id
            });
        }

        res.status(200).json({
            conversation
        });

    } catch (error) {
        console.error("Support conversation error:", error);

        res.status(500).json({
            message: "Failed to load support conversation."
        });
    }
});

// Get all client conversations (Admin inbox)
app.get("/admin/conversations", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "Admin access required."
            });
        }

        const conversations = await Conversation.find()
            .populate("client", "fullName email")
            .populate("assignedRepresentative", "fullName email")
            .sort({ updatedAt: -1 });

        res.status(200).json({
            count: conversations.length,
            conversations
        });

    } catch (error) {
        console.error("Admin inbox error:", error);

        res.status(500).json({
            message: "Failed to retrieve conversations."
        });
    }
});

app.post(
    "/conversations/:id/upload-image",
    authMiddleware,
    async (req, res, next) => {
        try {
            const conversation = await Conversation.findById(req.params.id);

            if (!conversation) {
                return res.status(404).json({
                    message: "Conversation not found."
                });
            }

            const isClient =
                req.user.role === "client" &&
                conversation.client.toString() === req.user._id.toString();

            const isAdmin = req.user.role === "admin";

            const isAssignedRepresentative =
                req.user.role === "representative" &&
                conversation.assignedRepresentative?.toString() ===
                req.user._id.toString();

            if (!isClient && !isAdmin && !isAssignedRepresentative) {
                return res.status(403).json({
                    message: "You cannot upload images here."
                });
            }

            next();

        } catch (error) {
            console.error("Image authorization error:", error);

            res.status(500).json({
                message: "Unable to authorize image upload."
            });
        }
    },
    chatUpload.single("image"),
    // (req, res) => {
    //     if (!req.file) {
    //         return res.status(400).json({
    //             message: "Please select an image."
    //         });
    //     }

    //     res.status(201).json({
    //         message: "Image uploaded successfully.",
    //         image: `/upload/chat/${req.file.filename}`
    //     });
    // }
    async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                message: "Please select an image."
            });
        }

        const base64Image = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;

        const result = await cloudinary.uploader.upload(base64Image, {
            folder: "recovertrust/chat",
            resource_type: "image"
        });

        res.status(201).json({
            message: "Image uploaded successfully.",
            image: result.secure_url
        });

    } catch (error) {
        console.error("Cloudinary upload error:", error);

        res.status(500).json({
            message: "Image upload failed."
        });
    }
}
);

// Send a message
app.post("/conversations/:id/messages", authMiddleware, async (req, res) => {
    try {
        const { text } = req.body;
        const messageText = text?.trim();

        if (!messageText) {
            return res.status(400).json({
                message: "Message cannot be empty."
            });
        }

        const conversation = await Conversation.findById(req.params.id);

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found."
            });
        }

        const isClient =
            req.user.role === "client" &&
            conversation.client.toString() === req.user._id.toString();

        const isAdmin = req.user.role === "admin";

        const isAssignedRepresentative =
            req.user.role === "representative" &&
            conversation.assignedRepresentative?.toString() === req.user._id.toString();

        if (!isClient && !isAdmin && !isAssignedRepresentative) {
            return res.status(403).json({
                message: "You cannot send messages in this conversation."
            });
        }

        const message = await Message.create({
            conversation: conversation._id,
            sender: req.user._id,
            text: messageText
        });

        conversation.lastMessage = messageText;
        await conversation.save();

        const populatedMessage = await Message.findById(message._id)
            .populate("sender", "fullName role");

        res.status(201).json({
            message: "Message sent successfully.",
            newMessage: populatedMessage
        });

    } catch (error) {
        console.error("Send message error:", error);

        res.status(500).json({
            message: "Failed to send message."
        });
    }
});




// Get messages in a conversation
app.get("/conversations/:id/messages", authMiddleware, async (req, res) => {
    try {
        const conversation = await Conversation.findById(req.params.id);

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found."
            });
        }

        const isClient =
            req.user.role === "client" &&
            conversation.client.toString() === req.user._id.toString();

        const isAdmin = req.user.role === "admin";

        const isAssignedRepresentative =
            req.user.role === "representative" &&
            conversation.assignedRepresentative?.toString() === req.user._id.toString();

        if (!isClient && !isAdmin && !isAssignedRepresentative) {
            return res.status(403).json({
                message: "You cannot access this conversation."
            });
        }

        const messages = await Message.find({
            conversation: conversation._id
        })
            .populate("sender", "fullName role")
            .sort({ createdAt: 1 });

        res.status(200).json({
            messages
        });

    } catch (error) {
        console.error("Fetch messages error:", error);

        res.status(500).json({
            message: "Failed to retrieve messages."
        });
    }
});

// Assign conversation to a representative
app.patch("/admin/conversations/:id/assign", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "Admin access required."
            });
        }

        const { representativeId } = req.body;

        if (
            !mongoose.Types.ObjectId.isValid(req.params.id) ||
            !mongoose.Types.ObjectId.isValid(representativeId)
        ) {
            return res.status(400).json({
                message: "Invalid conversation or representative ID."
            });
        }

        const representative = await User.findOne({
            _id: representativeId,
            role: "representative"
        });

        if (!representative) {
            return res.status(404).json({
                message: "Representative not found."
            });
        }

        const conversation = await Conversation.findByIdAndUpdate(
            req.params.id,
            { assignedRepresentative: representative._id },
            { new: true }
        ).populate("client", "fullName email")
         .populate("assignedRepresentative", "fullName email");

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found."
            });
        }

        res.json({
            message: "Representative assigned successfully.",
            conversation
        });

    } catch (error) {
        console.error("Assignment error:", error);

        res.status(500).json({
            message: "Failed to assign representative."
        });
    }
});

app.use((error, req, res, next) => {
    console.error("Upload error:", error);

    if (res.headersSent) {
        return next(error);
    }

    res.status(400).json({
        message: error.message || "File upload failed."
    });
});

    const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error("Authentication required."));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findById(decoded.userId);

        if (!user) {
            return next(new Error("User not found."));
        }

        socket.user = user;

        next();

    } catch (error) {
        next(new Error("Invalid or expired login session."));
    }
});

io.on("connection", (socket) => {
    console.log(
        `${socket.user.fullName} connected (${socket.user.role})`
    );

    // Join an authorized conversation
    socket.on("joinConversation", async (conversationId) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(conversationId)) {
                return;
            }

            const conversation = await Conversation.findById(conversationId);

            if (!conversation) return;

            const isClient =
                socket.user.role === "client" &&
                conversation.client.toString() === socket.user._id.toString();

            const isAdmin = socket.user.role === "admin";

            const isAssignedRepresentative =
                socket.user.role === "representative" &&
                conversation.assignedRepresentative?.toString() ===
                socket.user._id.toString();

            if (!isClient && !isAdmin && !isAssignedRepresentative) {
                return;
            }

            socket.join(`conversation:${conversationId}`);

            console.log(`${socket.user.fullName} joined conversation`);

        } catch (error) {
            console.error("Join conversation error:", error);
        }
    });

    // Send a real-time message
    socket.on("sendMessage", async (data, callback) => {
        try {
           const { conversationId, text, image } = data || {};
           const messageText = text?.trim() || "";

           if (
               !mongoose.Types.ObjectId.isValid(conversationId) ||
               (!messageText && !image)
           ) {
                return callback?.({
                    success: false,
                    message: "Invalid conversation or empty message."
                });
            }

            const conversation = await Conversation.findById(conversationId);

            if (!conversation) {
                return callback?.({
                    success: false,
                    message: "Conversation not found."
                });
            }

            const isClient =
                socket.user.role === "client" &&
                conversation.client.toString() === socket.user._id.toString();

            const isAdmin = socket.user.role === "admin";

            const isAssignedRepresentative =
                socket.user.role === "representative" &&
                conversation.assignedRepresentative?.toString() ===
                socket.user._id.toString();

            if (!isClient && !isAdmin && !isAssignedRepresentative) {
                return callback?.({
                    success: false,
                    message: "You cannot send messages here."
                });
            }

            const message = await Message.create({
            conversation: conversation._id,
            sender: socket.user._id,
            text: messageText,
            image: image || null
            });

          conversation.lastMessage = messageText || "Image attachment";
            await conversation.save();

            const populatedMessage = await Message.findById(message._id)
                .populate("sender", "fullName role");

            io.to(`conversation:${conversationId}`).emit(
                "newMessage",
                populatedMessage
            );

            callback?.({
                success: true,
                message: "Message sent successfully."
            });

        } catch (error) {
            console.error("Socket message error:", error);

            callback?.({
                success: false,
                message: "Failed to send message."
            });
        }
    });
});

server.listen(PORT, () => {
    console.log(`RecoverTrust server running on port ${PORT}`);
});
};

startServer();