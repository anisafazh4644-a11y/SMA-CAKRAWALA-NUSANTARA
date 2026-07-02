/**
 * SMACakrawala Nusantara — script.js
 * ============================================================
 * Arsitektur: Modular Vanilla JS (ES6+) + Supabase v2 Client
 * Pola: initApp() → Promise.all([loadHero, loadBerita, loadGuru,
 *                               loadFasilitas, loadPengaturan])
 *       → setelah data siap, panggil initUI() untuk interaktivitas
 * ============================================================
 */

// ============================================================
// BAGIAN 1: SUPABASE CLIENT & KONFIGURASI
// ============================================================

const SUPABASE_URL     = "https://ocaajqwgdqrnminegaqr.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9jYWFqcXdnZHFybm1pbmVnYXFyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyODA2ODQsImV4cCI6MjA5Njg1NjY4NH0.BcD7FrBDejh_gr1pkHFvuB1KAU97jtC-ivRpQHxAtZM";

const { createClient } = supabase;
const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ============================================================
// BAGIAN 2: DATA FALLBACK (MOCK) — digunakan jika Supabase error
// atau tabel masih kosong
// ============================================================

const MOCK_NEWS = [
  {
    id: 1,
    tipe: "berita",
    tags: ["Lingkungan"],
    judul: "SMA Cakrawala Nusantara Meraih Penghargaan Adiwiyata Mandiri Tingkat Nasional",
    deskripsi_singkat: "Berkat komitmen konsisten seluruh civitas akademika dalam menjaga ketahanan sirkulasi sampah mandiri, SMA Cakrawala Nusantara dicanangkan sebagai sekolah hijau inspiratif terbaik tahun ini.",
    published_at: "2026-06-12T00:00:00Z",
    gambar_url: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: 2,
    tipe: "prestasi",
    tags: ["Akademik"],
    judul: "Tim Karya Ilmiah SMA Cakrawala Nusantara Sabet Medali Emas Olimpiade Penelitian Jakarta",
    deskripsi_singkat: "Menampilkan topik filtrasi limbah mikroplastik pesisir Jakarta Utara, tim sains SMA Cakrawala Nusantara mengungguli puluhan sekolah rujukan lainnya pada malam penganugerahan kemarin malam.",
    published_at: "2026-06-08T00:00:00Z",
    gambar_url: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: 3,
    tipe: "berita",
    tags: ["Kesiswaan"],
    judul: "Meningkatkan Daya Saing Melalui Penyelenggaraan Sport & Art League 2026",
    deskripsi_singkat: "Turnamen persahabatan antar kelas resmi dibuka pagi hari tadi. Selain memupuk jiwa sportivitas tinggi, kegiatan ini mendatangkan tim kurator bakat sepak bola nasional.",
    published_at: "2026-06-01T00:00:00Z",
    gambar_url: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800&q=80"
  }
];

const MOCK_TEACHERS = [
  { id: 1, nama: "Mrs. Sri Wahyuni, M.Pd.", jabatan: "Guru Madya", mata_pelajaran: ["KIMIA"], pendidikan: "S2 Pendidikan Kimia - Universitas Negeri Jakarta", foto_profil_url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&h=400&q=80", foto_bg: "red" },
  { id: 2, nama: "Drs. Bambang Hermawan", jabatan: "Wakasek Kurikulum", mata_pelajaran: ["FISIKA"], pendidikan: "S1 Pendidikan Fisika - Universitas Indonesia", foto_profil_url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&h=400&q=80", foto_bg: "gray" },
  { id: 3, nama: "Ahmad Fauzi, S.Pd.", jabatan: "Guru Pembina OSIS", mata_pelajaran: ["GEOGRAFI"], pendidikan: "S1 Geografi - Universitas Gadjah Mada", foto_profil_url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&h=400&q=80", foto_bg: "red" },
  { id: 4, nama: "Siti Rahma, S.Pd.", jabatan: "Kepala Laboratorium", mata_pelajaran: ["BAHASA INGGRIS"], pendidikan: "S1 Sastra Inggris - Universitas Pendidikan Indonesia", foto_profil_url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&h=400&q=80", foto_bg: "gray" },
  { id: 5, nama: "Budi Santoso, M.M.", jabatan: "Kepala Sekolah", mata_pelajaran: ["EKONOMI"], pendidikan: "S2 Manajemen Pendidikan - Universitas Terbuka", foto_profil_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&h=400&q=80", foto_bg: "red" },
  { id: 6, nama: "Rina Amelia, S.Si.", jabatan: "Guru Pembina Ekstrakurikuler", mata_pelajaran: ["BIOLOGI"], pendidikan: "S1 Biologi - Universitas Airlangga", foto_profil_url: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&h=400&q=80", foto_bg: "gray" }
];


const SCHOOL_HOURS = {
  openHr: 6, openMin: 30,
  closeHr: 15, closeMin: 0,
  workDays: [1, 2, 3, 4, 5]
};

// State global untuk data live (akan diisi dari Supabase)
let LIVE_NEWS     = null; // diisi oleh loadBerita()
let LIVE_TEACHERS = null; // diisi oleh loadGuru()

// State untuk hero slider
let heroSlides       = [];
let currentHeroSlide = 0;
let heroSlideTimer   = null;

// ============================================================
// BAGIAN 3: FUNGSI UTILITAS
// ============================================================

/**
 * Format tanggal ISO ke format Indonesia (mis. 12 Juni 2026)
 * @param {string} isoString - Tanggal dalam format ISO 8601
 * @returns {string} Tanggal yang diformat
 */
function formatTanggal(isoString) {
  if (!isoString) return "";
  const bulan = ["Januari","Februari","Maret","April","Mei","Juni",
                 "Juli","Agustus","September","Oktober","November","Desember"];
  const d = new Date(isoString);
  return `${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
}

/**
 * Ambil tag/kategori pertama dari array tags (atau fallback ke tipe)
 * @param {string[]} tags
 * @param {string} tipe
 * @returns {string}
 */
function getKategori(tags, tipe) {
  if (Array.isArray(tags) && tags.length > 0) return tags[0];
  return tipe || "Berita";
}

// ============================================================
// BAGIAN 4: FUNGSI LOADER SUPABASE
// ============================================================

/**
 * 4.1 loadHero() — Fetch data dari tabel slider_hero
 * Render: background image, judul, subjudul, desc, dan CTA buttons
 */
async function loadHero() {
  try {
    const { data, error } = await sb
      .from("slider_hero")
      .select("id, judul, subjudul, gambar_url, cta_label, cta_url, urutan")
      .eq("is_active", true)
      .order("urutan", { ascending: true });

    if (error) throw error;
    if (!data || data.length === 0) return; // Pertahankan konten statis default

    heroSlides = data;
    renderHeroSlide(0); // Render slide pertama

    // Jika ada lebih dari 1 slide, buat dots dan aktifkan auto-slide
    if (data.length > 1) {
      renderHeroDots(data.length);
      startHeroAutoSlide();
    }

  } catch (err) {
    console.warn("[loadHero] Gagal memuat data hero dari Supabase:", err.message);
    // Biarkan konten statis default tetap tampil
  }
}

/**
 * Render satu slide hero berdasarkan index
 * @param {number} index
 */
function renderHeroSlide(index) {
  const slide = heroSlides[index];
  if (!slide) return;

  const heroBg    = document.getElementById("hero-bg-image");
  const heroTitle = document.getElementById("hero-title");
  const heroSub   = document.getElementById("hero-subtitle");
  const heroDesc  = document.getElementById("hero-desc");
  const heroActs  = document.getElementById("hero-actions");

  // Update background image via CSS
  if (heroBg && slide.gambar_url) {
    heroBg.style.backgroundImage  = `url('${slide.gambar_url}')`;
    heroBg.style.backgroundSize   = "cover";
    heroBg.style.backgroundPosition = "center";
  }

  if (heroTitle && slide.judul) {
    heroTitle.textContent = slide.judul;
  }
  if (heroSub && slide.subjudul) {
    heroSub.textContent = slide.subjudul;
  }
  // Untuk desc, pertahankan teks default jika kosong di DB
  if (heroDesc && slide.subjudul) {
    // Gunakan subjudul sebagai desc tambahan jika tidak ada kolom terpisah
  }

  // Update CTA buttons jika ada data
  if (heroActs && slide.cta_label && slide.cta_url) {
    const primaryCta = heroActs.querySelector(".btn-primary");
    if (primaryCta) {
      primaryCta.textContent = slide.cta_label;
      primaryCta.href        = slide.cta_url;
    }
  }

  // Update dot aktif
  document.querySelectorAll(".hero-dot").forEach((dot, i) => {
    dot.classList.toggle("active", i === index);
  });

  currentHeroSlide = index;
}

/**
 * Buat dot navigasi untuk hero slider
 * @param {number} count - Jumlah slide
 */
function renderHeroDots(count) {
  const dotsContainer = document.getElementById("hero-slider-dots");
  if (!dotsContainer) return;

  dotsContainer.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const dot = document.createElement("button");
    dot.className = `hero-dot ${i === 0 ? "active" : ""}`;
    dot.setAttribute("aria-label", `Slide ${i + 1}`);
    dot.addEventListener("click", () => {
      clearInterval(heroSlideTimer);
      renderHeroSlide(i);
      startHeroAutoSlide();
    });
    dotsContainer.appendChild(dot);
  }
}

/**
 * Mulai auto-slide hero setiap 5 detik
 */
function startHeroAutoSlide() {
  heroSlideTimer = setInterval(() => {
    const next = (currentHeroSlide + 1) % heroSlides.length;
    renderHeroSlide(next);
  }, 5000);
}


/**
 * 4.2 loadBerita() — Fetch data dari tabel posts
 * Fetch: tipe = berita/prestasi/pengumuman, status = published, LIMIT 6
 * Fallback ke MOCK_NEWS jika error atau kosong
 */
async function loadBerita() {
  try {
    const { data, error } = await sb
      .from("posts")
      .select("id, tipe, judul, deskripsi_singkat, gambar_url, tags, published_at")
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .limit(6);

    if (error) throw error;

    if (data && data.length > 0) {
      LIVE_NEWS = data;
      console.info(`[loadBerita] Berhasil memuat ${data.length} berita dari Supabase.`);
    } else {
      console.info("[loadBerita] Tabel posts kosong, menggunakan data fallback.");
    }
  } catch (err) {
    console.warn("[loadBerita] Gagal memuat berita dari Supabase:", err.message);
  }
}


/**
 * 4.3 loadGuru() — Fetch data dari tabel guru
 * Fetch: is_active = true, ORDER BY urutan_tampil
 * Fallback ke MOCK_TEACHERS jika error atau kosong
 */
async function loadGuru() {
  try {
    const { data, error } = await sb
      .from("guru")
      .select("id, nama, foto_profil_url, jabatan, jabatan_struktural, mata_pelajaran, pendidikan")
      .eq("is_active", true)
      .order("urutan_tampil", { ascending: true });

    if (error) throw error;

    if (data && data.length > 0) {
      LIVE_TEACHERS = data;
      console.info(`[loadGuru] Berhasil memuat ${data.length} guru dari Supabase.`);
    } else {
      console.info("[loadGuru] Tabel guru kosong, menggunakan data fallback.");
    }
  } catch (err) {
    console.warn("[loadGuru] Gagal memuat guru dari Supabase:", err.message);
  }
}

/**
 * 4.4 loadFasilitas() — Fetch dari tabel katalog_sekolah
 * Fetch: is_active = true, kategori = fasilitas
 * Render ke #fasilitas-grid. Jika kosong/error, gunakan data statis.
 */
async function loadFasilitas() {
  try {
    const { data, error } = await sb
      .from("katalog_sekolah")
      .select("id, nama, gambar_url, deskripsi, kategori")
      .eq("is_active", true)
      .eq("kategori", "fasilitas")
      .order("urutan_tampil", { ascending: true });

    if (error) throw error;
    if (!data || data.length === 0) {
      // Jika tidak ada data di Supabase, gunakan data statis dengan gambar lokal
      renderStaticFacilities();
      return;
    }

    const grid = document.getElementById("fasilitas-grid");
    if (!grid) return;

    grid.innerHTML = data.map(f => `
      <div class="facility-card">
        <div class="facility-img-wrapper">
          <img
            src="${f.gambar_url || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=600&q=80'}"
            alt="${f.nama}"
            class="facility-img"
            loading="lazy"
          >
          <div class="facility-badge">FASILITAS</div>
        </div>
        <div class="facility-content">
          <h3>${f.nama}</h3>
          <p>${f.deskripsi || ''}</p>
        </div>
      </div>
    `).join("");

    console.info(`[loadFasilitas] Berhasil memuat ${data.length} fasilitas dari Supabase.`);
  } catch (err) {
    console.warn("[loadFasilitas] Gagal memuat fasilitas dari Supabase:", err.message);
    // Fallback ke data statis
    renderStaticFacilities();
  }
}

/**
  * Render fasilitas statis dengan gambar dari URL yang diberikan
 */
function renderStaticFacilities() {
  const grid = document.getElementById("fasilitas-grid");
  if (!grid) return;

  // Mapping gambar dengan URL yang diberikan
  const facilities = [
    {
      nama: "Auditorium",
      deskripsi: "Kapasitas hingga 1.500 orang, dilengkapi panggung megah, LED videotron, dan sound system profesional.",
      gambar: "https://www.image2url.com/r2/default/images/1782903386133-80267b53-fc48-4673-8dc9-d3259a5c51e3.jpeg",
      badge: "EVENT"
    },
    {
      nama: "Laboratorium Sains",
      deskripsi: "Laboratorium Fisika, Kimia, dan Biologi berstandar internasional dengan peralatan modern dan smart display.",
      gambar: "https://www.image2url.com/r2/default/images/1782903867528-a0701a59-95a6-46c5-8f12-c28de8369a3a.jpeg",
      badge: "SAINS"
    },
    {
      nama: "Computer Center",
      deskripsi: "60 unit komputer performa tinggi dengan internet fiber optik 100 Mbps dan perangkat multimedia modern.",
      gambar: "https://www.image2url.com/r2/default/images/1782903908146-e83cde34-0b93-4762-b6a0-1fb2eb7082b1.jpeg",
      badge: "TEKNOLOGI"
    },
    {
      nama: "Executive Library",
      deskripsi: "Koleksi lebih dari 10.000 buku, e-library, ruang diskusi, dan area membaca premium yang nyaman.",
      gambar: "https://www.image2url.com/r2/default/images/1782904006265-4a910a8c-2f47-45df-8749-4bb44b84cb59.jpeg",
      badge: "LITERASI"
    },
    {
      nama: "Sport Center Indoor & Outdoor",
      deskripsi: "Lapangan basket, futsal, voli, dan area olahraga modern berstandar kompetisi.",
      gambar: "https://www.image2url.com/r2/default/images/1782903946091-31eb9e30-c237-4f7e-a41c-af67de2570b0.jpeg",
      badge: "OLAHRAGA"
    },
    {
      nama: "Healthy Food Court",
      deskripsi: "Kantin modern dengan konsep food court, menu bergizi, area nyaman, dan standar kebersihan tinggi.",
      gambar: "https://www.image2url.com/r2/default/images/1782903826009-e7bceae5-fa6d-400c-8363-a7b08adac9f3.jpeg",
      badge: "KULINER"
    },
    {
      nama: "Medical Center",
      deskripsi: "Unit kesehatan sekolah modern dengan tenaga medis profesional dan fasilitas penanganan pertama.",
      gambar: "https://www.image2url.com/r2/default/images/1782904035620-9eab2114-5637-49a3-a53e-0494e1e2c55f.jpeg",
      badge: "KESEHATAN"
    },
    {
      nama: "Integrated Security System",
      deskripsi: "Pengawasan 24 jam menggunakan lebih dari 60 kamera CCTV dan sistem keamanan terintegrasi.",
      gambar: "https://www.image2url.com/r2/default/images/1782910631390-c4427535-5f57-424f-bb12-e68dfa7a4926.jpeg",
      badge: "KEAMANAN"
    }
  ];

  grid.innerHTML = facilities.map(f => `
    <div class="facility-card">
      <div class="facility-img-wrapper">
        <img 
          src="${f.gambar}" 
          alt="${f.nama}" 
          class="facility-img" 
          loading="lazy"
          onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 400 300%22%3E%3Crect width=%22400%22 height=%22300%22 fill=%22%23022c22%22/%3E%3Ctext x=%22200%22 y=%22150%22 text-anchor=%22middle%22 fill=%22%2334d399%22 font-size=%2224%22 font-family=%22Montserrat%22%3E${f.badge}%3C/text%3E%3C/svg%3E'"
        >
        <div class="facility-badge">${f.badge}</div>
      </div>
      <div class="facility-content">
        <h3>${f.nama}</h3>
        <p>${f.deskripsi}</p>
      </div>
    </div>
  `).join("");

  console.info("[renderStaticFacilities] Menggunakan data fasilitas statis dengan gambar dari URL.");
}


/**
 * 4.5 loadPengaturan() — Fetch dari tabel pengaturan_situs
 * Render ke topbar, footer kontak, sosmed links, dan jam operasional
 */
async function loadPengaturan() {
  try {
    const { data, error } = await sb
      .from("pengaturan_situs")
      .select("kunci, nilai, tipe_data");

   if (!data || data.length === 0) {
  // Fallback manual jika Supabase kosong
  const cfg = {
    no_telepon: "(021) 4401211",
    email_sekolah: "info@smacakrawalanusantara.sch.id",
    alamat: "Jl. Pendidikan Bangsa No. 17, Bandung, Jawa Barat 40123"
  };

  const topbarPhoneTxt = document.getElementById("topbar-phone-text");
  const topbarPhone = document.getElementById("topbar-phone");
  const topbarEmailTxt = document.getElementById("topbar-email-text");
  const topbarEmail = document.getElementById("topbar-email");
  const topbarAddress = document.getElementById("topbar-address");

  if (topbarPhone) topbarPhone.href = "tel:+62214401211";
  if (topbarPhoneTxt) topbarPhoneTxt.textContent = cfg.no_telepon;
  if (topbarEmail) topbarEmail.href = `mailto:${cfg.email_sekolah}`;
  if (topbarEmailTxt) topbarEmailTxt.textContent = cfg.email_sekolah;
  if (topbarAddress) topbarAddress.textContent = cfg.alamat.split(",").slice(0, 2).join(",").trim();
  return;
}

    // --- Update Sosial Media Links ---
    const footerFb  = document.getElementById("footer-fb");
    const footerIg  = document.getElementById("footer-ig");
    const footerYt  = document.getElementById("footer-yt");
    const topbarIg  = document.getElementById("topbar-ig");
    const topbarYt  = document.getElementById("topbar-yt");

    if (cfg.facebook_url && footerFb && cfg.facebook_url.trim()) {
      footerFb.href = cfg.facebook_url;
    }
    if (cfg.instagram_url) {
      if (footerIg && cfg.instagram_url.trim()) footerIg.href = cfg.instagram_url;
      if (topbarIg && cfg.instagram_url.trim()) topbarIg.href = cfg.instagram_url;
    }
    if (cfg.youtube_url) {
      if (footerYt && cfg.youtube_url.trim()) footerYt.href = cfg.youtube_url;
      if (topbarYt && cfg.youtube_url.trim()) topbarYt.href = cfg.youtube_url;
    }

    // --- Update Jam Operasional ---
    if (cfg.jam_operasional) {
      try {
        const jam = JSON.parse(cfg.jam_operasional);
        const jamEl = document.getElementById("jam-senin-jumat");
        if (jamEl && jam.senin_jumat) {
          jamEl.textContent = jam.senin_jumat + " WIB";
        }
        // Update SCHOOL_HOURS jika format sesuai (misal "06.30-15.00")
        if (jam.senin_jumat) {
          const parts = jam.senin_jumat.replace(/\./g, ":").split("-");
          if (parts.length === 2) {
            const [openH, openM] = parts[0].split(":").map(Number);
            const [closeH, closeM] = parts[1].split(":").map(Number);
            if (!isNaN(openH)) { SCHOOL_HOURS.openHr = openH; SCHOOL_HOURS.openMin = openM || 0; }
            if (!isNaN(closeH)) { SCHOOL_HOURS.closeHr = closeH; SCHOOL_HOURS.closeMin = closeM || 0; }
          }
        }
      } catch (e) {
        // Abaikan error parsing JSON jam_operasional
      }
    }

    // --- Update meta title / tagline ---
    if (cfg.nama_sekolah) {
      document.title = `${cfg.nama_sekolah} - Eco-Green School`;
    }

    console.info("[loadPengaturan] Berhasil memuat pengaturan situs dari Supabase.");
  } catch (err) {
    console.warn("[loadPengaturan] Gagal memuat pengaturan dari Supabase:", err.message);
  }
}


// ============================================================
// BAGIAN 5: FUNGSI RENDER KONTEN
// ============================================================

/**
 * Render kartu berita ke #news-container
 * Menggunakan LIVE_NEWS jika tersedia, fallback ke MOCK_NEWS
 * @param {string} filter - 'semua' | 'berita' | 'prestasi' | 'pengumuman'
 * @param {string} search - Kata kunci pencarian
 */
function renderNews(filter = "semua", search = "") {
  const newsContainer = document.getElementById("news-container");
  if (!newsContainer) return;

  const sourceData = LIVE_NEWS || MOCK_NEWS;

  const filtered = sourceData.filter(news => {
    const tipe = news.tipe || "";
    const judul = news.judul || news.title || "";
    const desc = news.deskripsi_singkat || news.excerpt || "";

    const isCategoryMatch = filter === "semua" || tipe === filter;
    const isSearchMatch   = search === "" ||
      judul.toLowerCase().includes(search.toLowerCase()) ||
      desc.toLowerCase().includes(search.toLowerCase());

    return isCategoryMatch && isSearchMatch;
  });

  newsContainer.innerHTML = "";

  if (filtered.length === 0) {
    newsContainer.innerHTML = `
      <div class="news-empty animate-fade-in-up">
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
        <p>Tidak ditemukan berita/prestasi yang sesuai filter pencarian.</p>
      </div>
    `;
    return;
  }

  filtered.forEach(news => {
    const judul      = news.judul || news.title || "";
    const desc       = news.deskripsi_singkat || news.excerpt || "";
    const gambar     = news.gambar_url || news.thumbnail || "";
    const tanggal    = formatTanggal(news.published_at || news.published_date);
    const kategori   = getKategori(news.tags, news.tipe || news.category);
    const tipe       = news.tipe || "berita";
    const id         = news.id;

    const article = document.createElement("article");
    article.className = "news-card animate-fade-in-up";
    article.innerHTML = `
      <div class="news-card-img-wrap">
        <img src="${gambar}" alt="${judul}" class="news-card-img" loading="lazy">
        <span class="news-badge">${kategori}</span>
      </div>
      <div class="news-content">
        <div>
          <div class="news-meta">
            <span class="flex-center gap-xs">
              <svg class="icon sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              ${tanggal}
            </span>
            <span class="news-type">${tipe}</span>
          </div>
          <h3 class="news-title">
            <button class="news-title-btn" data-id="${id}">${judul}</button>
          </h3>
          <p class="news-excerpt">${desc}</p>
        </div>
        <div class="news-footer">
          <button class="news-readmore" data-id="${id}">
            Selengkapnya
            <svg class="icon sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
          </button>
        </div>
      </div>
    `;
    newsContainer.appendChild(article);
  });

  // Re-attach modal events setelah render
  document.querySelectorAll(".news-title-btn, .news-readmore").forEach(btn => {
    btn.addEventListener("click", () => {
      const id   = parseInt(btn.dataset.id);
      const news = (LIVE_NEWS || MOCK_NEWS).find(n => n.id === id);
      if (news) openModal(news);
    });
  });
}


/**
 * Render kartu guru ke #teacher-slider-track
 * Menggunakan LIVE_TEACHERS jika tersedia, fallback ke MOCK_TEACHERS
 */
function renderTeachers() {
  const track = document.getElementById("teacher-slider-track");
  if (!track) return;

  const teachers = LIVE_TEACHERS || MOCK_TEACHERS;
  track.innerHTML = "";

  teachers.forEach((teacher, idx) => {
    const foto      = teacher.foto_profil_url || teacher.foto || "";
    const nama      = teacher.nama || "";
    const jabatan   = teacher.jabatan || "";
    const mapel     = Array.isArray(teacher.mata_pelajaran)
                      ? teacher.mata_pelajaran.join(", ")
                      : (teacher.mata_pelajaran || "");
    const pendidikan = teacher.pendidikan || "";
    // Alternasi warna latar foto
    const isBgRed   = idx % 2 === 0;

    const card = document.createElement("div");
    card.className = "teacher-card";
    card.innerHTML = `
      <div class="teacher-img-wrap ${isBgRed ? "bg-red" : ""}">
        <img src="${foto}" alt="${nama}" class="teacher-img" loading="lazy">
        <div class="teacher-img-overlay"></div>
      </div>
      <h3 class="teacher-name">${nama}</h3>
      <span class="teacher-role">${jabatan}</span>
      <span class="teacher-subject">${mapel}</span>
      <div class="teacher-edu">
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>
        <span>${pendidikan}</span>
      </div>
    `;
    track.appendChild(card);
  });
}


// ============================================================
// BAGIAN 6: FUNGSI UI (INTERAKTIVITAS)
// Dipanggil setelah semua data selesai dimuat
// ============================================================

function initUI() {
  // --- Referensi DOM ---
  const mobileMenuBtn     = document.getElementById("mobile-menu-btn");
  const mobileDrawer      = document.getElementById("mobile-drawer");
  const navLinks          = document.querySelectorAll(".nav-link, .mobile-nav-link");
  const sections          = ["beranda", "profil", "berita", "kurikulum", "fasilitas", "kesiswaan"];
  const tabBtns           = document.querySelectorAll(".tab-btn");
  const tabPanes          = document.querySelectorAll(".tab-pane");
  const newsFilterBtns    = document.querySelectorAll(".filter-btn");
  const newsSearch        = document.getElementById("news-search");
  const modalOverlay      = document.getElementById("news-modal");
  const modalCloseBtn     = document.getElementById("modal-close");
  const modalCloseFooter  = document.getElementById("modal-close-footer");
  const teacherSliderDots = document.getElementById("teacher-slider-dots");
  const sliderPrev        = document.getElementById("slider-prev");
  const sliderNext        = document.getElementById("slider-next");
  const teacherTrack      = document.getElementById("teacher-slider-track");
  const logoCloudTrack    = document.getElementById("logo-cloud-track");
  const guestbookForm     = document.getElementById("guestbook-form");
  const submitBtn         = document.getElementById("submit-btn");
  const toastContainer    = document.getElementById("toast-container");
  const officeDot         = document.getElementById("office-dot");
  const officeText        = document.getElementById("office-text");
  const localTime         = document.getElementById("local-time");

  let currentNewsFilter  = "semua";
  let currentNewsSearch  = "";
  let currentSlideIndex  = 0;
  let visibleItems       = window.innerWidth <= 640 ? 1 : window.innerWidth <= 1024 ? 2 : 3;

  // --- Render konten (menggunakan data live atau mock) ---
  renderNews(currentNewsFilter, currentNewsSearch);
  renderTeachers();

  // --- Mobile Menu ---
  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener("click", () => {
      mobileDrawer.classList.toggle("open");
      const isOpen = mobileDrawer.classList.contains("open");
      const icon = isOpen
        ? `<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>`
        : `<line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="18" x2="20" y2="18"/>`;
      const iconEl = mobileMenuBtn.querySelector(".icon-menu");
      if (iconEl) iconEl.innerHTML = icon;
    });
  }

  navLinks.forEach(link => {
    link.addEventListener("click", () => {
      if (mobileDrawer) mobileDrawer.classList.remove("open");
      const iconEl = mobileMenuBtn && mobileMenuBtn.querySelector(".icon-menu");
      if (iconEl) iconEl.innerHTML = `<line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="18" x2="20" y2="18"/>`;
    });
  });

  // --- ScrollSpy ---
  function onScroll() {
    const scrollPos = window.scrollY + 200;
    for (const section of sections) {
      const el = document.getElementById(section);
      if (el) {
        const top    = el.offsetTop;
        const height = el.offsetHeight;
        if (scrollPos >= top && scrollPos < top + height) {
          navLinks.forEach(link => {
            link.classList.remove("active");
            if (link.dataset.section === section) link.classList.add("active");
          });
          break;
        }
      }
    }
  }
  window.addEventListener("scroll", onScroll);

  // --- Tabs (Visi Misi) ---
  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      tabBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      tabPanes.forEach(pane => {
        pane.classList.remove("active");
        if (pane.id === `tab-${target}`) pane.classList.add("active");
      });
    });
  });

  // --- Filter & Search Berita ---
  newsFilterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      newsFilterBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentNewsFilter = btn.dataset.filter;
      renderNews(currentNewsFilter, currentNewsSearch);
    });
  });

  if (newsSearch) {
    newsSearch.addEventListener("input", e => {
      currentNewsSearch = e.target.value;
      renderNews(currentNewsFilter, currentNewsSearch);
    });
  }

  // --- Modal Berita ---
  async function openModal(news) {
    const imgEl     = document.getElementById("modal-img");
    const titleEl   = document.getElementById("modal-title");
    const dateEl    = document.getElementById("modal-date");
    const catEl     = document.getElementById("modal-category");
    const excerptEl = document.getElementById("modal-excerpt");
    const contentEl = document.getElementById("berita-content-container");

    if (imgEl)     imgEl.src         = news.gambar_url || news.thumbnail || "";
    if (titleEl)   titleEl.textContent = news.judul    || news.title    || "";
    if (dateEl)    dateEl.textContent  = formatTanggal(news.published_at || news.published_date);
    if (catEl)     catEl.textContent   = getKategori(news.tags, news.tipe || news.category);
    if (excerptEl) excerptEl.textContent = news.deskripsi_singkat || news.excerpt || "";

    if (contentEl) {
      contentEl.innerHTML = '<p class="text-slate-500 animate-pulse">Memuat konten...</p>';
    }

    if (modalOverlay) modalOverlay.classList.remove("hidden");
    document.body.style.overflow = "hidden";

    if (contentEl) {
      if (news.id && LIVE_NEWS) {
        try {
          const { data, error } = await sb
            .from("posts")
            .select("isi_konten")
            .eq("id", news.id)
            .single();

          if (error) throw error;
          if (data && data.isi_konten) {
            contentEl.innerHTML = data.isi_konten;
          } else {
            contentEl.innerHTML = '<p class="text-slate-500">Isi konten tidak tersedia.</p>';
          }
        } catch (err) {
          console.error("[openModal] Gagal mengambil isi_konten:", err);
          contentEl.innerHTML = '<p class="text-red-500">Gagal memuat konten dari database.</p>';
        }
      } else {
        // Fallback jika data mock (tidak ada di live database)
        contentEl.innerHTML = `<p>${news.deskripsi_singkat || "Lorem ipsum dolor sit amet..."}</p>`;
      }
    }
  }
  // Expose untuk event delegation di renderNews
  window.openModal = openModal;

  function closeModal() {
    if (modalOverlay) modalOverlay.classList.add("hidden");
    document.body.style.overflow = "";
  }

  if (modalCloseBtn)    modalCloseBtn.addEventListener("click", closeModal);
  if (modalCloseFooter) modalCloseFooter.addEventListener("click", closeModal);
  if (modalOverlay)     modalOverlay.addEventListener("click", e => { if (e.target === modalOverlay) closeModal(); });

  // --- Teacher Slider ---
  function renderSliderDots() {
    if (!teacherSliderDots) return;
    teacherSliderDots.innerHTML = "";
    const totalSlides = Math.max(1, (LIVE_TEACHERS || MOCK_TEACHERS).length - visibleItems + 1);
    for (let i = 0; i < totalSlides; i++) {
      const dot = document.createElement("button");
      dot.className = `dot ${i === currentSlideIndex ? "active" : ""}`;
      dot.setAttribute("aria-label", `Slide target dot ${i + 1}`);
      dot.addEventListener("click", () => { currentSlideIndex = i; updateSlider(); });
      teacherSliderDots.appendChild(dot);
    }
  }

  function updateSlider() {
    if (!teacherTrack) return;
    const totalSlides = Math.max(1, (LIVE_TEACHERS || MOCK_TEACHERS).length - visibleItems + 1);
    if (currentSlideIndex < 0) currentSlideIndex = 0;
    if (currentSlideIndex >= totalSlides) currentSlideIndex = totalSlides - 1;

    if (sliderPrev) sliderPrev.disabled = currentSlideIndex === 0;
    if (sliderNext) sliderNext.disabled = currentSlideIndex >= totalSlides - 1;

    const movePercentage = (100 / visibleItems) * currentSlideIndex;
    const gapAdj = (24 * currentSlideIndex) - (24 / visibleItems * currentSlideIndex);
    teacherTrack.style.transform = `translateX(calc(-${movePercentage}% - ${gapAdj}px))`;

    document.querySelectorAll(".dot").forEach((dot, idx) => {
      dot.classList.toggle("active", idx === currentSlideIndex);
    });
  }

  function handleResize() {
    const w = window.innerWidth;
    visibleItems = w <= 640 ? 1 : w <= 1024 ? 2 : 3;
    renderSliderDots();
    updateSlider();
  }

  window.addEventListener("resize", handleResize);
  if (sliderPrev) {
    sliderPrev.addEventListener("click", () => {
      if (currentSlideIndex > 0) { currentSlideIndex--; updateSlider(); }
    });
  }
  if (sliderNext) {
    sliderNext.addEventListener("click", () => {
      const total = Math.max(1, (LIVE_TEACHERS || MOCK_TEACHERS).length - visibleItems + 1);
      if (currentSlideIndex < total - 1) { currentSlideIndex++; updateSlider(); }
    });
  }
  renderSliderDots();
  updateSlider();

  // --- Infinite Logo Cloud ---
  function renderLogos() {
    if (!logoCloudTrack) return;
    logoCloudTrack.innerHTML = "";
    [...EDUCATIONAL_LOGOS, ...EDUCATIONAL_LOGOS].forEach(logo => {
      const item = document.createElement("div");
      item.className = "logo-item";
      item.title     = logo.alt;
      item.innerHTML = `<img src="${logo.src}" alt="${logo.alt}" class="logo-img" loading="lazy">`;
      logoCloudTrack.appendChild(item);
    });
  }
  renderLogos();

  // --- Toast Notification ---
  function showToast(type, message) {
    if (!toastContainer) return;
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    const icon = type === "success" ? "✅" : "⚠️";
    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      if (toastContainer.contains(toast)) toastContainer.removeChild(toast);
    }, 7000);
  }

  // --- Guestbook Form ---
  if (guestbookForm && submitBtn) {
    guestbookForm.addEventListener("submit", async e => {
      e.preventDefault();

      const nama      = document.getElementById("nama_pengirim")?.value?.trim() || "";
      const email     = document.getElementById("email")?.value?.trim()          || "";
      const noTelepon = document.getElementById("no_telepon")?.value?.trim()     || "";
      const subjek    = document.getElementById("subjek")?.value                 || "umum";
      const isi       = document.getElementById("isi_pesan")?.value?.trim()      || "";

      if (!nama || !email || !isi) {
        showToast("error", "Mohon isi seluruh kolom wajib (*) terlebih dahulu.");
        return;
      }

      submitBtn.disabled = true;
      submitBtn.innerHTML = `
        <svg class="icon sm animate-pulse" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>
        </svg>
        <span>Mengirim...</span>`;

      try {
        const { error } = await sb.from("pesan_masuk").insert({
          nama_pengirim: nama,
          email:         email,
          no_telepon:    noTelepon || null,
          subjek:        subjek,
          isi_pesan:     isi,
        });

        if (error) throw error;

        showToast("success", `Terima kasih ${nama}. Pesan Anda bertopik "${subjek.toUpperCase()}" berhasil disimpan ke sistem pusat.`);
        guestbookForm.reset();
      } catch (err) {
        console.error("[guestbook] Error submitting message:", err);
        showToast("error", "Terjadi gangguan sistem. Silakan coba kembali.");
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `
          <svg class="icon sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>
          </svg>
          <span>Kirim Pesan</span>`;
      }
    });
  }

  // --- Real-time Clock & Office Status ---
  function updateClock() {
    const now  = new Date();
    const hrs  = String(now.getHours()).padStart(2, "0");
    const mins = String(now.getMinutes()).padStart(2, "0");
    const secs = String(now.getSeconds()).padStart(2, "0");
    if (localTime) localTime.textContent = `Waktu Lokal: ${hrs}:${mins}:${secs} WIB`;

    const day          = now.getDay();
    const totalMinutes = now.getHours() * 60 + now.getMinutes();
    const openMinutes  = SCHOOL_HOURS.openHr  * 60 + SCHOOL_HOURS.openMin;
    const closeMinutes = SCHOOL_HOURS.closeHr * 60 + SCHOOL_HOURS.closeMin;
    const isWorkDay    = SCHOOL_HOURS.workDays.includes(day);
    const isWorkHour   = totalMinutes >= openMinutes && totalMinutes < closeMinutes;
    const isOpen       = isWorkDay && isWorkHour;

    if (officeDot && officeText) {
      if (isOpen) {
        officeDot.className  = "status-dot active";
        officeText.className = "status-text active";
        officeText.textContent = "BUKA SEKARANG (AKTIF)";
      } else {
        officeDot.className  = "status-dot inactive";
        officeText.className = "status-text inactive";
        officeText.textContent = "TUTUP (DI LUAR JAM LAYANAN)";
      }
    }
  }
  setInterval(updateClock, 1000);
  updateClock();

  // Initialize brosur modal
  initBrosurModal();
  function initBrosurModal() {
  const brosurModal = document.getElementById("brosur-modal");
  const brosurOpenBtn = document.getElementById("brosur-open-btn");
  const brosurCloseBtns = [
    document.getElementById("brosur-modal-close"),
    document.getElementById("brosur-modal-close-footer"),
  ];
  const brosurDownloadBtn = document.getElementById("brosur-download-btn");
  const brosurImage = document.getElementById("brosur-image");
  const imageContainer = document.querySelector(".brosur-image-container");

  if (!brosurModal || !brosurOpenBtn) return;

  // Fungsi buka modal
  function openBrosurModal() {
    brosurModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  // Fungsi tutup modal
  function closeBrosurModal() {
    brosurModal.classList.add("hidden");
    document.body.style.overflow = "";
    // Reset zoom jika ada
    if (imageContainer) {
      imageContainer.classList.remove("zoomed");
    }
  }

  // Event listener buka modal
  brosurOpenBtn.addEventListener("click", openBrosurModal);

  // Event listener tutup modal
  brosurCloseBtns.forEach(btn => {
    if (btn) btn.addEventListener("click", closeBrosurModal);
  });

  // Tutup modal saat klik di luar konten
  brosurModal.addEventListener("click", (e) => {
    if (e.target === brosurModal) closeBrosurModal();
  });

  // Tutup modal dengan tombol Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !brosurModal.classList.contains("hidden")) {
      closeBrosurModal();
    }
  });

  // Fungsi download gambar
  if (brosurDownloadBtn && brosurImage) {
    brosurDownloadBtn.addEventListener("click", async () => {
      try {
        // Ambil URL gambar
        const imageUrl = brosurImage.src;
        
        // Download gambar menggunakan fetch
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        
        // Buat URL object untuk download
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "Brosur_SPMB_SMA_Cakrawala_Nusantara_2026.jpg";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        showToast("success", "Gambar brosur berhasil diunduh!");
      } catch (error) {
        console.error("Gagal mendownload brosur:", error);
        showToast("error", "Gagal mengunduh gambar. Silakan coba lagi.");
      }
    });
  }

  // Fitur zoom gambar dengan klik
  if (imageContainer && brosurImage) {
    imageContainer.addEventListener("click", () => {
      imageContainer.classList.toggle("zoomed");
    });
  }
}
}

// ============================================================
// BAGIAN 7: ENTRY POINT — initApp()
// Memanggil semua loader secara paralel, lalu inisialisasi UI
// ============================================================

/**
 * Entry point utama aplikasi.
 * Menjalankan semua fetch Supabase secara paralel (Promise.all),
 * lalu menginisialisasi semua interaktivitas UI.
 */
async function initApp() {
  console.info("[initApp] Memulai inisialisasi SMA Cakrawala Nusantara Landing Page...");

  // Jalankan semua loader data secara paralel
  // Setiap loader sudah punya error handling sendiri (silent fallback)
  await Promise.all([
    loadHero(),
    loadBerita(),
    loadGuru(),
    loadFasilitas(),
    loadPengaturan()
  ]);

  console.info("[initApp] Semua data berhasil dimuat. Menginisialisasi UI...");

  function showToast(type, message) {
  let toastContainer = document.getElementById("toast-container");
  
  // Buat container jika belum ada
  if (!toastContainer) {
    const container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
    toastContainer = container;
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  
  const icon = type === "success" ? "✅" : "⚠️";
  toast.innerHTML = `
    <span style="font-size:1.125rem;">${icon}</span>
    <span style="font-weight:500;">${message}</span>
  `;
  
  toastContainer.appendChild(toast);
  
  // Auto dismiss setelah 4 detik
  setTimeout(() => {
    if (toastContainer.contains(toast)) {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(100px)";
      toast.style.transition = "all 0.3s ease";
      setTimeout(() => {
        if (toastContainer.contains(toast)) toastContainer.removeChild(toast);
      }, 300);
    }
  }, 4000);
  }
  // Inisialisasi UI setelah semua data siap
  initUI();
}

// Jalankan saat DOM selesai dimuat
document.addEventListener("DOMContentLoaded", initApp);

