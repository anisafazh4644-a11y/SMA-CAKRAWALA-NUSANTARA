/**
 * SMA Cakrawala Nusantara — Dashboard Admin JavaScript
 * Tech Stack: Vanilla JS (ES6+) + Supabase JS Client v2
 * ============================================================
 * PETUNJUK PENGISIAN KREDENSIAL:
 * Ganti SUPABASE_URL dan SUPABASE_ANON_KEY dengan nilai
 * yang didapat dari Supabase Dashboard > Settings > API
 * ============================================================
 */

// ============================================================
// 1. KONFIGURASI SUPABASE
// ============================================================
const SUPABASE_URL = "https://ocaajqwgdqrnminegaqr.supabase.co"; // ← Ganti ini
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9jYWFqcXdnZHFybm1pbmVnYXFyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyODA2ODQsImV4cCI6MjA5Njg1NjY4NH0.BcD7FrBDejh_gr1pkHFvuB1KAU97jtC-ivRpQHxAtZM";               // ← Ganti ini

const { createClient } = supabase;
const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ============================================================
// 2. STATE GLOBAL
// ============================================================
let currentPage = "overview";
let currentUser = null;
let currentAdmin = null;
let quillPost = null;
let quillHalaman = null;
let confirmResolve = null;
let postsCurrentPage = 1;
const POSTS_PER_PAGE = 10;

// Storage bucket aktif saat ini untuk Media Library
let activeBucket = "images_berita";

// ============================================================
// 3. INISIALISASI UTAMA
// ============================================================
document.addEventListener("DOMContentLoaded", async () => {
  // Cek apakah sudah ada sesi yang aktif
  const { data: { session } } = await sb.auth.getSession();

  if (session) {
    currentUser = session.user;
    await initDashboard();
  } else {
    showLogin();
  }

  // Dengarkan perubahan status autentikasi secara real-time
  sb.auth.onAuthStateChange((_event, session) => {
    if (session) {
      currentUser = session.user;
    } else {
      currentUser = null;
      showLogin();
    }
  });

  // Setup global event listeners
  setupLoginPage();
  setupSidebar();
  setupConfirmModal();
  setupMobileOverlay();
});

// ============================================================
// 4. AUTENTIKASI
// ============================================================
function showLogin() {
  document.getElementById("login-page").classList.remove("hidden");
  document.getElementById("dashboard-app").classList.add("hidden");
}

function showDashboard() {
  document.getElementById("login-page").classList.add("hidden");
  document.getElementById("dashboard-app").classList.remove("hidden");
}

function setupLoginPage() {
  const form = document.getElementById("login-form");
  const emailInput = document.getElementById("login-email");
  const passInput = document.getElementById("login-password");
  const btnText = document.getElementById("login-btn-text");
  const btnLoader = document.getElementById("login-btn-loader");
  const errorBox = document.getElementById("login-error");
  const toggleBtn = document.getElementById("toggle-password");

  toggleBtn.addEventListener("click", () => {
    passInput.type = passInput.type === "password" ? "text" : "password";
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorBox.classList.add("hidden");
    btnText.textContent = "Memvalidasi...";
    btnLoader.classList.remove("hidden");

    const { data, error } = await sb.auth.signInWithPassword({
      email: emailInput.value.trim(),
      password: passInput.value,
    });

    btnLoader.classList.add("hidden");
    btnText.textContent = "Masuk ke Dashboard";

    if (error) {
      errorBox.textContent = "Email atau password salah. Pastikan akun Anda sudah diaktifkan.";
      errorBox.classList.remove("hidden");
    } else {
      currentUser = data.user;
      await initDashboard();
      // Update last_login_at
      await sb.rpc("update_admin_last_login", { user_uuid: currentUser.id });
    }
  });
}

async function initDashboard() {
  showDashboard();

  // Ambil profil admin dari tabel admin_users
  const { data: adminData } = await sb.from("admin_users")
    .select("*")
    .eq("auth_user_id", currentUser.id)
    .single();

  currentAdmin = adminData;

  // Update Topbar UI
  const name = adminData?.nama_lengkap || currentUser.email;
  const role = adminData?.peran || "editor";
  const initials = name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);

  document.getElementById("user-name").textContent = name;
  document.getElementById("user-role").textContent = role;
  document.getElementById("user-avatar-initials").textContent = initials;
  document.getElementById("overview-greeting").textContent =
    `Selamat datang, ${name.split(" ")[0]}. Berikut ringkasan konten website hari ini.`;

  // Logout
  document.getElementById("logout-btn").addEventListener("click", async () => {
    const confirmed = await showConfirm("Keluar dari Dashboard?", "Sesi Anda akan diakhiri. Anda perlu login kembali.");
    if (confirmed) {
      await sb.auth.signOut();
    }
  });

  // Inisialisasi Quill Rich Text Editors
  initQuillEditors();

  // Setup pages & navigation
  setupNavigation();
  setupPostsPage();
  setupGuruPage();
  setupDokumenPage();
  setupHalamanPage();
  setupPesanPage();
  setupMediaPage();
  setupPengaturanPage();
  setupAgendaPage();
  setupGaleriPage();

  // Navigasi ke Overview dan muat statistik
  navigateTo("overview");
  loadOverviewStats();
}

// ============================================================
// 5. NAVIGASI SIDEBAR
// ============================================================
function setupNavigation() {
  const navItems = document.querySelectorAll(".nav-item");
  const qaButtons = document.querySelectorAll(".qa-btn");
  const logoutBtn = document.getElementById("topbar-menu-toggle");

  navItems.forEach(btn => {
    btn.addEventListener("click", () => {
      const page = btn.dataset.page;
      navigateTo(page);
    });
  });

  qaButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const page = btn.dataset.page;
      const action = btn.dataset.action;
      navigateTo(page);
      if (action === "create") {
        setTimeout(() => {
          const createBtn = document.getElementById(`btn-create-${page}`);
          if (createBtn) createBtn.click();
        }, 100);
      }
    });
  });
}

function navigateTo(page) {
  currentPage = page;

  // Sembunyikan semua halaman
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));

  // Tampilkan halaman yang dipilih
  const targetPage = document.getElementById(`page-${page}`);
  if (targetPage) targetPage.classList.add("active");

  // Update nav items
  document.querySelectorAll(".nav-item").forEach(item => {
    item.classList.toggle("active", item.dataset.page === page);
  });

  // Update topbar title
  const titles = {
    overview: "Overview",
    posts: "Berita & Pengumuman",
    guru: "Direktori Guru",
    dokumen: "Pusat Unduhan",
    halaman: "Halaman Statis",
    galeri: "Galeri Foto & Video",
    agenda: "Agenda & Kalender",
    pesan: "Kotak Masuk",
    media: "Media Library",
    pengaturan: "Pengaturan Situs",
  };
  document.getElementById("topbar-title").textContent = titles[page] || "Dashboard";

  // Tutup mobile sidebar
  document.getElementById("sidebar").classList.remove("mobile-open");
  document.querySelector(".mobile-overlay")?.classList.remove("visible");
}

function setupSidebar() {
  const sidebar = document.getElementById("sidebar");
  const toggleBtn = document.getElementById("sidebar-toggle");
  const topbarMenuBtn = document.getElementById("topbar-menu-toggle");

  // Desktop toggle (collapse)
  toggleBtn.addEventListener("click", () => {
    sidebar.classList.toggle("collapsed");
  });

  // Mobile toggle (drawer)
  topbarMenuBtn.addEventListener("click", () => {
    sidebar.classList.toggle("mobile-open");
    document.querySelector(".mobile-overlay")?.classList.toggle("visible");
  });
}

function setupMobileOverlay() {
  const overlay = document.createElement("div");
  overlay.className = "mobile-overlay";
  document.body.appendChild(overlay);

  overlay.addEventListener("click", () => {
    document.getElementById("sidebar").classList.remove("mobile-open");
    overlay.classList.remove("visible");
  });
}

// ============================================================
// 6. OVERVIEW — STATISTIK
// ============================================================
async function loadOverviewStats() {
  try {
    const [
      { count: postsCount },
      { count: guruCount },
      { count: dokumenCount },
      { count: pesanCount },
    ] = await Promise.all([
      sb.from("posts").select("*", { count: "exact", head: true }),
      sb.from("guru").select("*", { count: "exact", head: true }).eq("is_active", true),
      sb.from("dokumen").select("*", { count: "exact", head: true }).eq("is_active", true),
      sb.from("pesan_masuk").select("*", { count: "exact", head: true }).eq("status", "baru"),
    ]);

    document.getElementById("stat-posts").textContent = postsCount ?? "0";
    document.getElementById("stat-guru").textContent = guruCount ?? "0";
    document.getElementById("stat-dokumen").textContent = dokumenCount ?? "0";
    document.getElementById("stat-pesan").textContent = pesanCount ?? "0";

    // Update badge navigasi
    const badgePosts = document.getElementById("badge-posts");
    if (postsCount > 0) badgePosts.textContent = postsCount;

    const badgePesan = document.getElementById("badge-pesan");
    if (pesanCount > 0) {
      badgePesan.textContent = pesanCount;
      badgePesan.classList.remove("hidden");
    }
  } catch (err) {
    console.error("Gagal memuat statistik:", err);
  }
}

// ============================================================
// 7. QUILL RICH TEXT EDITORS
// ============================================================
function initQuillEditors() {
  const quillConfig = {
    theme: "snow",
    modules: {
      toolbar: [
        [{ header: [2, 3, false] }],
        ["bold", "italic", "underline", "strike"],
        [{ list: "ordered" }, { list: "bullet" }],
        ["link", "blockquote"],
        ["clean"]
      ]
    },
    placeholder: "Tulis konten di sini..."
  };

  if (document.getElementById("post-quill-editor")) {
    quillPost = new Quill("#post-quill-editor", quillConfig);
    quillPost.on("text-change", () => {
      document.getElementById("post-isi-konten").value = quillPost.root.innerHTML;
    });
  }

  if (document.getElementById("halaman-quill-editor")) {
    quillHalaman = new Quill("#halaman-quill-editor", { ...quillConfig, placeholder: "Tulis konten halaman di sini..." });
    quillHalaman.on("text-change", () => {
      document.getElementById("halaman-isi-konten").value = quillHalaman.root.innerHTML;
    });
  }
}

// ============================================================
// 8. CRUD — BERITA & PENGUMUMAN (posts)
// ============================================================
let postsData = [];

function setupPostsPage() {
  const btnCreate = document.getElementById("btn-create-post");
  const cancelBtns = [
    document.getElementById("posts-form-cancel"),
    document.getElementById("posts-form-cancel-2"),
  ];
  const form = document.getElementById("posts-form");
  const judul = document.getElementById("post-judul");
  const filterTipe = document.getElementById("posts-filter-tipe");
  const filterStatus = document.getElementById("posts-filter-status");
  const searchInput = document.getElementById("posts-search");

  btnCreate.addEventListener("click", () => openPostsForm(null));
  cancelBtns.forEach(btn => btn.addEventListener("click", () => closePostsForm()));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    await savePost();
  });

  // Auto-generate slug dari judul
  judul.addEventListener("input", () => {
    const slug = generateSlug(judul.value);
    document.getElementById("post-slug").value = slug;
  });

  filterTipe.addEventListener("change", () => renderPostsTable());
  filterStatus.addEventListener("change", () => renderPostsTable());
  searchInput.addEventListener("input", () => { postsCurrentPage = 1; renderPostsTable(); });

  loadPosts();
}

async function loadPosts() {
  const { data, error } = await sb.from("posts")
    .select("id, tipe, status, judul, slug, published_at, created_at, is_featured")
    .order("created_at", { ascending: false });

  if (error) {
    showToast("error", "Gagal memuat data posts.", error.message);
    return;
  }
  postsData = data || [];
  renderPostsTable();
}

function renderPostsTable() {
  const tbody = document.getElementById("posts-tbody");
  const filterTipe = document.getElementById("posts-filter-tipe").value;
  const filterStatus = document.getElementById("posts-filter-status").value;
  const searchVal = document.getElementById("posts-search").value.toLowerCase();

  let filtered = postsData.filter(p => {
    const matchTipe = !filterTipe || p.tipe === filterTipe;
    const matchStatus = !filterStatus || p.status === filterStatus;
    const matchSearch = !searchVal || p.judul.toLowerCase().includes(searchVal);
    return matchTipe && matchStatus && matchSearch;
  });

  const total = filtered.length;
  const start = (postsCurrentPage - 1) * POSTS_PER_PAGE;
  const paged = filtered.slice(start, start + POSTS_PER_PAGE);

  if (paged.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="table-loading">Tidak ada data ditemukan.</td></tr>`;
  } else {
    tbody.innerHTML = paged.map(p => `
      <tr>
        <td>
          <span style="font-weight:600;color:var(--clr-text-primary)">${escapeHtml(p.judul)}</span>
          ${p.is_featured ? `<span style="font-size:0.625rem;background:#fef9c3;color:#92400e;padding:0.125rem 0.4rem;border-radius:4px;margin-left:0.375rem;font-weight:700;">★ UNGGULAN</span>` : ""}
        </td>
        <td><span class="badge-status badge-${p.tipe}">${p.tipe}</span></td>
        <td><span class="badge-status badge-${p.status}">${p.status}</span></td>
        <td style="color:var(--clr-text-muted);font-size:0.75rem;">${p.published_at ? formatDate(p.published_at) : "—"}</td>
        <td>
          <div class="action-btns">
            <button class="action-btn edit" onclick="openPostsForm(${p.id})" title="Edit">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="action-btn delete" onclick="deletePost(${p.id},'${escapeHtml(p.judul)}')" title="Hapus">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `).join("");
  }

  renderPagination("posts-pagination", total, POSTS_PER_PAGE, postsCurrentPage, (p) => {
    postsCurrentPage = p;
    renderPostsTable();
  });
}

function openPostsForm(id) {
  document.getElementById("posts-table-view").classList.add("hidden");
  document.getElementById("posts-form-view").classList.remove("hidden");

  if (id === null) {
    // CREATE mode
    document.getElementById("posts-form-title").textContent = "Tulis Konten Baru";
    document.getElementById("posts-form").reset();
    document.getElementById("post-id").value = "";
    if (quillPost) quillPost.root.innerHTML = "";
  } else {
    // EDIT mode — muat data lengkap
    loadPostForEdit(id);
  }
}

async function loadPostForEdit(id) {
  const { data, error } = await sb.from("posts").select("*").eq("id", id).single();
  if (error || !data) { showToast("error", "Gagal memuat data post."); return; }

  document.getElementById("posts-form-title").textContent = "Edit Konten";
  document.getElementById("post-id").value = data.id;
  document.getElementById("post-tipe").value = data.tipe;
  document.getElementById("post-status").value = data.status;
  document.getElementById("post-judul").value = data.judul;
  document.getElementById("post-slug").value = data.slug;
  document.getElementById("post-deskripsi").value = data.deskripsi_singkat;
  document.getElementById("post-gambar-url").value = data.gambar_url || "";
  document.getElementById("post-gambar-alt").value = data.gambar_alt || "";
  document.getElementById("post-featured").checked = data.is_featured;
  if (data.published_at) {
    document.getElementById("post-published-at").value = data.published_at.slice(0, 16);
  }
  if (quillPost) quillPost.root.innerHTML = data.isi_konten || "";
}

function closePostsForm() {
  document.getElementById("posts-table-view").classList.remove("hidden");
  document.getElementById("posts-form-view").classList.add("hidden");
}

async function savePost() {
  const submitBtn = document.getElementById("posts-submit-btn");
  const spinner = submitBtn.querySelector(".spinner");
  const btnSpan = submitBtn.querySelector("span:not(.spinner)");

  // Validasi Quill
  const isiKonten = quillPost?.root.innerHTML || "";
  document.getElementById("post-isi-konten").value = isiKonten;

  const id = document.getElementById("post-id").value;
  const judul = document.getElementById("post-judul").value.trim();
  const deskripsi = document.getElementById("post-deskripsi").value.trim();

  if (!judul || !deskripsi || isiKonten === "<p><br></p>" || !isiKonten) {
    showToast("error", "Harap isi semua kolom wajib (Judul, Deskripsi, dan Isi Konten).");
    return;
  }

  const payload = {
    tipe: document.getElementById("post-tipe").value,
    status: document.getElementById("post-status").value,
    judul,
    slug: document.getElementById("post-slug").value || generateSlug(judul),
    deskripsi_singkat: deskripsi,
    isi_konten: isiKonten,
    gambar_url: document.getElementById("post-gambar-url").value || null,
    gambar_alt: document.getElementById("post-gambar-alt").value || null,
    is_featured: document.getElementById("post-featured").checked,
    published_at: document.getElementById("post-published-at").value
      ? new Date(document.getElementById("post-published-at").value).toISOString()
      : null,
    dibuat_oleh: currentAdmin?.id || null,
  };

  btnSpan.textContent = "Menyimpan...";
  spinner.classList.remove("hidden");
  submitBtn.disabled = true;

  let error;
  if (id) {
    ({ error } = await sb.from("posts").update(payload).eq("id", id));
  } else {
    ({ error } = await sb.from("posts").insert(payload));
  }

  spinner.classList.add("hidden");
  btnSpan.textContent = "Simpan";
  submitBtn.disabled = false;

  if (error) {
    showToast("error", "Gagal menyimpan.", error.message);
  } else {
    showToast("success", id ? "Konten berhasil diperbarui." : "Konten baru berhasil disimpan.");
    closePostsForm();
    await loadPosts();
    loadOverviewStats();
  }
}

async function deletePost(id, judul) {
  const confirmed = await showConfirm(`Hapus "${judul}"?`, "Konten ini akan dihapus permanen dan tidak dapat dikembalikan.");
  if (!confirmed) return;

  const { error } = await sb.from("posts").delete().eq("id", id);
  if (error) {
    showToast("error", "Gagal menghapus post.", error.message);
  } else {
    showToast("success", "Post berhasil dihapus.");
    await loadPosts();
    loadOverviewStats();
  }
}

// ============================================================
// 9. CRUD — DIREKTORI GURU
// ============================================================
let guruData = [];
let guruFotoFile = null;

function setupGuruPage() {
  const btnCreate = document.getElementById("btn-create-guru");
  const cancelBtns = [
    document.getElementById("guru-form-cancel"),
    document.getElementById("guru-form-cancel-2"),
  ];
  const form = document.getElementById("guru-form");
  const searchInput = document.getElementById("guru-search");
  const filterStatus = document.getElementById("guru-filter-status");
  const fotoInput = document.getElementById("guru-foto-file");

  btnCreate.addEventListener("click", () => openGuruForm(null));
  cancelBtns.forEach(btn => btn.addEventListener("click", () => closeGuruForm()));
  form.addEventListener("submit", async (e) => { e.preventDefault(); await saveGuru(); });

  searchInput.addEventListener("input", renderGuruGrid);
  filterStatus.addEventListener("change", renderGuruGrid);

  // Preview foto profil
  fotoInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast("error", "Ukuran foto melebihi batas 2MB.");
      fotoInput.value = "";
      return;
    }

    guruFotoFile = file;
    const reader = new FileReader();
    reader.onload = (ev) => {
      document.getElementById("guru-foto-preview").src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  loadGuru();
}

async function loadGuru() {
  const { data, error } = await sb.from("guru")
    .select("*")
    .order("urutan_tampil", { ascending: true });

  if (error) { showToast("error", "Gagal memuat data guru."); return; }
  guruData = data || [];
  renderGuruGrid();
}

function renderGuruGrid() {
  const grid = document.getElementById("guru-grid");
  const search = document.getElementById("guru-search").value.toLowerCase();
  const statusFilter = document.getElementById("guru-filter-status").value;

  let filtered = guruData.filter(g => {
    const matchSearch = !search || g.nama.toLowerCase().includes(search) || g.jabatan.toLowerCase().includes(search);
    const matchStatus = statusFilter === "" || String(g.is_active) === statusFilter;
    return matchSearch && matchStatus;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="table-loading" style="grid-column:1/-1">Tidak ada data guru.</div>`;
    return;
  }

  grid.innerHTML = filtered.map(g => `
    <div class="guru-card">
      <div class="guru-card-img">
        <img src="${g.foto_profil_url || 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 100 100\'%3E%3Crect width=\'100\' height=\'100\' fill=\'%23e2e8f0\'/%3E%3Ctext x=\'50\' y=\'55\' text-anchor=\'middle\' font-size=\'30\' fill=\'%2394a3b8\'%3E%F0%9F%91%A4%3C/text%3E%3C/svg%3E'}" alt="${escapeHtml(g.nama)}" loading="lazy">
      </div>
      <div class="guru-card-body">
        <div class="guru-card-name">${escapeHtml(g.nama)}</div>
        <div class="guru-card-role">${escapeHtml(g.jabatan)}</div>
        ${g.mata_pelajaran?.length ? `<span class="guru-card-mapel">${g.mata_pelajaran[0]}</span>` : ""}
        <div class="guru-card-actions">
          <button class="action-btn edit" onclick="openGuruForm(${g.id})" title="Edit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="action-btn delete" onclick="deleteGuru(${g.id},'${escapeHtml(g.nama)}')" title="Hapus">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        </div>
      </div>
    </div>
  `).join("");
}

function openGuruForm(id) {
  guruFotoFile = null;
  document.getElementById("guru-table-view").classList.add("hidden");
  document.getElementById("guru-form-view").classList.remove("hidden");
  document.getElementById("guru-form").reset();
  document.getElementById("guru-foto-preview").src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23e2e8f0'/%3E%3Ctext x='50' y='55' text-anchor='middle' font-size='30' fill='%2394a3b8'%3E%F0%9F%91%A4%3C/text%3E%3C/svg%3E";

  if (id === null) {
    document.getElementById("guru-form-title").textContent = "Tambah Guru Baru";
    document.getElementById("guru-id").value = "";
    document.getElementById("guru-is-active").checked = true;
    document.getElementById("guru-urutan").value = 0;
  } else {
    loadGuruForEdit(id);
  }
}

async function loadGuruForEdit(id) {
  const { data } = await sb.from("guru").select("*").eq("id", id).single();
  if (!data) { showToast("error", "Gagal memuat data guru."); return; }

  document.getElementById("guru-form-title").textContent = "Edit Data Guru";
  document.getElementById("guru-id").value = data.id;
  document.getElementById("guru-nama").value = data.nama;
  document.getElementById("guru-nip").value = data.nip || "";
  document.getElementById("guru-email").value = data.email || "";
  document.getElementById("guru-jabatan").value = data.jabatan;
  document.getElementById("guru-jabatan-struktural").value = data.jabatan_struktural || "";
  document.getElementById("guru-pendidikan").value = data.pendidikan;
  document.getElementById("guru-urutan").value = data.urutan_tampil;
  document.getElementById("guru-is-active").checked = data.is_active;
  if (data.foto_profil_url) {
    document.getElementById("guru-foto-preview").src = data.foto_profil_url;
  }
}

function closeGuruForm() {
  document.getElementById("guru-table-view").classList.remove("hidden");
  document.getElementById("guru-form-view").classList.add("hidden");
}

async function saveGuru() {
  const submitBtn = document.getElementById("guru-submit-btn");
  const spinner = submitBtn.querySelector(".spinner");
  const btnSpan = submitBtn.querySelector("span:not(.spinner)");
  const id = document.getElementById("guru-id").value;

  btnSpan.textContent = "Menyimpan...";
  spinner.classList.remove("hidden");
  submitBtn.disabled = true;

  let fotoUrl = null;

  // Upload foto jika ada file baru
  if (guruFotoFile) {
    const fileName = `${Date.now()}_${generateSlug(document.getElementById("guru-nama").value)}.${guruFotoFile.name.split(".").pop()}`;
    const { data: uploadData, error: uploadError } = await sb.storage
      .from("images_profil")
      .upload(fileName, guruFotoFile, { upsert: true });

    if (uploadError) {
      showToast("error", "Gagal upload foto.", uploadError.message);
      spinner.classList.add("hidden");
      btnSpan.textContent = "Simpan Data";
      submitBtn.disabled = false;
      return;
    }

    const { data: publicUrl } = sb.storage.from("images_profil").getPublicUrl(uploadData.path);
    fotoUrl = publicUrl.publicUrl;
  }

  const payload = {
    nama: document.getElementById("guru-nama").value.trim(),
    nip: document.getElementById("guru-nip").value.trim() || null,
    email: document.getElementById("guru-email").value.trim() || null,
    jabatan: document.getElementById("guru-jabatan").value.trim(),
    jabatan_struktural: document.getElementById("guru-jabatan-struktural").value.trim() || null,
    pendidikan: document.getElementById("guru-pendidikan").value.trim(),
    urutan_tampil: parseInt(document.getElementById("guru-urutan").value) || 0,
    is_active: document.getElementById("guru-is-active").checked,
  };
  if (fotoUrl) payload.foto_profil_url = fotoUrl;

  let error;
  if (id) {
    ({ error } = await sb.from("guru").update(payload).eq("id", id));
  } else {
    ({ error } = await sb.from("guru").insert(payload));
  }

  spinner.classList.add("hidden");
  btnSpan.textContent = "Simpan Data";
  submitBtn.disabled = false;

  if (error) {
    showToast("error", "Gagal menyimpan.", error.message);
  } else {
    showToast("success", id ? "Data guru berhasil diperbarui." : "Guru baru berhasil ditambahkan.");
    closeGuruForm();
    await loadGuru();
    loadOverviewStats();
  }
}

async function deleteGuru(id, nama) {
  const confirmed = await showConfirm(`Hapus "${nama}"?`, "Data guru ini akan dihapus permanen.");
  if (!confirmed) return;
  const { error } = await sb.from("guru").delete().eq("id", id);
  if (error) {
    showToast("error", "Gagal menghapus.", error.message);
  } else {
    showToast("success", "Data guru berhasil dihapus.");
    await loadGuru();
    loadOverviewStats();
  }
}

// ============================================================
// 10. CRUD — DOKUMEN (Pusat Unduhan)
// ============================================================
let dokumenData = [];
let dokumenFile = null;

function setupDokumenPage() {
  const btnCreate = document.getElementById("btn-create-dokumen");
  const cancelBtns = [
    document.getElementById("dokumen-form-cancel"),
    document.getElementById("dokumen-form-cancel-2"),
  ];
  const form = document.getElementById("dokumen-form");
  const filterKat = document.getElementById("dokumen-filter-kategori");
  const fileInput = document.getElementById("dokumen-file");
  const dropzone = document.getElementById("dokumen-dropzone");

  btnCreate.addEventListener("click", () => openDokumenForm(null));
  cancelBtns.forEach(btn => btn.addEventListener("click", () => closeDokumenForm()));
  form.addEventListener("submit", async (e) => { e.preventDefault(); await saveDokumen(); });
  filterKat.addEventListener("change", renderDokumenTable);

  // File input change
  fileInput.addEventListener("change", (e) => handleDokumenFileSelect(e.target.files[0]));

  // Drag & drop
  ["dragenter", "dragover"].forEach(ev => {
    dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.add("drag-over"); });
  });
  ["dragleave", "drop"].forEach(ev => {
    dropzone.addEventListener(ev, () => dropzone.classList.remove("drag-over"));
  });
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleDokumenFileSelect(file);
  });

  loadDokumen();
}

function handleDokumenFileSelect(file) {
  if (!file) return;
  const MAX_MB = 5;
  if (file.size > MAX_MB * 1024 * 1024) {
    showToast("error", `File terlalu besar. Maksimal ${MAX_MB}MB.`);
    return;
  }
  dokumenFile = file;
  const ext = file.name.split(".").pop().toUpperCase();
  const sizeKb = Math.round(file.size / 1024);

  const preview = document.getElementById("dokumen-file-preview");
  preview.innerHTML = `
    <span class="file-preview-icon">${ext === "PDF" ? "📄" : ext === "DOCX" ? "📝" : ext === "XLSX" ? "📊" : "📁"}</span>
    <span class="file-preview-name">${escapeHtml(file.name)}</span>
    <span class="file-preview-size">${sizeKb} KB</span>
  `;
  preview.classList.remove("hidden");
}

async function loadDokumen() {
  const { data, error } = await sb.from("dokumen").select("*").order("created_at", { ascending: false });
  if (error) { showToast("error", "Gagal memuat dokumen."); return; }
  dokumenData = data || [];
  renderDokumenTable();
}

function renderDokumenTable() {
  const tbody = document.getElementById("dokumen-tbody");
  const filter = document.getElementById("dokumen-filter-kategori").value;

  const filtered = filter ? dokumenData.filter(d => d.kategori === filter) : dokumenData;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="table-loading">Tidak ada dokumen.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(d => `
    <tr>
      <td>
        <a href="${d.file_url}" target="_blank" style="font-weight:600;color:var(--emerald-700)">${escapeHtml(d.nama_dokumen)}</a>
      </td>
      <td><span class="badge-status">${d.kategori || "—"}</span></td>
      <td>${d.tipe_file || "—"}</td>
      <td style="color:var(--clr-text-muted)">${d.ukuran_file_kb ? d.ukuran_file_kb + " KB" : "—"}</td>
      <td style="color:var(--clr-text-muted)">${d.download_count ?? 0}×</td>
      <td>
        <div class="action-btns">
          <button class="action-btn edit" onclick="openDokumenForm(${d.id})" title="Edit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="action-btn delete" onclick="deleteDokumen(${d.id},'${escapeHtml(d.nama_dokumen)}')" title="Hapus">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        </div>
      </td>
    </tr>
  `).join("");
}

function openDokumenForm(id) {
  dokumenFile = null;
  document.getElementById("dokumen-table-view").classList.add("hidden");
  document.getElementById("dokumen-form-view").classList.remove("hidden");
  document.getElementById("dokumen-file-preview").classList.add("hidden");

  if (id === null) {
    document.getElementById("dokumen-form-title").textContent = "Upload Dokumen Baru";
    document.getElementById("dokumen-form").reset();
    document.getElementById("dokumen-id").value = "";
  } else {
    loadDokumenForEdit(id);
  }
}

async function loadDokumenForEdit(id) {
  const { data } = await sb.from("dokumen").select("*").eq("id", id).single();
  if (!data) return;
  document.getElementById("dokumen-form-title").textContent = "Edit Dokumen";
  document.getElementById("dokumen-id").value = data.id;
  document.getElementById("dokumen-nama").value = data.nama_dokumen;
  document.getElementById("dokumen-kategori").value = data.kategori || "lainnya";
  document.getElementById("dokumen-tahun").value = data.tahun_ajaran || "";
  document.getElementById("dokumen-is-active").checked = data.is_active;
  document.getElementById("dokumen-file-url").value = data.file_url;
}

function closeDokumenForm() {
  document.getElementById("dokumen-table-view").classList.remove("hidden");
  document.getElementById("dokumen-form-view").classList.add("hidden");
}

async function saveDokumen() {
  const submitBtn = document.getElementById("dokumen-submit-btn");
  const spinner = submitBtn.querySelector(".spinner");
  const btnSpan = submitBtn.querySelector("span:not(.spinner)");
  const id = document.getElementById("dokumen-id").value;

  const namaDokumen = document.getElementById("dokumen-nama").value.trim();
  if (!namaDokumen) { showToast("error", "Nama dokumen wajib diisi."); return; }

  btnSpan.textContent = "Mengupload...";
  spinner.classList.remove("hidden");
  submitBtn.disabled = true;

  let fileUrl = document.getElementById("dokumen-file-url").value;
  let tipeFile = null;
  let ukuranKb = null;

  // Upload file jika ada
  if (dokumenFile) {
    const ext = dokumenFile.name.split(".").pop();
    const fileName = `${Date.now()}_${generateSlug(namaDokumen)}.${ext}`;
    const { data: uploadData, error: uploadError } = await sb.storage
      .from("dokumen_publik")
      .upload(fileName, dokumenFile, { upsert: true });

    if (uploadError) {
      showToast("error", "Gagal mengupload file.", uploadError.message);
      btnSpan.textContent = "Simpan & Upload";
      spinner.classList.add("hidden");
      submitBtn.disabled = false;
      return;
    }

    const { data: pub } = sb.storage.from("dokumen_publik").getPublicUrl(uploadData.path);
    fileUrl = pub.publicUrl;
    tipeFile = ext.toUpperCase();
    ukuranKb = Math.round(dokumenFile.size / 1024);
  }

  if (!fileUrl) { showToast("error", "Tidak ada file dokumen yang tersedia."); return; }

  const payload = {
    nama_dokumen: namaDokumen,
    file_url: fileUrl,
    kategori: document.getElementById("dokumen-kategori").value,
    tahun_ajaran: document.getElementById("dokumen-tahun").value || null,
    is_active: document.getElementById("dokumen-is-active").checked,
    tipe_file: tipeFile,
    ukuran_file_kb: ukuranKb,
  };

  let error;
  if (id) {
    ({ error } = await sb.from("dokumen").update(payload).eq("id", id));
  } else {
    ({ error } = await sb.from("dokumen").insert(payload));
  }

  btnSpan.textContent = "Simpan & Upload";
  spinner.classList.add("hidden");
  submitBtn.disabled = false;

  if (error) {
    showToast("error", "Gagal menyimpan.", error.message);
  } else {
    showToast("success", id ? "Dokumen diperbarui." : "Dokumen berhasil diupload.");
    closeDokumenForm();
    await loadDokumen();
    loadOverviewStats();
  }
}

async function deleteDokumen(id, nama) {
  const confirmed = await showConfirm(`Hapus "${nama}"?`, "File dokumen ini akan dihapus permanen.");
  if (!confirmed) return;
  const { error } = await sb.from("dokumen").delete().eq("id", id);
  if (error) { showToast("error", "Gagal menghapus.", error.message); }
  else { showToast("success", "Dokumen dihapus."); await loadDokumen(); }
}

// ============================================================
// 11. CRUD — HALAMAN STATIS
// ============================================================
function setupHalamanPage() {
  const cancelBtns = [
    document.getElementById("halaman-form-cancel"),
    document.getElementById("halaman-form-cancel-2"),
  ];
  const form = document.getElementById("halaman-form");

  cancelBtns.forEach(btn => btn.addEventListener("click", () => closeHalamanForm()));
  form.addEventListener("submit", async (e) => { e.preventDefault(); await saveHalaman(); });

  loadHalaman();
}

async function loadHalaman() {
  const { data, error } = await sb.from("halaman_statis").select("*").order("urutan_menu");
  if (error) { showToast("error", "Gagal memuat halaman statis."); return; }

  const tbody = document.getElementById("halaman-tbody");
  if (!data || data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="table-loading">Tidak ada data.</td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(h => `
    <tr>
      <td style="font-weight:600;color:var(--clr-text-primary)">${escapeHtml(h.judul_halaman)}</td>
      <td><code style="font-size:0.75rem;background:var(--slate-100);padding:0.125rem 0.375rem;border-radius:4px;">${h.slug}</code></td>
      <td><span class="badge-status ${h.is_published ? 'badge-published' : 'badge-archived'}">${h.is_published ? "Aktif" : "Tersembunyi"}</span></td>
      <td style="color:var(--clr-text-muted);font-size:0.75rem">${formatDate(h.updated_at)}</td>
      <td>
        <button class="action-btn edit" onclick="openHalamanForm(${h.id})" title="Edit">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
      </td>
    </tr>
  `).join("");
}

function openHalamanForm(id) {
  document.getElementById("halaman-table-view").classList.add("hidden");
  document.getElementById("halaman-form-view").classList.remove("hidden");
  loadHalamanForEdit(id);
}

async function loadHalamanForEdit(id) {
  const { data } = await sb.from("halaman_statis").select("*").eq("id", id).single();
  if (!data) return;

  document.getElementById("halaman-form-title").textContent = `Edit: ${data.judul_halaman}`;
  document.getElementById("halaman-id").value = data.id;
  document.getElementById("halaman-judul").value = data.judul_halaman;
  document.getElementById("halaman-meta").value = data.meta_description || "";
  document.getElementById("halaman-is-published").checked = data.is_published;
  if (quillHalaman) quillHalaman.root.innerHTML = data.isi_konten || "";
}

function closeHalamanForm() {
  document.getElementById("halaman-table-view").classList.remove("hidden");
  document.getElementById("halaman-form-view").classList.add("hidden");
}

async function saveHalaman() {
  const submitBtn = document.getElementById("halaman-submit-btn");
  const spinner = submitBtn.querySelector(".spinner");
  const btnSpan = submitBtn.querySelector("span:not(.spinner)");
  const id = document.getElementById("halaman-id").value;

  const isiKonten = quillHalaman?.root.innerHTML || "";
  if (isiKonten === "<p><br></p>") { showToast("error", "Isi konten tidak boleh kosong."); return; }

  btnSpan.textContent = "Menyimpan...";
  spinner.classList.remove("hidden");
  submitBtn.disabled = true;

  const payload = {
    judul_halaman: document.getElementById("halaman-judul").value.trim(),
    isi_konten: isiKonten,
    meta_description: document.getElementById("halaman-meta").value.trim() || null,
    is_published: document.getElementById("halaman-is-published").checked,
  };

  const { error } = await sb.from("halaman_statis").update(payload).eq("id", id);

  btnSpan.textContent = "Simpan Perubahan";
  spinner.classList.add("hidden");
  submitBtn.disabled = false;

  if (error) { showToast("error", "Gagal menyimpan.", error.message); }
  else {
    showToast("success", "Halaman statis berhasil diperbarui.");
    closeHalamanForm();
    await loadHalaman();
  }
}

// ============================================================
// 12. KOTAK MASUK (pesan_masuk)
// ============================================================
let pesanData = [];
let pesanFilterStatus = "";

function setupPesanPage() {
  const filterBtns = document.querySelectorAll(".inbox-filter-btn");
  filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      filterBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      pesanFilterStatus = btn.dataset.status;
      renderPesanList();
    });
  });
  loadPesan();
}

async function loadPesan() {
  const { data, error } = await sb.from("pesan_masuk")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) { showToast("error", "Gagal memuat pesan."); return; }
  pesanData = data || [];
  renderPesanList();
  loadOverviewStats();
}

function renderPesanList() {
  const container = document.getElementById("pesan-items");
  const filtered = pesanFilterStatus
    ? pesanData.filter(p => p.status === pesanFilterStatus)
    : pesanData;

  if (filtered.length === 0) {
    container.innerHTML = `<div class="table-loading" style="padding:2rem">Tidak ada pesan.</div>`;
    return;
  }

  container.innerHTML = filtered.map(p => `
    <div class="inbox-item ${p.status === "baru" ? "unread" : ""}" 
         onclick="openPesan(${p.id})" 
         data-pesan-id="${p.id}">
      <div class="inbox-item-name">${escapeHtml(p.nama_pengirim)}</div>
      <div class="inbox-item-subject">${escapeHtml(p.subjek || "(Tanpa subjek)")}</div>
      <div class="inbox-item-meta">
        <span class="inbox-item-date">${formatDate(p.created_at)}</span>
        <span class="badge-status badge-${p.status}">${p.status}</span>
      </div>
    </div>
  `).join("");
}

async function openPesan(id) {
  const pesan = pesanData.find(p => p.id === id);
  if (!pesan) return;

  // Tandai aktif
  document.querySelectorAll(".inbox-item").forEach(el => {
    el.classList.toggle("active", el.dataset.pesanId == id);
  });

  // Render detail
  const detail = document.getElementById("pesan-detail");
  detail.innerHTML = `
    <div class="inbox-detail-content">
      <div class="inbox-detail-header">
        <div class="inbox-detail-subject">${escapeHtml(pesan.subjek || "(Tanpa subjek)")}</div>
        <div class="inbox-detail-meta">
          <div><strong>Dari:</strong> ${escapeHtml(pesan.nama_pengirim)}</div>
          <div><strong>Email:</strong> <a href="mailto:${pesan.email}" style="color:var(--emerald-700)">${pesan.email}</a></div>
          ${pesan.no_telepon ? `<div><strong>Telepon:</strong> ${escapeHtml(pesan.no_telepon)}</div>` : ""}
          <div><strong>Dikirim:</strong> ${formatDateTime(pesan.created_at)}</div>
        </div>
      </div>
      <div class="inbox-detail-body">${escapeHtml(pesan.isi_pesan)}</div>
      <div class="inbox-detail-actions">
        <button class="btn btn-outline btn-sm" onclick="tandaiPesan(${pesan.id},'dibaca')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:0.9rem;height:0.9rem"><polyline points="20 6 9 17 4 12"/></svg>
          Tandai Dibaca
        </button>
        <button class="btn btn-primary btn-sm" onclick="tandaiPesan(${pesan.id},'direspons')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:0.9rem;height:0.9rem"><path d="M22 2L11 13"/><path d="M22 2L15 22l-4-9-9-4 20-7z"/></svg>
          Tandai Direspons
        </button>
        <button class="btn btn-ghost btn-sm" style="color:var(--red-500)" onclick="deletePesan(${pesan.id})">
          Hapus
        </button>
      </div>
    </div>
  `;

  // Auto-mark sebagai dibaca jika status masih "baru"
  if (pesan.status === "baru") {
    await tandaiPesan(id, "dibaca", false);
  }
}

async function tandaiPesan(id, status, showToastNotif = true) {
  const payload = { status };
  if (status === "direspons") payload.responded_at = new Date().toISOString();

  const { error } = await sb.from("pesan_masuk").update(payload).eq("id", id);
  if (error) { showToast("error", "Gagal mengubah status pesan."); return; }

  const idx = pesanData.findIndex(p => p.id === id);
  if (idx > -1) pesanData[idx].status = status;
  renderPesanList();
  loadOverviewStats();
  if (showToastNotif) showToast("success", `Pesan ditandai sebagai "${status}".`);
}

async function deletePesan(id) {
  const confirmed = await showConfirm("Hapus Pesan?", "Pesan ini akan dihapus secara permanen.");
  if (!confirmed) return;
  const { error } = await sb.from("pesan_masuk").delete().eq("id", id);
  if (error) { showToast("error", "Gagal menghapus."); return; }

  pesanData = pesanData.filter(p => p.id !== id);
  renderPesanList();
  document.getElementById("pesan-detail").innerHTML = `
    <div class="inbox-empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      <p>Pilih pesan untuk membaca detailnya</p>
    </div>`;
  showToast("success", "Pesan dihapus.");
  loadOverviewStats();
}

// ============================================================
// 13. MEDIA LIBRARY
// ============================================================
function setupMediaPage() {
  const bucketTabs = document.querySelectorAll(".bucket-tab");
  const mediaInput = document.getElementById("media-file-input");
  const mediaDropzone = document.getElementById("media-dropzone");

  bucketTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      bucketTabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      activeBucket = tab.dataset.bucket;
      loadMediaFiles();
    });
  });

  mediaInput.addEventListener("change", async (e) => {
    const files = Array.from(e.target.files);
    for (const file of files) { await uploadMediaFile(file); }
    mediaInput.value = "";
    await loadMediaFiles();
  });

  // Drag & drop
  ["dragenter", "dragover"].forEach(ev => {
    mediaDropzone.addEventListener(ev, (e) => { e.preventDefault(); mediaDropzone.classList.add("drag-over"); });
  });
  ["dragleave", "drop"].forEach(ev => {
    mediaDropzone.addEventListener(ev, () => mediaDropzone.classList.remove("drag-over"));
  });
  mediaDropzone.addEventListener("drop", async (e) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    for (const file of files) { await uploadMediaFile(file); }
    await loadMediaFiles();
  });

  loadMediaFiles();
}

async function uploadMediaFile(file) {
  const isDoc = ["pdf", "docx", "xlsx", "pptx", "zip"].some(ext => file.name.toLowerCase().endsWith(ext));
  const maxMB = isDoc ? 5 : 2;

  if (file.size > maxMB * 1024 * 1024) {
    showToast("error", `${file.name} melebihi batas ${maxMB}MB.`);
    return;
  }

  const fileName = `${Date.now()}_${file.name.replace(/\s+/g, "_")}`;
  const { error } = await sb.storage.from(activeBucket).upload(fileName, file, { upsert: false });

  if (error) {
    showToast("error", `Gagal upload ${file.name}.`, error.message);
  } else {
    showToast("success", `${file.name} berhasil diupload.`);
  }
}

async function loadMediaFiles() {
  const grid = document.getElementById("media-grid");
  grid.innerHTML = `<div class="table-loading" style="grid-column:1/-1">Memuat file...</div>`;

  const { data, error } = await sb.storage.from(activeBucket).list("", {
    sortBy: { column: "created_at", order: "desc" }
  });

  if (error || !data) {
    grid.innerHTML = `<div class="table-loading" style="grid-column:1/-1">Gagal memuat file.</div>`;
    return;
  }

  const files = data.filter(f => f.name !== ".emptyFolderPlaceholder");

  if (files.length === 0) {
    grid.innerHTML = `<div class="table-loading" style="grid-column:1/-1">Bucket ini masih kosong.</div>`;
    return;
  }

  grid.innerHTML = files.map(file => {
    const { data: pub } = sb.storage.from(activeBucket).getPublicUrl(file.name);
    const url = pub.publicUrl;
    const isImg = /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(file.name);
    const ext = file.name.split(".").pop().toUpperCase();
    const icon = { PDF: "📄", DOCX: "📝", XLSX: "📊", ZIP: "📁", PPTX: "📊" }[ext] || "📎";

    return `
      <div class="media-item">
        <div class="media-thumb">
          ${isImg
        ? `<img src="${url}" alt="${escapeHtml(file.name)}" loading="lazy">`
        : `<div class="doc-icon">${icon}</div>`}
        </div>
        <div class="media-item-name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</div>
        <div class="media-item-actions">
          <button class="media-copy-btn" onclick="copyToClipboard('${url}','Link disalin!')">Salin Link</button>
          <button class="media-del-btn" onclick="deleteMediaFile('${escapeHtml(file.name)}')">Hapus</button>
        </div>
      </div>
    `;
  }).join("");
}

async function deleteMediaFile(fileName) {
  const confirmed = await showConfirm("Hapus File?", `"${fileName}" akan dihapus permanen dari Storage.`);
  if (!confirmed) return;

  const { error } = await sb.storage.from(activeBucket).remove([fileName]);
  if (error) { showToast("error", "Gagal menghapus file.", error.message); }
  else { showToast("success", "File dihapus."); await loadMediaFiles(); }
}

// ============================================================
// 14. PENGATURAN SITUS
// ============================================================
function setupPengaturanPage() {
  loadPengaturan();
}

async function loadPengaturan() {
  const { data, error } = await sb.from("pengaturan_situs").select("*").order("grup");
  if (error) { showToast("error", "Gagal memuat pengaturan."); return; }

  const container = document.getElementById("pengaturan-groups");
  if (!data || data.length === 0) {
    container.innerHTML = `<div class="table-loading">Tidak ada pengaturan.</div>`;
    return;
  }

  // Group by 'grup'
  const groups = {};
  data.forEach(item => {
    const g = item.grup || "lainnya";
    if (!groups[g]) groups[g] = [];
    groups[g].push(item);
  });

  container.innerHTML = Object.entries(groups).map(([grupName, items]) => `
    <div class="pengaturan-group">
      <div class="pengaturan-group-header">${grupName}</div>
      ${items.map(item => `
        <div class="pengaturan-row">
          <div class="pengaturan-label">${escapeHtml(item.label)}</div>
          <input 
            type="${item.tipe_data === 'email' ? 'email' : item.tipe_data === 'url' ? 'url' : 'text'}"
            class="form-input pengaturan-input"
            data-id="${item.id}"
            value="${escapeHtml(item.nilai)}"
          >
          <button class="pengaturan-save-btn" onclick="savePengaturan(${item.id}, this)">Simpan</button>
        </div>
      `).join("")}
    </div>
  `).join("");
}

async function savePengaturan(id, btn) {
  const input = btn.previousElementSibling;
  const nilai = input.value.trim();
  const originalText = btn.textContent;
  btn.textContent = "...";
  btn.disabled = true;

  const { error } = await sb.from("pengaturan_situs").update({ nilai }).eq("id", id);
  btn.textContent = originalText;
  btn.disabled = false;

  if (error) { showToast("error", "Gagal menyimpan.", error.message); }
  else { showToast("success", "Pengaturan berhasil disimpan."); }
}

// ============================================================
// 15. AGENDA
// ============================================================
function setupAgendaPage() {
  loadAgenda();
}

async function loadAgenda() {
  const { data, error } = await sb.from("agenda")
    .select("*")
    .order("tanggal_mulai", { ascending: true });

  const tbody = document.getElementById("agenda-tbody");
  if (error || !data) {
    tbody.innerHTML = `<tr><td colspan="6" class="table-loading">Gagal memuat agenda.</td></tr>`;
    return;
  }

  if (data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="table-loading">Belum ada agenda.</td></tr>`;
    return;
  }

  const typeColors = { akademik: "badge-published", spmb: "badge-baru", kesiswaan: "badge-dibaca", libur: "badge-archived", lainnya: "badge-draft" };

  tbody.innerHTML = data.map(a => `
    <tr>
      <td style="font-weight:600;color:var(--clr-text-primary)">${escapeHtml(a.judul_kegiatan)}</td>
      <td><span class="badge-status ${typeColors[a.tipe] || ''}">${a.tipe}</span></td>
      <td style="font-size:0.75rem;color:var(--clr-text-muted)">${formatDate(a.tanggal_mulai)}</td>
      <td style="font-size:0.75rem;color:var(--clr-text-muted)">${formatDate(a.tanggal_selesai)}</td>
      <td style="color:var(--clr-text-muted)">${a.lokasi || "—"}</td>
      <td>
        <button class="action-btn delete" onclick="deleteAgenda(${a.id},'${escapeHtml(a.judul_kegiatan)}')" title="Hapus">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
        </button>
      </td>
    </tr>
  `).join("");
}

async function deleteAgenda(id, judul) {
  const confirmed = await showConfirm(`Hapus agenda "${judul}"?`, "Agenda ini akan dihapus permanen.");
  if (!confirmed) return;
  const { error } = await sb.from("agenda").delete().eq("id", id);
  if (error) { showToast("error", "Gagal menghapus agenda."); }
  else { showToast("success", "Agenda dihapus."); await loadAgenda(); }
}

// ============================================================
// 16. GALERI
// ============================================================
function setupGaleriPage() {
  loadGaleri();
}

async function loadGaleri() {
  const { data, error } = await sb.from("galeri").select("*").order("created_at", { ascending: false });
  const grid = document.getElementById("galeri-grid");

  if (error || !data) {
    grid.innerHTML = `<div class="table-loading" style="grid-column:1/-1">Gagal memuat galeri.</div>`;
    return;
  }
  if (data.length === 0) {
    grid.innerHTML = `<div class="table-loading" style="grid-column:1/-1">Galeri masih kosong.</div>`;
    return;
  }

  grid.innerHTML = data.map(g => `
    <div class="galeri-item">
      <div class="galeri-thumb">
        <img src="${g.thumbnail_url || g.media_url}" alt="${escapeHtml(g.judul)}" loading="lazy">
      </div>
      <div class="galeri-body">
        <div class="galeri-title">${escapeHtml(g.judul)}</div>
        <div class="galeri-actions">
          <button class="action-btn delete" onclick="deleteGaleri(${g.id},'${escapeHtml(g.judul)}')" title="Hapus">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        </div>
      </div>
    </div>
  `).join("");
}

async function deleteGaleri(id, judul) {
  const confirmed = await showConfirm(`Hapus "${judul}"?`, "Item galeri ini akan dihapus permanen.");
  if (!confirmed) return;
  const { error } = await sb.from("galeri").delete().eq("id", id);
  if (error) { showToast("error", "Gagal menghapus."); }
  else { showToast("success", "Item galeri dihapus."); await loadGaleri(); }
}

// ============================================================
// 17. CONFIRM MODAL
// ============================================================
function setupConfirmModal() {
  document.getElementById("confirm-cancel").addEventListener("click", () => {
    if (confirmResolve) { confirmResolve(false); confirmResolve = null; }
    document.getElementById("confirm-modal").classList.add("hidden");
  });

  document.getElementById("confirm-ok").addEventListener("click", () => {
    if (confirmResolve) { confirmResolve(true); confirmResolve = null; }
    document.getElementById("confirm-modal").classList.add("hidden");
  });
}

function showConfirm(title, message) {
  return new Promise((resolve) => {
    confirmResolve = resolve;
    document.getElementById("confirm-title").textContent = title;
    document.getElementById("confirm-message").textContent = message;
    document.getElementById("confirm-modal").classList.remove("hidden");
  });
}

// ============================================================
// 18. TOAST NOTIFICATION SYSTEM
// ============================================================
function showToast(type, title, message = "") {
  const container = document.getElementById("toast-container");
  const icons = {
    success: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:0.75rem;height:0.75rem"><polyline points="20 6 9 17 4 12"/></svg>`,
    error: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:0.75rem;height:0.75rem"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:0.75rem;height:0.75rem"><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  };

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <div class="toast-icon">${icons[type] || icons.info}</div>
    <div class="toast-body">
      <div class="toast-title">${escapeHtml(title)}</div>
      ${message ? `<div class="toast-message">${escapeHtml(message)}</div>` : ""}
    </div>
    <button class="toast-close" onclick="dismissToast(this.closest('.toast'))">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </button>
  `;

  container.appendChild(toast);

  const timer = setTimeout(() => dismissToast(toast), 6000);
  toast.dataset.timer = timer;
}

function dismissToast(toast) {
  if (!toast) return;
  clearTimeout(parseInt(toast.dataset.timer));
  toast.classList.add("removing");
  toast.addEventListener("animationend", () => toast.remove());
}

// ============================================================
// 19. PAGINATION HELPER
// ============================================================
function renderPagination(containerId, total, perPage, currentPage, onPageChange) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const totalPages = Math.ceil(total / perPage);
  if (totalPages <= 1) { container.innerHTML = ""; return; }

  let html = `
    <button class="page-btn" ${currentPage <= 1 ? "disabled" : ""} onclick="(${onPageChange})(${currentPage - 1})">‹</button>
  `;

  for (let i = 1; i <= totalPages; i++) {
    if (totalPages > 7 && i > 2 && i < totalPages - 1 && Math.abs(i - currentPage) > 1) {
      if (i === 3 || i === totalPages - 2) html += `<span style="padding:0 0.25rem;color:var(--clr-text-hint)">…</span>`;
      continue;
    }
    html += `<button class="page-btn ${i === currentPage ? "active" : ""}" onclick="(${onPageChange})(${i})">${i}</button>`;
  }

  html += `
    <button class="page-btn" ${currentPage >= totalPages ? "disabled" : ""} onclick="(${onPageChange})(${currentPage + 1})">›</button>
  `;

  container.innerHTML = html;
}

// ============================================================
// 20. UTILITAS
// ============================================================
function generateSlug(text) {
  return text.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

async function copyToClipboard(text, successMsg = "Disalin!") {
  try {
    await navigator.clipboard.writeText(text);
    showToast("success", successMsg, text.slice(0, 60) + (text.length > 60 ? "..." : ""));
  } catch {
    showToast("error", "Gagal menyalin ke clipboard.");
  }
}

// Expose fungsi yang dipanggil via onclick di HTML
window.openPostsForm = openPostsForm;
window.deletePost = deletePost;
window.openGuruForm = openGuruForm;
window.deleteGuru = deleteGuru;
window.openDokumenForm = openDokumenForm;
window.deleteDokumen = deleteDokumen;
window.openHalamanForm = openHalamanForm;
window.openPesan = openPesan;
window.tandaiPesan = tandaiPesan;
window.deletePesan = deletePesan;
window.deleteMediaFile = deleteMediaFile;
window.copyToClipboard = copyToClipboard;
window.savePengaturan = savePengaturan;
window.deleteAgenda = deleteAgenda;
window.deleteGaleri = deleteGaleri;
window.dismissToast = dismissToast;
