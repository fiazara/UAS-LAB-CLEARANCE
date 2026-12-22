
/*
 * LAB CLEARANCE SYSTEM - FRONTEND
 * Integrasi dengan Backend Orang 2
 *
 * Backend:
 * http://192.168.0.158:8081
 *
 * API:
 * GET    /api/clearance
 * POST   /api/clearance
 * PUT    /api/clearance/{id}
 */

const API_BASE = "http://192.168.0.158:8081/api/clearance";

const applicationsBody = document.getElementById("applications-body");
const adminBody = document.getElementById("admin-body");
const applicationForm = document.getElementById("application-form");

let applications = [];

// Mengamankan teks sebelum ditampilkan ke HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Menampilkan notifikasi
function showToast(message) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}

// Menentukan warna status
function getStatusClass(status) {
    if (status === "Approved") return "status-approved";
    if (status === "Rejected") return "status-rejected";

    return "status-pending";
}

// Menampilkan data pengajuan
function renderApplications() {

    document.getElementById("total-count").textContent =
        applications.length;

    document.getElementById("pending-count").textContent =
        applications.filter(item =>
            item.status === "Menunggu Verifikasi"
        ).length;

    document.getElementById("approved-count").textContent =
        applications.filter(item =>
            item.status === "Approved"
        ).length;

    document.getElementById("rejected-count").textContent =
        applications.filter(item =>
            item.status === "Rejected"
        ).length;

    if (applications.length === 0) {

        applicationsBody.innerHTML =
            '<tr><td colspan="5" class="empty-state">Belum ada pengajuan.</td></tr>';

        adminBody.innerHTML =
            '<tr><td colspan="5" class="empty-state">Belum ada pengajuan.</td></tr>';

        return;
    }

    // Tabel pengajuan mahasiswa
    applicationsBody.innerHTML = applications.map(item => `
        <tr>
            <td>
                <span class="person-name">
                    ${escapeHTML(item.nama)}
                </span>

                <span class="sub-text">
                    ${escapeHTML(item.nim)}
                </span>
            </td>

            <td>${escapeHTML(item.study_program)}</td>

            <td>${escapeHTML(item.laboratory)}</td>

            <td>${escapeHTML(item.keperluan)}</td>

            <td>
                <span class="status ${getStatusClass(item.status)}">
                    ${escapeHTML(item.status || "Menunggu Verifikasi")}
                </span>
            </td>
        </tr>
    `).join("");

    // Tabel admin
    adminBody.innerHTML = applications.map(item => `
        <tr>
            <td>${escapeHTML(item.nama)}</td>

            <td>${escapeHTML(item.nim)}</td>

            <td>${escapeHTML(item.laboratory)}</td>

            <td>
                <span class="status ${getStatusClass(item.status)}">
                    ${escapeHTML(item.status || "Menunggu Verifikasi")}
                </span>
            </td>

            <td>
                <button
                    class="action-button approve-button"
                    data-action="approve"
                    data-id="${escapeHTML(item.id)}">
                    Approve
                </button>

                <button
                    class="action-button reject-button"
                    data-action="reject"
                    data-id="${escapeHTML(item.id)}">
                    Reject
                </button>
            </td>
        </tr>
    `).join("");
}

// Mengambil data dari backend
async function loadApplications() {

    const connectionMessage =
        document.getElementById("connection-message");

    try {

        connectionMessage.textContent =
            "Mengambil data dari backend...";

        const response = await fetch(API_BASE);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        applications = Array.isArray(data)
            ? data
            : [];

        renderApplications();

        connectionMessage.textContent =
            "Terhubung dengan backend.";

    } catch (error) {

        connectionMessage.textContent =
            "Backend belum dapat dihubungi. Periksa koneksi API dan CORS.";

        applicationsBody.innerHTML =
            '<tr><td colspan="5" class="empty-state">Data gagal dimuat.</td></tr>';

        adminBody.innerHTML =
            '<tr><td colspan="5" class="empty-state">Menunggu koneksi backend.</td></tr>';

        console.error("Gagal mengambil pengajuan:", error);
    }
}

// Mengirim pengajuan mahasiswa
applicationForm.addEventListener("submit", async event => {

    event.preventDefault();

    const submitButton =
        document.getElementById("submit-button");

    const formMessage =
        document.getElementById("form-message");

    // Format JSON sesuai backend
    const applicationData = {

        nama: document.getElementById("name").value.trim(),

        nim: document.getElementById("nim").value.trim(),

        study_program: document.getElementById("study_program").value.trim(),

        laboratory: document.getElementById("laboratory").value.trim(),

        keperluan: document.getElementById("purpose").value.trim()

    };

    if (Object.values(applicationData).some(value => !value)) {

        formMessage.textContent =
            "Semua kolom wajib diisi.";

        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Mengirim...";

    try {

        const response = await fetch(API_BASE, {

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

        formMessage.textContent =
            "Pengajuan berhasil dikirim.";

        showToast("Pengajuan berhasil dikirim!");

        await loadApplications();

    } catch (error) {

        formMessage.textContent =
            "Pengajuan gagal dikirim. Periksa koneksi backend.";

        console.error("Gagal mengirim pengajuan:", error);

    } finally {

        submitButton.disabled = false;

        submitButton.textContent =
            "Kirim Pengajuan";
    }
});

// Mengubah status pengajuan
async function updateStatus(id, status) {

    try {

        const response = await fetch(
            `${API_BASE}/${encodeURIComponent(id)}`,
            {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({ status })
            }
        );

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        showToast(
            `Status berhasil diubah menjadi ${status}.`
        );

        await loadApplications();

    } catch (error) {

        showToast(
            "Gagal mengubah status pengajuan."
        );

        console.error("Gagal mengubah status:", error);
    }
}

// Tombol approve dan reject
adminBody.addEventListener("click", event => {

    const button = event.target.closest(
        "button[data-action]"
    );

    if (!button) return;

    const id = button.dataset.id;

    const action = button.dataset.action;

    if (action === "approve") {

        updateStatus(id, "Approved");

    } else if (action === "reject") {

        updateStatus(id, "Rejected");

    }
});

// Tombol refresh
document.getElementById("refresh-button")
    .addEventListener("click", loadApplications);

// Memuat data saat halaman pertama kali dibuka
loadApplications();
