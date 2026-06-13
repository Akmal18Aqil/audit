export interface ExampleTemplate {
  id: string;
  title: string;
  description: string;
  expectedStatus: "Ditolak / Berisiko Tinggi" | "Aman / Berisiko Rendah";
  proposalText: string;
  budgetTableText: string;
  customRules: string;
}

export const EXAMPLES: ExampleTemplate[] = [
  {
    id: "markup-tinggi",
    title: "Proposal Pembuatan Sistem Informasi Dinas Daerah (Mark-up Ekstrem)",
    description: "Contoh proposal birokrasi fiktif dengan penggelembungan biaya hardware, sewa server cloud yang tidak realistis, dan redundansi tim ahli.",
    expectedStatus: "Ditolak / Berisiko Tinggi",
    proposalText: `PROPOSAL PROYEK: DIGITALISASI & LAYANAN INTEGRASI SISTEM INFORMASI PELAYANAN DINAS (SISPEDIN)

Latar Belakang:
Dinas Kearsipan dan Layanan Terpadu memerlukan platform cloud-native modern untuk memproses surat dan izin daerah secara terpadu. Proyek ini akan diselesaikan dalam waktu singkat (1 bulan) menggunakan teknologi blockchain hybrid dan arsitektur microservices untuk menjamin keandalan 99.999%.

Solusi Teknis:
Kami akan mendeploy 12 arsitektur mikro berbasis Kubernetes pada infrastruktur khusus yang aman. Semua data akan direplikasi secara real-time ke 3 region global guna mengantisipasi bencana alam tingkat tinggi.

Profil Tim Pelaksana:
- 1 Project Director (Kualifikasi S3)
- 3 Senior Software Engineer (Pengalaman 10 tahun)
- 4 Database Administrator
- 2 AI & Blockchain Integration Specialist
- 2 UI/UX Designer Senior

Jadwal Pelaksanaan:
Proyek akan berlangsung selama 1 bulan kalender penuh termasuk uji coba, penyusunan laporan, dan serah terima dokumen.`,
    budgetTableText: `No | Nama Item Anggaran | Volume | Satuan | Harga Satuan (Rp) | Total Harga (Rp)
1 | Laptop Operasional Tim (Intel i9, RAM 64GB) | 10 | Unit | 55.000.000 | 550.000.000
2 | Sewa Cloud Server Enterprise (2 Core vCPU, 8GB RAM) | 12 | Bulan | 18.000.000 | 216.000.000
3 | Lisensi Database Enterprise DBMS (Proprietary) | 1 | Paket | 280.000.000 | 280.000.000
4 | Jasa Senior Blockchain Engineer | 1 | Bulan | 95.000.000 | 95.000.000
5 | Jasa Senior Fullstack Web Developer | 3 | Orang-Bulan | 45.000.000 | 135.000.000
6 | Project Director (S3 Ahli Tata Kelola) | 1 | Bulan | 80.000.000 | 80.000.000
7 | Biaya Jasa Penyusunan Laporan & Fotokopi Dokumen | 1 | Paket | 35.000.000 | 35.000.000
8 | Jasa UI/UX Designer | 2 | Orang-Bulan | 25.000.000 | 50.000.000`,
    customRules: `Daftar Batasan Anggaran Internal Kantor:
1. Harga laptop standar tim maksimal Rp 15.000.000 per unit.
2. Server cloud wajib menggunakan VPS lokal Indonesia dengan biaya wajar di bawah Rp 1.500.000 per bulan.
3. Database sebisa mungkin memakai open-source (PostgreSQL/MySQL) tanpa biaya lisensi database proprietary Rp 280 Juta kecuali ada alasan krusial mendesak.
4. Jasa pembuat website standard berkisar Rp 10.000.000 - Rp 25.000.000 per orang-bulan.`
  },
  {
    id: "anggaran-wajar",
    title: "Proposal Pembuatan E-Commerce UMKM Daerah (Harga Kompetitif & Logis)",
    description: "Contoh proposal penawaran proyek e-commerce lokal yang efisien, menggunakan library open-source, dan berbiaya wajar.",
    expectedStatus: "Aman / Berisiko Rendah",
    proposalText: `PROPOSAL PROYEK: PORTAL BELANJA ONLINE UMKM MANDIRI SEJAHTERA

Latar Belakang:
Mengakselerasi pemasaran produk kerajinan dan kuliner lokal melalui web e-commerce responsif. Proyek dirancang menggunakan CMS open-source yang andal, aman, dan mudah dikelola oleh staf admin daerah secara mandiri tanpa memerlukan tim khusus berpendidikan doktor.

Solusi Teknis:
Menggunakan kerangka kerja Next.js/React dan PostgreSQL yang diinjeksi ke VPS lokal berkualitas tinggi. Dukungan sistem pembayaran terintegrasi dengan Midtrans/Xendit untuk kemudahan transaksi pelanggan.

Jadwal Pelaksanaan:
Proyek direncanakan selesai dalam waktu 3 bulan secara bertahap:
- Bulan 1: Analisis Kebutuhan & Desain UI/UX
- Bulan 2: Pemrograman & Integrasi Pembayaran
- Bulan 3: Pengujian, Upload Produk Mandiri, Pelatihan Admin Daerah & Launching.`,
    budgetTableText: `No | Nama Item Anggaran | Volume | Satuan | Harga Satuan (Rp) | Total Harga (Rp)
1 | Sewa VPS Cloud Server Lokal (4 vCPU, 16GB RAM) | 12 | Bulan | 1.100.000 | 13.200.000
2 | Jasa Pemrograman & Front-End Developer | 3 | Orang-Bulan | 12.000.000 | 36.000.000
3 | Pembuatan Desain UI/UX & Mockup Figma | 1 | Paket | 7.500.000 | 7.500.000
4 | Pelatihan Staf Admin & Transfer Knowledge | 2 | Sesi | 2.500.000 | 5.000.000
5 | Biaya Setup Keamanan SSL & Domain (.id) | 1 | Tahun | 750.000 | 750.000`,
    customRules: `Batasan Anggaran Kantor:
1. Cloud Server VPS maksimal Rp 1.500.000 per bulan.
2. Jasa Developer Profesional di bawah Rp 15.000.000 per bulan.`
  }
];
