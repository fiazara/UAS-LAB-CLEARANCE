# Lab Clearance System: Surat Bebas Laboratorium Mahasiswa

Tugas Besar UAS Cloud Computing & Containerization.

## Anggota Kelompok

| No | Nama | NIM | Peran |
|---|---|---|---|
| 1 | Anindya Utari | 10102330157 | Backend |
| 2 | Katan Raharja | 101012300394 | Frontend |
| 3 | Qonia Rahmadani | 101012330037 | Docker / Nginx / k6 |
| 4 | Alifia Azzahra | 101012330177 | Jenkins CI/CD |

## Topik Studi Kasus

**Surat Bebas Laboratorium Mahasiswa** (topik nomor 1).

Mahasiswa mengajukan surat dengan data nama, NIM, program studi, laboratorium, dan keperluan. Admin/laboran lalu memverifikasi pengajuan tersebut.

Alur status: `Menunggu Verifikasi` → `Approved` / `Rejected`

## Teknologi

- Backend: Python 3.11, Flask, Gunicorn (2 worker)
- Database: SQLite di Docker Named Volume
- Frontend: HTML, CSS, JavaScript
- Infrastruktur: Docker Compose, Nginx, Grafana k6
- CI/CD: Jenkins, GitHub Webhook, Docker Compose

## Arsitektur Jaringan dan Volume

![Diagram arsitektur](docs/images/arsitektur.png)

- Hanya Nginx yang membuka port ke host (`8081:80`).
- Ketiga backend hanya bisa diakses lewat `lab-network` (port 5000).
- Ketiga backend memakai volume yang sama, `clearance_data`.

## Daftar Endpoint API

Base URL: `http://localhost:8081`

| Method | Endpoint | Fungsi | Status |
|---|---|---|---|
| GET | `/health` | Cek kondisi backend | 200 |
| GET | `/api/clearance` | Ambil semua pengajuan | 200 |
| POST | `/api/clearance` | Buat pengajuan baru | 400 jika field kosong |
| PUT | _[cek di app.py]_ | Ubah status (Approve/Reject) | _[cek di app.py]_ |
| DELETE | _[cek di app.py]_ | Hapus pengajuan | _[cek di app.py]_ |

Contoh body `POST /api/clearance` (semua field wajib):

```json
{
  "nama": "Mahasiswa Uji",
  "nim": "UAS-TEST-001",
  "study_program": "S1 Teknik Telekomunikasi",
  "laboratory": "DSP",
  "keperluan": "Bebas laboratorium"
}
```

### Bukti Pengujian API

**Health check**

<img src="docs/images/api-health.png" alt="Health check" width="600">

**GET data pengajuan**

![GET](docs/images/api-get.png)

**POST pengajuan baru**

![POST](docs/images/api-post.png)

**Status `Approved` tersimpan di database**

![Status di database](docs/images/api-status-db.png)

**Validasi input (HTTP 400)**

![Validasi](docs/images/api-validasi.png)

## Panduan Instalasi Lokal

Prasyarat: Git dan Docker Desktop (sudah termasuk Docker Compose).

```bash
git clone https://github.com/fiazara/UAS-LAB-CLEARANCE.git
cd UAS-LAB-CLEARANCE
docker compose up -d --build
docker compose ps
```

Cek backend di <http://localhost:8081/health>. Hasil yang diharapkan: `{"status":"healthy"}`.

Menghentikan aplikasi:

```bash
docker compose down
```

> Jangan pakai `docker compose down -v` jika data ingin dipertahankan, karena volume ikut terhapus.

![Container berjalan](docs/images/compose-ps.png)

## Tampilan Frontend

**Dashboard**

![Dashboard](docs/images/fe-dashboard.jpeg)

**Formulir pengajuan**

![Formulir](docs/images/fe-form.jpeg)

**Notifikasi berhasil**

<img src="docs/images/fe-notifikasi.jpeg" alt="Notifikasi" width="287">

**Daftar pengajuan**

![Daftar pengajuan](docs/images/fe-daftar.jpeg)

**Panel admin**

![Panel admin](docs/images/fe-admin.jpeg)

**Hasil pembaruan status**

![Pembaruan status](docs/images/fe-status.jpeg)

## Load Balancing (Round Robin)

Header `X-Handled-By` menunjukkan alamat backend yang melayani tiap request. Pada pengujian, request bergiliran ke tiga alamat berbeda.

```powershell
1..9 | ForEach-Object {
    $r = Invoke-WebRequest http://localhost:8081/health -UseBasicParsing
    "$_ : $($r.Headers['X-Handled-By'])"
}
```

![Round robin](docs/images/round-robin.png)

## Persistensi Data (Named Volume)

![Daftar network](docs/images/network-ls.png)

![Daftar volume](docs/images/volume-ls.png)

**Data terbaca dari semua replika**

![Antar replika](docs/images/data-antar-replica.png)

**Data tetap ada setelah container `backend1` dihapus dan dibuat ulang**

![Persistence](docs/images/data-persistence.png)

**Pembacaan data uji persistensi lewat API**

<img src="docs/images/volume-test.png" alt="Uji volume" width="700">

## Hasil Benchmark Grafana k6

Skenario: maksimal 30 Virtual Users, 3 stage, durasi 1 menit (`tests/stress_test.js`).

| Metrik | 1 Replika | 2 Replika | 3 Replika |
|---|---:|---:|---:|
| Total request | 870 | 870 | 870 |
| Throughput (RPS) | 14,29 | 14,43 | 14,44 |
| Latency rata-rata | 7,65 ms | 2,95 ms | 3,50 ms |
| Latency median | 2,82 ms | 2,39 ms | 2,86 ms |
| Latency p(90) | 5,69 ms | 4,93 ms | 5,70 ms |
| Latency p(95) | 7,39 ms | 6,56 ms | 7,63 ms |
| Latency maksimum | 653,93 ms | 18,39 ms | 29,53 ms |
| Error rate | 0,00% | 0,00% | 0,00% |

### Analisis

- Semua skenario lolos target: p(95) < 300 ms dan error rate < 1%.
- Throughput hampir sama (sekitar 14 RPS). Durasi tiap iterasi sekitar 1 detik, sehingga jumlah request dibatasi oleh jumlah Virtual Users, bukan kapasitas backend.
- Median dan p(95) berdekatan di ketiga skenario. Pada beban ini satu replika sudah cukup, sehingga penambahan replika belum menunjukkan peningkatan yang jelas.
- Rata-rata dan maksimum pada 1 replika lebih tinggi, dengan maksimum 653,93 ms. Median yang tetap rendah menunjukkan lonjakan itu hanya terjadi pada sebagian kecil request.

**1 replika**

<img src="docs/images/k6-1-replica.png" alt="k6 1 replika" width="600">

**2 replika**

<img src="docs/images/k6-2-replica.png" alt="k6 2 replika" width="600">

**3 replika**

<img src="docs/images/k6-3-replica.png" alt="k6 3 replika" width="600">

## CI/CD Jenkins

Jenkins digunakan sebagai Continuous Integration dan Continuous Deployment (CI/CD) untuk mengotomatisasi proses pengambilan source code, pembangunan Docker image, deployment aplikasi, health check, dan pengujian performa.

### 1. Konfigurasi Jenkins

| Komponen | Konfigurasi |
|---|---|
| CI/CD Server | Jenkins |
| Job Name | `Lab-Clearance-CI-CD` |
| Repository | `https://github.com/fiazara/UAS-LAB-CLEARANCE.git` |
| Branch | `main` |
| Authentication | GitHub Personal Access Token (PAT) |
| Trigger | GitHub Webhook |
| Containerization | Docker |
| Deployment | Docker Compose |
| Health Check | `http://localhost:8081/health` |
| Performance Test | Grafana k6 |

### 2. Pipeline Stages

Pipeline Jenkins memiliki enam tahapan utama:

| No | Stage | Fungsi |
|---|---|---|
| 1 | Checkout | Mengambil source code terbaru dari repository GitHub. |
| 2 | Docker Diagnostic | Memeriksa Docker CLI, Docker Compose, dan koneksi Docker. |
| 3 | Build | Membangun Docker image aplikasi. |
| 4 | Deploy | Menjalankan aplikasi menggunakan Docker Compose. |
| 5 | Health Check | Memastikan backend memberikan respons HTTP 200. |
| 6 | Stress Test | Menguji performa aplikasi menggunakan Grafana k6. |

### 3. Alur CI/CD

1. Developer melakukan perubahan pada source code.
2. Developer mengirimkan perubahan ke repository GitHub menggunakan `git push`.
3. GitHub mengirimkan event push melalui webhook ke Jenkins.
4. Jenkins menerima notifikasi dan menjalankan pipeline secara otomatis.
5. Jenkins mengambil source code melalui tahap Checkout.
6. Jenkins melakukan pemeriksaan Docker dan Docker Compose.
7. Jenkins membangun Docker image melalui tahap Build.
8. Jenkins menjalankan aplikasi melalui tahap Deploy.
9. Jenkins memeriksa kondisi backend melalui Health Check.
10. Jenkins menjalankan pengujian performa menggunakan Grafana k6.

### 4. Hasil Pengujian Pipeline

Pada Build #15, seluruh tahapan pipeline berhasil dijalankan dengan status **SUCCESS**.

| Stage | Hasil |
|---|---|
| Checkout | SUCCESS |
| Docker Diagnostic | SUCCESS |
| Build | SUCCESS |
| Deploy | SUCCESS |
| Health Check | SUCCESS |
| Stress Test | SUCCESS |

### 5. Hasil Stress Test dari Jenkins

Pengujian menggunakan Grafana k6 dengan skenario maksimal 30 Virtual Users selama 1 menit.

| Metrik | Hasil |
|---|---:|
| Total HTTP Requests | 870 |
| Throughput | 14,34 req/s |
| Virtual Users Maksimum | 30 |
| Rata-rata Response Time | 10,28 ms |
| Median Response Time | 10,36 ms |
| P95 Response Time | 14,71 ms |
| Maximum Response Time | 49,29 ms |
| Failed Requests | 0,00% |
| Checks Passed | 100% |

### 6. Analisis Hasil Jenkins

- Seluruh tahapan pipeline berhasil dijalankan tanpa kegagalan.
- Health check memberikan respons `{"status":"healthy"}`.
- Seluruh 870 HTTP request berhasil diproses.
- Tidak ditemukan HTTP request yang gagal (0,00%).
- Seluruh checks berhasil dengan persentase 100%.
- Response time P95 sebesar 14,71 ms, masih di bawah target 300 ms.
- Error rate sebesar 0,00%, memenuhi target di bawah 1%.

Hasil tersebut menunjukkan bahwa aplikasi berhasil dibangun, dijalankan, diperiksa kesehatannya, dan diuji performanya melalui pipeline Jenkins.

### 7. Integrasi GitHub Webhook

GitHub Webhook digunakan untuk menghubungkan repository GitHub dengan Jenkins sehingga perubahan kode dapat memicu proses CI/CD.

Konfigurasi trigger Jenkins:

`GitHub hook trigger for GITScm polling`

Konfigurasi webhook GitHub:

| Pengaturan | Nilai |
|---|---|
| Payload URL | `https://<ngrok-domain>/github-webhook/` |
| Content type | `application/json` |
| Event | Just the push event |
| Active | Enabled |

Ngrok digunakan sebagai tunnel agar GitHub dapat mengakses Jenkins yang berjalan secara lokal pada komputer.

**Catatan:** Pengujian otomatisasi webhook harus dibuktikan melalui push yang berhasil, pengiriman webhook yang diterima Jenkins, dan munculnya build baru tanpa menekan tombol Build Now secara manual.

### 8. Kesimpulan CI/CD

Implementasi Jenkins CI/CD membantu mengotomatisasi proses integrasi dan deployment aplikasi Lab Clearance. Pipeline menjalankan tahapan checkout, pemeriksaan Docker, build, deploy, health check, dan stress test.

Berdasarkan hasil Build #15, seluruh tahapan pipeline berhasil dijalankan dengan status SUCCESS. Dengan integrasi GitHub Webhook, proses CI/CD dapat dipicu secara otomatis setiap kali terdapat perubahan kode yang dikirim ke repository melalui Git push, setelah pengujian webhook berhasil diverifikasi.
Testing automatic Jenkins CI/CD pipeline.

Testing automatic Jenkins CI/CD pipeline.
