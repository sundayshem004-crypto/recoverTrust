const loginForm = document.getElementById("login-form");

const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const loginMessage = document.getElementById("login-message");

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    loginMessage.textContent = "";
    loginMessage.style.color = "red";

    // Check email
    if (loginEmail.value.trim() === "") {
        loginMessage.textContent = "Por favor, introduce tu correo electrónico.";
        return;
    }

    // Validate email format
    if (loginEmail.validity.typeMismatch) {
        loginMessage.textContent = "Introduce un correo electrónico válido.";
        return;
    }

    // Check password
    if (loginPassword.value.trim() === "") {
        loginMessage.textContent = "Por favor, introduce tu contraseña.";
        return;
    }

    try {

        loginMessage.style.color = "blue";
        loginMessage.textContent = "Iniciando sesión...";

        const response = await fetch("https://recovertrust-production.up.railway.app/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: loginEmail.value.trim(),
                password: loginPassword.value
            })
        });

        const data = await response.json();
        console.log("Logged-in user:", data.user);

        if (!response.ok) {
            throw new Error(data.message || "Error al iniciar sesión");
        }

       // Clear previous admin session
         localStorage.removeItem("adminToken");
         localStorage.removeItem("adminUser");

         // Save authentication
         localStorage.setItem("token", data.token);
         localStorage.setItem("user", JSON.stringify(data.user));

         loginMessage.style.color = "green";
         loginMessage.textContent = "¡Inicio de sesión exitoso!";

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

        loginMessage.style.color = "red";
        loginMessage.textContent = error.message;

    }

});


// Clear previous error when user starts typing
loginForm.addEventListener("input", function() {
    loginMessage.textContent = "";
});