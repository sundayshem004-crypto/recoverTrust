const loginForm = document.getElementById("login-form");

const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const loginMessage = document.getElementById("login-message");

function getLoginLanguage() {
    const language =
        localStorage.getItem("recovertrust-language") || "es";

    return translations[language] || translations.es;
}

function getLoginError(message, status, t) {

    const error = (message || "").toLowerCase();

    if (
        status === 401 ||
        error.includes("invalid credentials") ||
        error.includes("incorrect password") ||
        error.includes("wrong password") ||
        error.includes("user not found") ||
        error.includes("email or password") ||
        error.includes("invalid email") ||
        error.includes("contraseña incorrecta")
    ) {
        return t.loginInvalidCredentials;
    }

    if (
        status >= 500 ||
        error.includes("server error") ||
        error.includes("internal server")
    ) {
        return t.loginServerError;
    }

    return t.loginServerError;
}

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const t = getLoginLanguage();

    loginMessage.textContent = "";
    loginMessage.style.color = "red";

    // Check email
    if (loginEmail.value.trim() === "") {
        loginMessage.textContent = t.loginEmailRequired;
        return;
    }

    // Validate email format
    if (loginEmail.validity.typeMismatch) {
        loginMessage.textContent = t.loginEmailInvalid;
        return;
    }

    // Check password
    if (loginPassword.value.trim() === "") {
        loginMessage.textContent = t.loginPasswordRequired;
        return;
    }

    try {

        loginMessage.style.color = "blue";
        loginMessage.textContent = t.loginLoading;

        const response = await fetch(
            "https://recovertrust-production.up.railway.app/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: loginEmail.value.trim(),
                    password: loginPassword.value
                })
            }
        );

        const data = await response.json();

        console.log("Logged-in user:", data.user);

        if (!response.ok) {
            throw {
                status: response.status,
                message: data.message
            };
        }

        // Clear previous admin session
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminUser");

        // Save authentication
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        loginMessage.style.color = "green";
        loginMessage.textContent = t.loginSuccess;

        // Redirect based on role
        if (data.user.role === "admin") {

            localStorage.setItem("adminToken", data.token);
            localStorage.setItem("adminUser", JSON.stringify(data.user));

            window.location.href = "admin.html";

        } else if (data.user.role === "representative") {

            window.location.href = "representative-dashboard.html";

        } else {

            window.location.href = "dashboard.html";

        }

    } catch (error) {

        const t = getLoginLanguage();

        loginMessage.style.color = "red";

        if (error.status) {

            loginMessage.textContent = getLoginError(
                error.message,
                error.status,
                t
            );

        } else {

            loginMessage.textContent = t.loginNetworkError;

            console.error("Login error:", error);
        }

    }

});


// Clear previous error when user starts typing
loginForm.addEventListener("input", function() {
    loginMessage.textContent = "";
});