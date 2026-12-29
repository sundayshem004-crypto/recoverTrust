

const menuBar = document.getElementById("menu-bar");
const navLinks = document.getElementById("nav-links");
const menuIcon = document.querySelector("i");

menuBar.addEventListener('click',function(){
    navLinks.classList.toggle("active")
    if(navLinks.classList.contains("active")){
        menuIcon.classList.replace("fa-bars" , "fa-xmark")
    }else{
        menuIcon.classList.replace("fa-xmark" , "fa-bars")
    }
})

const reportForm = document.getElementById("report-form");
const amountInput = document.getElementById("input-amount");
const formMessage = document.getElementById("form-message");
const reviewSection = document.getElementById("review-section");
const editReport = document.getElementById("edit-report");
const confirmReport = document.getElementById("confirm-report");
const successMessage = document.getElementById("success-message");
const evidence = document.getElementById("evidence");
const imagePreview = document.getElementById("image-preview");
const reviewEvidence = document.getElementById("review-evidence")
const reviewDetails = document.getElementById("review-details");
const scamCategory = document.getElementById("scam-category");
const currency = document.getElementById("currency");
const platform = document.getElementById("platform");
const description = document.getElementById("incident-description");




reportForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const amount = Number(amountInput.value);

    // Clear previous message
    formMessage.textContent = ""; 

    if (Number.isNaN(amount) || amount <= 0) {

        formMessage.textContent = "Por favor, introduce una cantidad válida.";
        formMessage.style.color = "red";

        return;
    }

    formMessage.textContent = "¡La cantidad es válida!";
    formMessage.style.color = "green";



// Display report details
reviewDetails.innerHTML = "";

const details = [
    ["Tipo de estafa", scamCategory.selectedOptions[0].textContent],
    ["Cantidad perdida", amountInput.value],
    ["Moneda", currency.selectedOptions[0].textContent],
    ["Plataforma", platform.value],
    ["Descripción", description.value]
];

details.forEach(([label, value]) => {

    const paragraph = document.createElement("p");
    const strong = document.createElement("strong");

    strong.textContent = label + ": ";
    paragraph.append(strong, document.createTextNode(value));

    reviewDetails.appendChild(paragraph);
});

// Display uploaded evidence
reviewEvidence.innerHTML = "";

files.forEach(file => {

    if (file.type.startsWith("image/")) {
        const image = document.createElement("img");
        const imageURL = URL.createObjectURL(file);

        image.src = imageURL;
        image.alt = file.name;
        image.dataset.objectUrl = imageURL;

        reviewEvidence.appendChild(image);

    } else if (file.type === "application/pdf") {

    const pdfCard = document.createElement("div");
    const pdfIcon = document.createElement("span");
    const pdfDetails = document.createElement("div");
    const pdfName = document.createElement("p");
    const pdfType = document.createElement("small");

    pdfIcon.textContent = "📕";
    pdfName.textContent = file.name;
    pdfType.textContent = "Documento PDF";

    pdfCard.classList.add("pdf-card");
    pdfDetails.classList.add("pdf-details");

    pdfDetails.append(pdfName, pdfType);
    pdfCard.append(pdfIcon, pdfDetails);

    reviewEvidence.appendChild(pdfCard);
}
});

    reportForm.style.display = "none"
    reviewSection.style.display = "block"

 
});

editReport.addEventListener('click',function(){

    reviewSection.style.display = "none"
    reportForm.style.display = "block"
})


   confirmReport.addEventListener("click", async function() {
console.log("CONFIRM BUTTON CLICKED");
    const token = localStorage.getItem("token");

   if (!token) {
    const t = translations[
        localStorage.getItem("recovertrust-language") || "es"
    ];

    successMessage.textContent = t.reportLoginRequired;
    successMessage.style.display = "block";
    return;
}

    confirmReport.disabled = true;

    try {
        const formData = new FormData();

        formData.append("scamCategory", scamCategory.value);
        formData.append("amount", amountInput.value);
        formData.append("currency", currency.value);
        formData.append("platform", platform.value);
        formData.append("description", description.value);

        files.forEach(file => {
            formData.append("evidence", file);
        });
        console.log("Files being uploaded:", files);

      const response = await fetch("https://recovertrust-production.up.railway.app/reports", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`
            },
            body: formData
        });

      const responseText = await response.text();

      console.log("Response status:", response.status);
      console.log("Response from server:", responseText);

      let data;

try {
    data = JSON.parse(responseText);
} catch (error) {
    console.error("Invalid server response:", responseText);
    throw new Error("Server response is not valid JSON. Check the console.");
}

        if (!response.ok) {
            throw new Error(data.message || "No se pudo enviar el informe.");
        }

        // Release temporary image URLs
        const images = document.querySelectorAll(
            "#image-preview img, #review-evidence img"
        );

        images.forEach(image => {
            URL.revokeObjectURL(image.src);
        });

        // Clear evidence and previews
        files.length = 0;
        imagePreview.innerHTML = "";
        reviewDetails.innerHTML = "";
        reviewEvidence.innerHTML = "";

        // Hide review section
        reviewSection.style.display = "none";

        // Display success message
       const t = translations[
       localStorage.getItem("recovertrust-language") || "es"
           ];

      successMessage.textContent = t.reportSuccess;
        successMessage.style.display = "block";

        document.getElementById("dashboard-after-submit")?.remove();

        const dashboardButton = document.createElement("a");

        dashboardButton.id = "dashboard-after-submit";
        dashboardButton.href = "dashboard.html";
        dashboardButton.textContent = t.reportDashboardButton;
        dashboardButton.className = "btn";

successMessage.insertAdjacentElement("afterend", dashboardButton);
        // Reset form
        reportForm.reset();

    } catch (error) {
        console.error("Report submission error:", error);
        successMessage.textContent = error.message;

    } finally {
        confirmReport.disabled = false;
    }

});

let files = [];

evidence.addEventListener("change", function () {

    const selectedFiles = Array.from(evidence.files);

    const validFiles = selectedFiles.filter(file => {
        return file.type.startsWith("image/") ||
               file.type === "application/pdf";
    });

    const invalidFiles = selectedFiles.filter(file => {
        return !file.type.startsWith("image/") &&
               file.type !== "application/pdf";
    });

    if (invalidFiles.length > 0) {
        formMessage.textContent =
            "Solo se permiten imágenes y documentos PDF.";
    } else {
        formMessage.textContent = "";
    }

    files.push(...validFiles);

    displayFiles();

});


function displayFiles() {
    imagePreview.innerHTML = "";

    const dataTransfer = new DataTransfer();

    files.forEach((file, index) => {
        dataTransfer.items.add(file);

        const container = document.createElement("div");
        const removeBtn = document.createElement("button");

        if (file.type.startsWith("image/")) {
            const image = document.createElement("img");

            const imageURL = URL.createObjectURL(file);

            image.src = imageURL;
            image.alt = file.name;
            image.dataset.objectUrl = imageURL;

            container.appendChild(image);

        } else if (file.type === "application/pdf") {
            const pdfCard = document.createElement("div");
            const pdfIcon = document.createElement("span");
            const pdfDetails = document.createElement("div");
            const pdfName = document.createElement("p");
            const pdfType = document.createElement("small");

            pdfIcon.textContent = "📕";
            pdfName.textContent = file.name;
            pdfType.textContent = "Documento PDF";

            pdfCard.classList.add("pdf-card");
            pdfDetails.classList.add("pdf-details");

            pdfDetails.append(pdfName, pdfType);
            pdfCard.append(pdfIcon, pdfDetails);

            container.appendChild(pdfCard);
        }

        removeBtn.type = "button";
        removeBtn.textContent =
    translations[currentLanguage].reportRemoveImage;
        removeBtn.classList.add("remove-btn");

        removeBtn.addEventListener("click", () => {
            const image = container.querySelector("img");

            if (image) {
                URL.revokeObjectURL(image.dataset.objectUrl);
            }

            files.splice(index, 1);
            displayFiles();
        });

        container.appendChild(removeBtn);
        imagePreview.appendChild(container);
    });

    evidence.files = dataTransfer.files;
}


