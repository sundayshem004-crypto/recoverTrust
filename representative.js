// LOGOUT

const logoutButton = document.querySelector(".rep-logout");

logoutButton.addEventListener("click", function () {
    const confirmLogout = confirm("Are you sure you want to log out?");

    if (confirmLogout) {
        window.location.href = "login.html";
    }
});


// ELEMENTS

const conversationItem = document.querySelector(".rep-conversation-item");
const chatMessages = document.getElementById("rep-chat-messages");
const chatForm = document.getElementById("rep-chat-form");
const chatInput = document.getElementById("rep-chat-input");
const sendButton = chatForm.querySelector("button");

const clientName = document.getElementById("client-name");
const conversationStatus = document.getElementById("conversation-status");

const assignedCount = document.getElementById("assigned-count");
const waitingCount = document.getElementById("waiting-count");
const resolvedCount = document.getElementById("resolved-count");

let selectedConversation = false;


// INITIAL DASHBOARD COUNTS

assignedCount.textContent = "1";
waitingCount.textContent = "1";
resolvedCount.textContent = "0";


// OPEN CONVERSATION

conversationItem.addEventListener("click", function () {

    selectedConversation = true;

    clientName.textContent = "Sample Client";
    conversationStatus.textContent = "Pending response";

    chatMessages.innerHTML = "";

    const welcomeMessage = document.createElement("div");

    welcomeMessage.classList.add("rep-received-message");

    welcomeMessage.textContent = "Hello, I need help with my report.";

    chatMessages.appendChild(welcomeMessage);

    chatInput.disabled = false;
    sendButton.disabled = false;

    conversationItem.style.background = "#e5efff";

});


// SEND REPLY

chatForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const message = chatInput.value.trim();

    if (message === "" || !selectedConversation) {
        return;
    }

    const messageElement = document.createElement("div");
    const timeElement = document.createElement("small");

    const currentTime = new Date();

    timeElement.textContent = currentTime.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit"
    });

    messageElement.classList.add("rep-sent-message");

    messageElement.textContent = message;

    messageElement.appendChild(timeElement);

    chatMessages.appendChild(messageElement);

    chatInput.value = "";

    chatMessages.scrollTop = chatMessages.scrollHeight;

    conversationStatus.textContent = "Awaiting client response";

});