<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# 📊 RAB & Proposal Auditor Analyzer (AI-Powered)

Sebuah aplikasi cerdas berbasis **Artificial Intelligence (Google Gemini)** yang dirancang untuk menjadi asisten Auditor, Procurement Manager, atau Analis Keuangan. Aplikasi ini mampu membaca, mengevaluasi, dan mengaudit Rencana Anggaran Biaya (RAB) serta Proposal Proyek secara otomatis untuk mendeteksi *markup*, inefisiensi, biaya tersembunyi, dan *red flags*.

---

## ✨ Fitur Utama

- **📄 Smart Document Parsing:** Mendukung *drag & drop* untuk file PDF, Word (.docx), CSV, dan TXT. Teks akan diekstrak secara otomatis.
- **🪄 Auto-Format Table (AI):** Tidak perlu merapikan hasil *copy-paste* berantakan. Klik satu tombol, dan AI akan mengubah teks mentah menjadi baris tabel terstruktur (Item, Qty, Harga).
- **🌐 Web Search Grounding:** AI secara mandiri berselancar di internet (Tokopedia, Shopee, acuan cloud, dll) untuk melacak harga wajar pasar riil di Indonesia.
- **🚩 Markup & Fraud Detector:** Mendeteksi item dengan harga yang melambung jauh di atas harga pasar dan memberikan peringatan "*Red Flag*".
- **💡 Probing Questions Generator:** AI merumuskan daftar pertanyaan taktis yang bisa Anda ajukan kepada pembuat proposal saat negosiasi.
- **📈 Executive Dashboard:** Menyajikan metrik finansial, *Feasibility Score* (0-100), estimasi potensi penghematan dana, dan laporan Markdown yang siap di-print.

---

## 🏗️ Arsitektur Sistem & Alur Kerja

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend (React/Vite)
    participant B as Backend (Express.js)
    participant AI as Gemini AI & Web Search

    U->>F: Upload Dokumen / Input Teks Proposal
    F->>B: POST /api/parse-file (Buffer file)
    B-->>F: Return Ekstraksi Teks Mentah (Raw Text)
    
    alt Jika teks berantakan
        U->>F: Klik "Auto-Format AI"
        F->>B: POST /api/extract-table
        B->>AI: Parsing instruksi & teks
        AI-->>B: JSON Terstruktur (Item, Qty, Price)
        B-->>F: Render Tabel Dinamis (Kolom-kolom RAB)
    end

    U->>F: Klik "Run Financial Audit"
    F->>B: POST /api/audit (Kirim data RAB & Narasi)
    B->>AI: Analisis Mendalam & Web Search Grounding
    AI-->>B: Evaluasi Markup, Harga Wajar & Red Flags
    B->>B: Rekalkulasi Matematika Presisi (Total & Selisih)
    B-->>F: Return Hasil Audit Lengkap (JSON)
    F-->>U: Tampilkan Executive Dashboard
```

---

## 🚀 Panduan Instalasi (Run Locally)

**Prasyarat:**
- Node.js (Minimal v18+)
- Kunci API Google Gemini (Dapatkan di [Google AI Studio](https://aistudio.google.com/))

### 1. Kloning & Install Dependensi
```bash
# Clone repositori (jika belum)
git clone <url-repo-anda>
cd RAB-Auditor-Project-Proposal-Analyzer

# Install seluruh package frontend & backend
npm install
```

### 2. Konfigurasi Environment Variables
Ubah nama file `.env.local` atau buat file baru bernama `.env` di direktori utama, lalu tambahkan API Key Anda:
```env
GEMINI_API_KEY="AIzaSy..._Kunci_Rahasia_Anda"
```

### 3. Jalankan Server Development
Jalankan perintah berikut. Perintah ini akan memutar backend Express sekaligus frontend Vite (HMR):
```bash
npm run dev
```
Aplikasi bisa langsung diakses melalui browser di alamat: **`http://localhost:3000`** atau URL lokal yang tertera pada terminal.

---

## 🛠️ Teknologi yang Digunakan

**Frontend:**
- [React](https://reactjs.org/) & [Vite](https://vitejs.dev/)
- [Tailwind CSS](https://tailwindcss.com/) (Styling modern & responsif)
- [Lucide React](https://lucide.dev/) (Ikonografi)

**Backend:**
- [Express.js](https://expressjs.com/) (API & Endpoint routing)
- Multer (File uploader handler)
- [pdf-parse](https://www.npmjs.com/package/pdf-parse) & [mammoth](https://www.npmjs.com/package/mammoth) (Ekstraktor PDF dan Word Docx)

**Artificial Intelligence:**
- `@google/genai` (SDK Google Gemini AI)
- Model: `gemini-3.5-flash` dengan fitur *Google Search Tools (Grounding)* terintegrasi.

---

*Dikembangkan untuk efisiensi audit, transparansi finansial, dan penghematan biaya secara cerdas.*