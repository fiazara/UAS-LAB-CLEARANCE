/*
 * LAB CLEARANCE SYSTEM - FRONTEND
 * API contract disesuaikan dengan backend Orang 2.
 *
 * Jika frontend diakses melalui NGINX:
 * gunakan /api
 *
 * Jika frontend dijalankan terpisah dari laptop backend:
 * ganti menjadi http://IP-LAPTOP-BACKEND:5000/api
 */
const API_BASE = "/api";

const applicationsBody = document.getElementById("applications-body");
const adminBody = document.getElementById("admin-body");
const applicationForm = document.getElementById("application-form");

let applications = [];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}

function getStatusClass(status) {
    if (status === "Approved") return "status-approved";
    if (status === "Rejected") return "status-rejected";
    return "status-pending";
}

function renderApplications() {
    document.getElementById("total-count").textContent = applications.length;
    document.getElementById("pending-count").textContent =
        applications.filter(item => item.status === "Pending").length;
    document.getElementById("approved-count").textContent =
        applications.filter(item => item.status === "Approved").length;
    document.getElementById("rejected-count").textContent =
        applications.filter(item => item.status === "Rejected").length;

    if (applications.length === 0) {
        applicationsBody.innerHTML =
            '<tr><td colspan="5" class="empty-state">Belum ada pengajuan.</td></tr>';

        adminBody.innerHTML =
            '<tr><td colspan="5" class="empty-state">Belum ada pengajuan.</td></tr>';
        return;
    }

    applicationsBody.innerHTML = applications.map(item => `
        <tr>
            <td>
                <span class="person-name">${escapeHTML(item.name)}</span>
                <span class="sub-text">${escapeHTML(item.nim)}</span>
            </td>
            <td>${escapeHTML(item.study_program)}</td>
            <td>${escapeHTML(item.laboratory)}</td>
            <td>${escapeHTML(item.purpose)}</td>
            <td>
                <span class="status ${getStatusClass(item.status)}">
                    ${escapeHTML(item.status || "Pending")}
                </span>
            </td>
        </tr>
    `).join("");

    adminBody.innerHTML = applications.map(item => `
        <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>${escapeHTML(item.nim)}</td>
            <td>${escapeHTML(item.laboratory)}</td>
            <td>
                <span class="status ${getStatusClass(item.status)}">
                    ${escapeHTML(item.status || "Pending")}
                </span>
            </td>
            <td>
                <button class="action-button approve-button"
                    data-action="approve" data-id="${escapeHTML(item.id)}">
                    Approve
                </button>
                <button class="action-button reject-button"
                    data-action="reject" data-id="${escapeHTML(item.id)}">
                    Reject
                </button>
                <button class="action-button delete-button"
                    data-action="delete" data-id="${escapeHTML(item.id)}">
                    Delete
                </button>
            </td>
        </tr>
    `).join("");
}

async function loadApplications() {
    const connectionMessage = document.getElementById("connection-message");

    try {
        connectionMessage.textContent = "Mengambil data dari backend...";

        const response = await fetch(`${API_BASE}/applications`);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        // Mendukung respons berupa array langsung atau objek { applications: [...] }
        applications = Array.isArray(data) ? data : (data.applications || []);

        renderApplications();
        connectionMessage.textContent = "Terhubung dengan backend.";
    } catch (error) {
        connectionMessage.textContent =
            "Backend belum dapat dihubungi. Periksa koneksi dan alamat API.";

        applicationsBody.innerHTML =
            '<tr><td colspan="5" class="empty-state">Data belum dapat dimuat. Backend mungkin belum berjalan.</td></tr>';

        adminBody.innerHTML =
            '<tr><td colspan="5" class="empty-state">Menunggu koneksi backend.</td></tr>';

        console.error("Gagal mengambil pengajuan:", error);
    }
}

applicationForm.addEventListener("submit", async event => {
    event.preventDefault();

    const submitButton = document.getElementById("submit-button");
    const formMessage = document.getElementById("form-message");

    const applicationData = {
        name: document.getElementById("name").value.trim(),
        nim: document.getElementById("nim").value.trim(),
        study_program: document.getElementById("study_program").value.trim(),
        laboratory: document.getElementById("laboratory").value.trim(),
        purpose: document.getElementById("purpose").value.trim()
    };

    if (Object.values(applicationData).some(value => !value)) {
        formMessage.textContent = "Semua kolom wajib diisi.";
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Mengirim...";

    try {
        const response = await fetch(`${API_BASE}/applications`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(applicationData)
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        applicationForm.reset();
        formMessage.textContent = "Pengajuan berhasil dikirim.";
        showToast("Pengajuan berhasil dikirim!");

        await loadApplications();
    } catch (error) {
        formMessage.textContent =
            "Pengajuan gagal dikirim. Pastikan backend sudah berjalan.";
        console.error("Gagal mengirim pengajuan:", error);
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Kirim Pengajuan";
    }
});

async function updateStatus(id, status) {
    try {
        const response = await fetch(`${API_BASE}/applications/${encodeURIComponent(id)}/status`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ status })
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        showToast(`Pengajuan berhasil diubah menjadi ${status}.`);
        await loadApplications();
    } catch (error) {
        showToast("Gagal mengubah status pengajuan.");
        console.error("Gagal mengubah status:", error);
    }
}

async function deleteApplication(id) {
    const confirmed = confirm("Yakin ingin menghapus pengajuan ini?");

    if (!confirmed) return;

    try {
        const response = await fetch(
            `${API_BASE}/applications/${encodeURIComponent(id)}`,
            { method: "DELETE" }
        );

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        showToast("Pengajuan berhasil dihapus.");
        await loadApplications();
    } catch (error) {
        showToast("Gagal menghapus pengajuan.");
        console.error("Gagal menghapus:", error);
    }
}

adminBody.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "approve") {
        updateStatus(id, "Approved");
    } else if (action === "reject") {
        updateStatus(id, "Rejected");
    } else if (action === "delete") {
        deleteApplication(id);
    }
});

document.getElementById("refresh-button").addEventListener("click", loadApplications);

// Muat data saat halaman pertama kali dibuka.
loadApplications();
