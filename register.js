const registerForm = document.getElementById("register-form");

const fullName = document.getElementById("full-name");
const email = document.getElementById("email");
const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirm-password");
const registerMessage = document.getElementById("register-message");

registerForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    registerMessage.textContent = "";
    registerMessage.style.color = "red";

    if (fullName.value.trim() === "") {
        registerMessage.textContent = "Por favor, introduce tu nombre completo.";
        return;
    }

    if (email.value.trim() === "") {
        registerMessage.textContent = "Por favor, introduce tu correo electrónico.";
        return;
    }

    if (email.validity.typeMismatch) {
        registerMessage.textContent = "Introduce un correo electrónico válido.";
        return;
    }

    if (password.value.length < 8) {
        registerMessage.textContent = "La contraseña debe tener al menos 8 caracteres.";
        return;
    }

    if (password.value !== confirmPassword.value) {
        registerMessage.textContent = "Las contraseñas no coinciden.";
        return;
    }

  try {
    const response = await fetch("http://localhost:3000/register", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            fullName: fullName.value.trim(),
            email: email.value.trim(),
            password: password.value
        })
    });

    const data = await response.json();

    if (!response.ok) {
        registerMessage.textContent = data.message;
        registerMessage.style.color = "red";
        return;
    }
     
    if (!data.token || !data.user) {
    throw new Error("Registration completed but login details were not returned.");
}

localStorage.setItem("token", data.token);
localStorage.setItem("user", JSON.stringify(data.user));

registerMessage.textContent = "Registration successful. Redirecting...";
registerMessage.style.color = "green";

window.location.href = "dashboard.html";

} catch (error) {
    registerMessage.textContent = "Unable to connect to the server. Please try again.";
    registerMessage.style.color = "red";
}
});

registerForm.addEventListener("input", function() {
    registerMessage.textContent = "";
});