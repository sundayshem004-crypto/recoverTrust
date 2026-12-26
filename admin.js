// ===============================
// RECOVERTRUST ADMIN DASHBOARD
// ===============================


// LOGOUT
const adminToken = localStorage.getItem("adminToken");

if (!adminToken) {
    window.location.href = "admin-login.html";
}


const token = localStorage.getItem("adminToken");

const socket = io("https://recovertrust-production.up.railway.app", {
    auth: {
        token: token
    }
});

socket.on("connect", () => {
    console.log("Admin connected to RecoverTrust messaging server.");
});

socket.on("connect_error", (error) => {
    console.error("Socket connection failed:", error.message);
});

const logoutButton = document.querySelector(".logout-btn");

logoutButton.addEventListener("click", function () {

    const confirmLogout = confirm("Are you sure you want to log out?");

    if (confirmLogout) {
      localStorage.removeItem("adminToken");
localStorage.removeItem("adminUser");

window.location.href = "admin-login.html";
    }

});


// ===============================
// REPORT MANAGEMENT
// ===============================

const reviewButtons = document.querySelectorAll(".action-btn");


// ===============================
// CONVERSATION MANAGEMENT
// ===============================

const conversationList = document.querySelector(".conversation-list");
const chatHeader = document.querySelector(".admin-chat-header");
const chatMessages = document.querySelector(".admin-chat-messages");
const chatForm = document.querySelector(".admin-chat-form");
const chatInput = document.getElementById("admin-chat-input");
const sendButton = chatForm.querySelector('button[type="submit"]');

let selectedConversation = null;

async function loadConversations() {
    try {
        const response = await fetch(
            "https://recovertrust-production.up.railway.app/admin/conversations",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load conversations.");
        }

        conversationList.innerHTML = "";

        if (data.conversations.length === 0) {
            conversationList.textContent = "No client conversations yet.";
            return;
        }

        data.conversations.forEach(conversation => {
            const item = document.createElement("div");

            item.classList.add("admin-conversation-item");

            item.textContent =
                conversation.client?.fullName || "Unknown Client";

            item.addEventListener("click", () => {
                openConversation(conversation);
            });

            conversationList.appendChild(item);
        });

    } catch (error) {
        console.error("Conversation loading error:", error);
        conversationList.textContent = error.message;
    }
}

async function openConversation(conversation) {
    selectedConversation = conversation;

    chatHeader.querySelector("h3").textContent =
        conversation.client?.fullName || "Unknown Client";

    chatHeader.querySelector("p").textContent =
        "Client conversation";

    chatMessages.innerHTML = "";

    chatInput.disabled = false;
    sendButton.disabled = false;

    socket.emit("joinConversation", conversation._id);

   const response = await fetch(
    `https://recovertrust-production.up.railway.app/conversations/${conversation._id}/messages`,
    {
        headers: {
            Authorization: `Bearer ${token}`
        }
    }
);
    const data = await response.json();

    if (!response.ok) {
        console.error(data.message);
        return;
    }

   data.messages.forEach(message => {
    displayAdminMessage(message);
});

requestAnimationFrame(() => {
    chatMessages.scrollTop = chatMessages.scrollHeight;
});
}

loadConversations();
console.log("Admin token:", token);

fetch("https://recovertrust-production.up.railway.app/admin/conversations", {
    headers: {
        Authorization: `Bearer ${token}`
    }
})
.then(response => response.json())
.then(data => {
   console.log(
    "FULL CONVERSATION:",
    JSON.stringify(data.conversations[0], null, 2)
);
})
.catch(error => console.error("Conversation check:", error));

function displayAdminMessage(message) {
    const messageElement = document.createElement("div");
    const timeElement = document.createElement("small");

    const currentUser = JSON.parse(localStorage.getItem("adminUser"));

    const senderId = message.sender._id || message.sender;
    const currentUserId = currentUser.id || currentUser._id;

    const isSent = senderId.toString() === currentUserId.toString();

    messageElement.classList.add(
        isSent ? "sent-message" : "received-message"
    );

    if (message.text) {
        const textElement = document.createElement("p");
        textElement.textContent = message.text;
        messageElement.appendChild(textElement);
    }

    if (message.image) {
        const imageElement = document.createElement("img");

        imageElement.src = message.image.startsWith("http")
            ? message.image
            : `https://recovertrust-production.up.railway.app${message.image}`;

        imageElement.alt = "Chat attachment";
        imageElement.style.maxWidth = "200px";
        imageElement.style.borderRadius = "8px";
        imageElement.style.display = "block";

        messageElement.appendChild(imageElement);
    }

    timeElement.textContent = new Date(message.createdAt)
        .toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit"
        });

    messageElement.appendChild(timeElement);
    chatMessages.appendChild(messageElement);

    chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function compressAdminImage(file) {
    const image = await createImageBitmap(file);

    const canvas = document.createElement("canvas");

    const maxWidth = 1280;
    const scale = Math.min(1, maxWidth / image.width);

    canvas.width = image.width * scale;
    canvas.height = image.height * scale;

    const ctx = canvas.getContext("2d");

    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    image.close();

    return new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
            if (!blob) {
                reject(new Error("Image compression failed."));
                return;
            }

            resolve(new File(
                [blob],
                "recovertrust-image.jpg",
                { type: "image/jpeg" }
            ));
        }, "image/jpeg", 0.75);
    });
}


// ===============================
// SEND AND RECEIVE ADMIN MESSAGES
// ===============================

socket.on("newMessage", function(message) {
    if (
        selectedConversation &&
        message.conversation.toString() === selectedConversation._id.toString()
    ) {
        displayAdminMessage(message);
    }
});

chatForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const message = chatInput.value.trim();
    const file = adminChatImage.files[0];

    if (!selectedConversation) {
        alert("Please select a client conversation first.");
        return;
    }

    if (!message && !file) return;

    let imagePath = null;

    try {
       if (file) {
    const compressedFile = await compressAdminImage(file);

    const formData = new FormData();
    formData.append("image", compressedFile);
    
           const uploadResponse = await fetch(
                  `https://recovertrust-production.up.railway.app/conversations/${selectedConversation._id}/upload-image`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${token}`
                    },
                    body: formData
                }
            );

            const uploadData = await uploadResponse.json();

            if (!uploadResponse.ok) {
                throw new Error(uploadData.message || "Image upload failed.");
            }

            imagePath = uploadData.image;
        }

        socket.emit("sendMessage", {
            conversationId: selectedConversation._id,
            text: message,
            image: imagePath
        }, function(response) {
            if (!response || !response.success) {
                alert(response?.message || "Message could not be sent.");
                return;
            }

            chatInput.value = "";
            adminChatImage.value = "";
            adminImagePreview.innerHTML = "";
        });

    } catch (error) {
        console.error("Message sending error:", error);
        alert(error.message || "Unable to send message.");
    }
});


// ===============================
// REPRESENTATIVE ASSIGNMENT
// ===============================

const representativeSelect = document.getElementById("representative-select");

const assignButton = document.querySelector(".assign-btn");


// Temporary demonstration representatives

const representatives = [
    "Support Representative 1",
    "Support Representative 2",
    "Support Representative 3"
];

representatives.forEach(function (representative) {

    const option = document.createElement("option");

    option.value = representative;

    option.textContent = representative;

    representativeSelect.appendChild(option);

});


// Enable assignment when a conversation and representative are selected

function checkAssignment() {

    assignButton.disabled = !(
        selectedConversation &&
        representativeSelect.value !== ""
    );

}

representativeSelect.addEventListener("change", checkAssignment);


// Assign or reassign conversation

assignButton.addEventListener("click", function () {

    const selectedRepresentative = representativeSelect.value;

    if (!selectedConversation || selectedRepresentative === "") {
        return;
    }

    let assignmentMessage = document.querySelector(".assignment-message");

    if (!assignmentMessage) {

        assignmentMessage = document.createElement("p");

        assignmentMessage.classList.add("assignment-message");

        document.querySelector(".assignment-section").appendChild(assignmentMessage);

    }

    assignmentMessage.textContent =
        "Conversation assigned to " + selectedRepresentative + ".";

    assignButton.textContent = "Reassign Conversation";

});


// ===============================


async function loadReports() {
    const tableBody = document.getElementById("reports-table-body");

    try {
        const response = await fetch("https://recovertrust-production.up.railway.app/admin/reports", {
    headers: {
        "Authorization": `Bearer ${token}`
    }
})
        if (!response.ok) {
            throw new Error("Failed to load reports");
        }

        const data = await response.json();

        tableBody.innerHTML = "";

        if (data.reports.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6">No reports submitted yet.</td>
                </tr>
            `;
            return;
        }

        data.reports.forEach(report => {
            const row = document.createElement("tr");

row.innerHTML = `
    <td>${report._id}</td>
    <td>${report.user?.fullName || "Unknown"}</td>
    <td>${report.scamCategory}</td>
    <td>${report.currency} ${report.amount}</td>
    <td>
        <span class="status pending">
            ${report.status || "Pending"}
        </span>
    </td>
    <td>
        <button type="button" class="action-btn review-btn">
            Review
        </button>

        <button type="button" class="action-btn status-btn">
            Update Status
        </button>
    </td>
`;
           // REVIEW BUTTON
row.querySelector(".review-btn").addEventListener("click", () => {
    showReportDetails(report);
});


// UPDATE STATUS BUTTON
row.querySelector(".status-btn").addEventListener("click", async () => {

    let nextStatus;

    if (report.status === "Pending") {
        nextStatus = "Under Review";
    } else if (report.status === "Under Review") {
        nextStatus = "Resolved";
    } else {
        alert("This report is already resolved.");
        return;
    }

    const confirmUpdate = confirm(
        `Change report status to ${nextStatus}?`
    );

    if (!confirmUpdate) return;

    try {
        const response = await fetch(
              `https://recovertrust-production.up.railway.app/admin/reports/${report._id}/status`,
            {
                method: "PATCH",
               headers: {
                      "Content-Type": "application/json",
                      "Authorization": `Bearer ${token}`
           },
                body: JSON.stringify({
                    status: nextStatus
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        alert("Report status updated successfully.");

        loadReports();

    } catch (error) {
        console.error("Status update error:", error);
        alert(error.message || "Unable to update report status.");
    }

});

            tableBody.appendChild(row);
        });

    } catch (error) {
        console.error("Reports loading error:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="6">Unable to load reports.</td>
            </tr>
        `;
    }
}


// DISPLAY REPORT DETAILS

function showReportDetails(report) {
    const detailsSection = document.getElementById("report-details");
    const detailsContent = document.getElementById("report-details-content");

    detailsContent.innerHTML = `
        <h3>Client Information</h3>
        <p><strong>Name:</strong> ${report.user?.fullName || "Unknown"}</p>
        <p><strong>Email:</strong> ${report.user?.email || "Not available"}</p>

        <h3>Report Information</h3>
        <p><strong>Report ID:</strong> ${report._id}</p>
        <p><strong>Category:</strong> ${report.scamCategory}</p>
        <p><strong>Amount Lost:</strong> ${report.currency} ${report.amount}</p>
        <p><strong>Platform:</strong> ${report.platform}</p>
        <p><strong>Status:</strong> ${report.status || "Pending"}</p>

        <h3>Incident Description</h3>
        <p>${report.description}</p>

        <h3>Uploaded Evidence</h3>
        <div id="report-evidence"></div>
    `;

    const evidenceContainer = detailsContent.querySelector("#report-evidence");

    if (!report.evidence || report.evidence.length === 0) {
        evidenceContainer.textContent = "No evidence uploaded.";
    } else {
        report.evidence.forEach(file => {
            const link = document.createElement("a");

            link.href  = `https://recovertrust-production.up.railway.app${file.path}`;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = `View ${file.fileName}`;

            evidenceContainer.appendChild(link);
            evidenceContainer.appendChild(document.createElement("br"));
        });
    }

    detailsSection.style.display = "block";
    detailsSection.scrollIntoView({ behavior: "smooth" });
}


// CLOSE REPORT DETAILS

document.getElementById("close-report-details").addEventListener("click", () => {
    document.getElementById("report-details").style.display = "none";
});


loadReports();

const adminAttachImage = document.getElementById("admin-attach-image");
const adminChatImage = document.getElementById("admin-chat-image");

adminAttachImage.addEventListener("click", function() {
    adminChatImage.click();
});

const adminImagePreview = document.getElementById("admin-image-preview");

adminChatImage.addEventListener("change", function() {
    const file = adminChatImage.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please select an image.");
        adminChatImage.value = "";
        return;
    }

    const image = document.createElement("img");

    image.src = URL.createObjectURL(file);
    image.style.width = "100px";
    image.style.height = "100px";
    image.style.objectFit = "cover";
    image.style.borderRadius = "8px";

    adminImagePreview.replaceChildren(image);
});
adminImagePreview.addEventListener("click", function() {
    adminChatImage.value = "";
    adminImagePreview.innerHTML = "";
});

// ===============================
// ADMIN PUSH NOTIFICATIONS
// ===============================

const VAPID_PUBLIC_KEY = "BAwOXrbojVg1QU3rPZzx6OqWY5rGwDSluXqRkd2BfyNYd7VGLcv_wBry8cqf57XZs8r3VBlPMQSXL1s4yhQRVio";

function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - base64String.length % 4) % 4);

    const base64 = (base64String + padding)
        .replace(/-/g, "+")
        .replace(/_/g, "/");

    const rawData = window.atob(base64);

    return Uint8Array.from(
        [...rawData].map(char => char.charCodeAt(0))
    );
}

const enablePushBtn = document.getElementById("enable-push-btn");

enablePushBtn.addEventListener("click", async function() {
    try {
        const permission = await Notification.requestPermission();

        if (permission !== "granted") {
            throw new Error("Notification permission was not granted.");
        }

        const registration = await navigator.serviceWorker.register(
            "/service-worker.js"
        );

        await navigator.serviceWorker.ready;

        let subscription = await registration.pushManager.getSubscription();

        if (!subscription) {
            subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
            });
        }

        const response = await fetch(
            "https://recovertrust-production.up.railway.app/subscribe",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${adminToken}`
                },
                body: JSON.stringify(subscription)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Subscription failed.");
        }

        enablePushBtn.textContent = "Notifications Activated";

        console.log("Admin push subscription successful:", data.message);

    } catch (error) {
        console.error("Admin push notification error:", error);

        enablePushBtn.textContent = "Try Again";
    }
});