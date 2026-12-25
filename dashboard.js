window.addEventListener("error", function(event) {
    alert(
        "JavaScript error: " + event.message +
        "\nLine: " + event.lineno
    );
});

const token = localStorage.getItem ("token");
if (!token) {
    window.location.href = "login.html";
}

const socket = io("https://recovertrust-production.up.railway.app", {
    auth: {
        token: token
    }
});

socket.on("connect", () => {
    console.log("Client connected to RecoverTrust messaging server.");
});

socket.on("connect_error", (error) => {
    console.error("Socket connection failed:", error.message);
});


let supportConversationId = null;

async function loadSupportConversation() {
    try {
        const response = await fetch(
            "https://recovertrust-production.up.railway.app/conversations/my-support",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Could not load support conversation.");
        }

        supportConversationId = data.conversation._id;

        socket.emit("joinConversation", supportConversationId);

        await loadSupportMessages();

        console.log("Support conversation loaded:", supportConversationId);

    } catch (error) {
        console.error("Support conversation error:", error.message);
    }
}




async function loadSupportMessages() {
    try {
       const response = await fetch(
    `https://recovertrust-production.up.railway.app/conversations/${supportConversationId}/messages`,
    {
        headers: {
            Authorization: `Bearer ${token}`
        }
    }
);

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Could not load messages.");
        }

        chatMessages.innerHTML = "";

       data.messages.forEach(message => {
    receiveMessage(message);
});
        chatMessages.scrollTop = chatMessages.scrollHeight;

    } catch (error) {
        console.error("Message loading error:", error.message);
    }
}

const notificationBtn = document.getElementById("notification-btn");
const notificationPanel = document.getElementById("notification-panel");
const notificationDot = document.querySelector(".notification-dot");


const user = JSON.parse(localStorage.getItem("user"));

const userName = document.getElementById("user-name");

if (user && userName) {
    userName.textContent = user.fullName;
}

notificationBtn.addEventListener("click", function () {
    notificationPanel.style.display =
        notificationPanel.style.display === "block" ? "none" : "block";
});

document.addEventListener("click", function(event) {

    if (
        !notificationPanel.contains(event.target) &&
        !notificationBtn.contains(event.target)
    ) {
        notificationPanel.style.display = "none";
    }
    notificationDot.style.display = "none";

});

const conversationItem = document.querySelector(".conversation-item");
const chatWindow = document.getElementById("chat-window");
const messageContent = document.querySelector(".message-content");
const backButton = document.getElementById("back-to-messages");

const clientAttachImage = document.getElementById("client-attach-image");
const clientChatImage = document.getElementById("client-chat-image");
const clientImagePreview = document.getElementById("client-image-preview");

let compressedChatImage = null;


conversationItem.addEventListener("click", function() {
    conversationItem.style.display = "none";
    chatWindow.style.display = "block";
    requestAnimationFrame(() => {
    chatMessages.scrollTop = chatMessages.scrollHeight;
});

    // Reset unread count
    messageCount.textContent = "0 nuevos";

    // Hide unread indicators
    unreadMessage.style.display = "none";
    notificationDot.style.display = "none";
});

backButton.addEventListener("click", function() {
    chatWindow.style.display = "none";
    conversationItem.style.display = "flex";
});

const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");
const chatMessages = document.getElementById("chat-messages");
const conversationPreview = document.querySelector(".conversation-details p");
const conversationTime = document.querySelector(".conversation-details small");
const unreadMessage = document.querySelector(".unread-message");
const messageCount = document.getElementById("message-count")



function compressChatImage(file) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        const reader = new FileReader();

        reader.onload = function(event) {
            image.src = event.target.result;
        };

        reader.onerror = () => reject(new Error("Unable to read image."));

        image.onload = function() {
            const canvas = document.createElement("canvas");

            const maxWidth = 1200;
            const maxHeight = 1200;

            let width = image.width;
            let height = image.height;

            const ratio = Math.min(
                maxWidth / width,
                maxHeight / height,
                1
            );

            width = Math.round(width * ratio);
            height = Math.round(height * ratio);

            canvas.width = width;
            canvas.height = height;

            const context = canvas.getContext("2d");
            context.drawImage(image, 0, 0, width, height);

            canvas.toBlob(
                blob => {
                    if (!blob) {
                        reject(new Error("Image compression failed."));
                        return;
                    }

                    resolve(new File(
                        [blob],
                        "recovertrust-image.jpg",
                        { type: "image/jpeg" }
                    ));
                },
                "image/jpeg",
                0.75
            );
        };

        image.onerror = () => reject(new Error("Unable to load image."));

        reader.readAsDataURL(file);
    });
}

function scrollChatToBottom() {

    requestAnimationFrame(() => {

        chatMessages.scrollTop = chatMessages.scrollHeight;

        requestAnimationFrame(() => {
            chatMessages.scrollTop = chatMessages.scrollHeight;
        });

    });
}
loadSupportConversation();

function receiveMessage(message) {
    const currentUser = JSON.parse(localStorage.getItem("user"));

    const senderId = message.sender?._id || message.sender;
    const currentUserId = currentUser.id || currentUser._id;

    const isSent = senderId?.toString() === currentUserId?.toString();

    const messageElement = document.createElement("div");
    const timeElement = document.createElement("small");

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

    imageElement.style.maxWidth = "200px";
    imageElement.style.borderRadius = "8px";
    imageElement.style.display = "block";

    imageElement.addEventListener("load", scrollChatToBottom);

    messageElement.appendChild(imageElement);
}
messageElement.appendChild(timeElement);

chatMessages.appendChild(messageElement);

conversationPreview.textContent =
    message.text || (message.image ? "Imagen adjunta" : "");

conversationTime.textContent = "Ahora";

if (!isSent && chatWindow.style.display !== "block") {
    unreadMessage.style.display = "block";
    notificationDot.style.display = "block";
}

scrollChatToBottom();
}

// Receive messages from the server
socket.on("newMessage", function(message) {
    console.log("CLIENT RECEIVED:", message);
    receiveMessage(message);
});

// Send messages to the server

chatForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const message = chatInput.value.trim();
    const file = compressedChatImage;

    if (!supportConversationId) return;
    if (!message && !file) return;

    let imagePath = null;

    try {
        if (file) {
            const formData = new FormData();
            formData.append("image", file);

            const uploadResponse = await fetch(
                 `https://recovertrust-production.up.railway.app/conversations/${supportConversationId}/upload-image`, 
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    body: formData
                }
            );

            const uploadData = await uploadResponse.json();
            console.log("Upload status:", uploadResponse.status);
console.log("Upload response:", uploadData);

            if (!uploadResponse.ok) {
                throw new Error(
                    uploadData.message || "Image upload failed."
                );
            }

            imagePath = uploadData.image;
        }

        socket.emit("sendMessage", {
            conversationId: supportConversationId,
            text: message,
            image: imagePath
        }, function(response) {
            if (!response || !response.success) {
                console.error(
                    response?.message || "Message could not be sent."
                );
                return;
            }

            chatInput.value = "";
            clientChatImage.value = "";
            clientImagePreview.innerHTML = "";
            compressedChatImage = null;
        });

    } catch (error) {
        console.error("Message sending error:", error);
    }
});

const logoutButton = document.getElementById("logoutButton")

logoutButton.addEventListener("click", function() {

    const confirmLogout = confirm("¿Estás seguro de que quieres cerrar sesión?");

    if (confirmLogout) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        window.location.href = "login.html";
    }

});

// clientAttachImage.addEventListener("click", function() {
//     clientChatImage.click();
// });

clientImagePreview.textContent = "Chat JavaScript is active";

clientChatImage.addEventListener("change", async function() {

    const file = this.files[0];

    compressedChatImage = null;

    if (!file) {
        clientImagePreview.innerHTML = "";
        return;
    }

    if (!file.type.startsWith("image/")) {
        clientImagePreview.textContent = "Please select an image.";
        this.value = "";
        return;
    }

    clientImagePreview.textContent = "Preparing image...";

    try {
        compressedChatImage = await compressChatImage(file);

        const image = document.createElement("img");

        image.src = URL.createObjectURL(compressedChatImage);

        image.style.width = "150px";
        image.style.height = "150px";
        image.style.objectFit = "contain";
        image.style.borderRadius = "10px";
        image.style.display = "block";

        image.onload = function() {
            clientImagePreview.innerHTML = "";
            clientImagePreview.appendChild(image);
        };

        image.onerror = function() {
            clientImagePreview.textContent = "Unable to preview image.";
        };

    } catch (error) {
        console.error("Image preparation error:", error);
        clientImagePreview.textContent = "Could not prepare image.";
        compressedChatImage = null;
    }

});
async function registerPushNotifications() {
    if (!("serviceWorker" in navigator)) {
        console.log("Service Workers are not supported.");
        return;
    }

    if (!("PushManager" in window)) {
        console.log("Push notifications are not supported.");
        return;
    }

    try {
        const registration = await navigator.serviceWorker.register(
            "/service-worker.js"
        );

        console.log("Service Worker registered:", registration.scope);

    } catch (error) {
        console.error("Push notification setup error:", error);
    }
}
const VAPID_PUBLIC_KEY = "BAwOXrbojVg1QU3rPZzx6OqWY5rGwDSluXqRkd2BfyNYd7VGLcv_wBry8cqf57XZs8r3VBlPMQSXL1s4yhQRVio";

registerPushNotifications();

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
        if (!("Notification" in window)) {
            throw new Error("Notifications are not supported.");
        }

        const permission = await Notification.requestPermission();

        if (permission !== "granted") {
            throw new Error("Notification permission was not granted.");
        }

        const registration = await navigator.serviceWorker.ready;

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
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(subscription)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Subscription failed.");
        }

        enablePushBtn.textContent = "Notificaciones activadas";

        console.log("Push subscription successful:", data.message);

    } catch (error) {
        console.error("Push notification error:", error);
        enablePushBtn.textContent = "Error - Inténtalo de nuevo";
    }

});

