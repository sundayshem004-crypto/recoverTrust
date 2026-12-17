const adminLoginForm = document.getElementById("admin-login-form");
const adminLoginMessage = document.getElementById("admin-login-message");

adminLoginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("admin-email").value.trim();
    const password = document.getElementById("admin-password").value;

    adminLoginMessage.textContent = "Signing in...";

    try {
        const response = await fetch("http://localhost:3000/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            adminLoginMessage.textContent = data.message || "Login failed.";
            return;
        }

        if (data.user.role !== "admin") {
            adminLoginMessage.textContent = "Access denied. Administrators only.";
            return;
        }

        localStorage.setItem("adminToken", data.token);
        localStorage.setItem("adminUser", JSON.stringify(data.user));

        window.location.href = "admin.html";

    } catch (error) {
        console.error("Admin login error:", error);
        adminLoginMessage.textContent = "Unable to connect to the server.";
    }
});