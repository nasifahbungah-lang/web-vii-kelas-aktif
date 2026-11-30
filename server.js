require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const UPLOAD_DIR = path.join(ROOT, "public", "uploads");
const DB_FILE = path.join(DATA_DIR, "db.json");
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || "class-assets";
const useSupabase = Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
const supabase = useSupabase ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

if (!process.env.NETLIFY && !process.env.VERCEL) {
  for (const dir of [DATA_DIR, UPLOAD_DIR]) fs.mkdirSync(dir, { recursive: true });
}

const initialData = {
  className: process.env.CLASS_NAME || "VIII KELAS AKTIF",
  teacher: "Nama Wali Kelas",
  structure: [
    { role: "Ketua Kelas", name: "Nama Ketua" },
    { role: "Wakil Ketua", name: "Nama Wakil" },
    { role: "Sekretaris", name: "Nama Sekretaris" },
    { role: "Bendahara", name: "Nama Bendahara" }
  ],
  students: Array.from({ length: 17 }, (_, i) => ({
    id: i + 1,
    name: `Nama Siswa ${i + 1}`,
    number: String(i + 1).padStart(2, "0"),
    note: "—"
  })),
  piket: [
    { day: "Sabtu", names: "Nama Siswa 1, Nama Siswa 2, Nama Siswa 3" },
    { day: "Ahad", names: "Nama Siswa 4, Nama Siswa 5, Nama Siswa 6" },
    { day: "Senin", names: "Nama Siswa 7, Nama Siswa 8, Nama Siswa 9" },
    { day: "Selasa", names: "Nama Siswa 10, Nama Siswa 11, Nama Siswa 12" },
    { day: "Rabu", names: "Nama Siswa 13, Nama Siswa 14" },
    { day: "Kamis", names: "Nama Siswa 15, Nama Siswa 16, Nama Siswa 17" }
  ],
  lessons: [
    { day: "Senin", time: "07.00–08.30", subject: "Matematika", teacher: "Nama Guru" },
    { day: "Selasa", time: "07.00–08.30", subject: "Bahasa Indonesia", teacher: "Nama Guru" },
    { day: "Rabu", time: "07.00–08.30", subject: "IPA", teacher: "Nama Guru" },
    { day: "Kamis", time: "07.00–08.30", subject: "Bahasa Inggris", teacher: "Nama Guru" }
  ],
  extras: [
    { day: "Kamis", name: "Muhadhoroh", time: "12.00 hingga selesai", note: "Setelah sekolah" },
    { day: "Ahad", name: "Hizbul Wathan", time: "12.00 hingga selesai", note: "Setelah sekolah" }
  ],
  attendance: [],
  memories: [],
  music: []
};

function normalizeDB(input = {}) {
  const data = { ...initialData, ...input };

  for (const key of [
    "structure", "students", "piket", "lessons",
    "extras", "attendance", "memories", "music"
  ]) {
    if (!Array.isArray(data[key])) {
      data[key] = initialData[key].map(item =>
        item && typeof item === "object" ? { ...item } : item
      );
    }
  }

  data.className = safeText(data.className, 100, "VIII KELAS HEBAT");
  return data;
}

function readLocalDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
  }
  const raw = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  return normalizeDB(raw);
}

async function getDB() {
  if (!useSupabase) return readLocalDB();
  const { data, error } = await supabase.from("class_data").select("data").eq("id", "main").maybeSingle();
  if (error) throw error;
  if (!data) {
    const { error: insertError } = await supabase.from("class_data").upsert({ id: "main", data: initialData });
    if (insertError) throw insertError;
    return initialData;
  }
  return normalizeDB(data.data || initialData);return normalizeDB(data.data || initialData);
}
async function saveDB(db) {
  if (!useSupabase) {
    const temp = DB_FILE + ".tmp";
    fs.writeFileSync(temp, JSON.stringify(db, null, 2));
    fs.renameSync(temp, DB_FILE);
    return;
  }
  const { error } = await supabase.from("class_data").upsert({ id: "main", data: db, updated_at: new Date().toISOString() });
  if (error) throw error;
}

app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: { directives: {
  defaultSrc: ["'self'"], scriptSrc: ["'self'", "'wasm-unsafe-eval'"], styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
  fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"], imgSrc: ["'self'", "data:", "https:"],
  mediaSrc: ["'self'", "blob:", "https:"], connectSrc: ["'self'", "https:"], objectSrc: ["'none'"], frameAncestors: ["'none'"], upgradeInsecureRequests: null
} }, crossOriginEmbedderPolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(ROOT, "public"), { extensions: ["html"] }));
app.use("/uploads", express.static(UPLOAD_DIR, { fallthrough: false, dotfiles: "deny" }));
app.use("/api", rateLimit({ windowMs: 60 * 1000, limit: 180, standardHeaders: "draft-7", legacyHeaders: false }));

const allowedMime = new Set(["image/jpeg", "image/png", "image/gif", "image/webp", "audio/mpeg", "audio/ogg", "audio/wav", "audio/mp4", "audio/aac", "audio/x-wav"]);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 1 }, fileFilter: (_req, file, cb) => cb(allowedMime.has(file.mimetype) ? null : new Error("Format file tidak didukung."), allowedMime.has(file.mimetype)) });
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const safeText = (v, max, fallback = "") => String(v ?? fallback).trim().slice(0, max);

async function saveUpload(file) {
  const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "").slice(0, 12);
  const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  if (useSupabase) {
    const { error } = await supabase.storage.from(SUPABASE_BUCKET).upload(name, file.buffer, { contentType: file.mimetype, upsert: false });
    if (error) throw error;
    return supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(name).data.publicUrl;
  }
  fs.writeFileSync(path.join(UPLOAD_DIR, name), file.buffer);
  return `/uploads/${name}`;
}
async function removeUpload(url) {
  if (!url) return;
  if (useSupabase && url.includes("/storage/v1/object/public/" + SUPABASE_BUCKET + "/")) {
    const name = decodeURIComponent(url.split("/storage/v1/object/public/" + SUPABASE_BUCKET + "/")[1].split("?")[0]);
    const { error } = await supabase.storage.from(SUPABASE_BUCKET).remove([name]);
    if (error) console.error("Gagal menghapus file Storage:", error.message);
  } else if (!useSupabase && url.startsWith("/uploads/")) {
    const file = path.join(UPLOAD_DIR, path.basename(url));
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
}


app.post("/api/spotify", wrap(async (req, res) => {
  const yts = require("yt-search");
  const query = String(req.body?.query || "").trim();

  if (!query) {
    return res.status(400).json({
      success: false,
      error: "Masukkan judul lagu atau kata pencarian."
    });
  }

  const result = await yts(query);
  const videos = (result.videos || []).slice(0, 10).map(item => ({
    title: item.title,
    url: item.url,
    thumbnail: item.thumbnail,
    duration: item.duration?.timestamp || "",
    views: item.views || 0,
    author: item.author?.name || "YouTube"
  }));

  res.json({ success: true, results: videos });
}));


app.post("/api/auvalys-poster", upload.single("file"), wrap(async (req, res) => {
  if (!req.file || !req.file.mimetype.startsWith("image/")) {
    return res.status(400).json({ error: "Pilih foto yang valid." });
  }

  let songs;
  try {
    songs = JSON.parse(req.body.songs || "[]");
  } catch {
    return res.status(400).json({ error: "Format daftar lagu tidak valid." });
  }

  if (!Array.isArray(songs) || songs.length < 1 || songs.length > 5) {
    return res.status(400).json({ error: "Masukkan 1 sampai 5 judul lagu." });
  }

  songs = songs.map(song => String(song).trim()).filter(Boolean);
  if (!songs.length || songs.length > 5) {
    return res.status(400).json({ error: "Daftar judul lagu tidak valid." });
  }

  // Upload foto ke Uguu.
  const uploadForm = new FormData();
  uploadForm.append(
    "files[]",
    new Blob([req.file.buffer], { type: req.file.mimetype }),
    req.file.originalname || "auvalys-poster.jpg"
  );

  const uploadResponse = await fetch("https://uguu.se/upload", {
    method: "POST",
    body: uploadForm,
    signal: AbortSignal.timeout(120000)
  });

  if (!uploadResponse.ok) {
    throw new Error("Upload foto ke Uguu gagal: HTTP " + uploadResponse.status);
  }

  const uploadJson = await uploadResponse.json();
  const imageUrl = uploadJson.files?.[0]?.url ||
                   uploadJson.files?.[0]?.url_full ||
                   uploadJson.url;

  if (!imageUrl || !/^https:\/\//i.test(imageUrl)) {
    throw new Error("Uguu tidak memberikan URL foto yang valid.");
  }

  // Request poster Snowping.
  const api = new URL("https://api.snowping.cfd/api/maker/auvalys-poster");
  api.searchParams.set("image", imageUrl);
  api.searchParams.set("songs", songs.join("|"));
  api.searchParams.set("mode", "behind");

  const apiResponse = await fetch(api, {
    method: "GET",
    signal: AbortSignal.timeout(180000)
  });

  if (!apiResponse.ok) {
    const detail = await apiResponse.text();
    console.error("Snowping API error:", apiResponse.status, detail.slice(0, 1000));
    throw new Error(
      "Snowping API gagal: HTTP " + apiResponse.status +
      " — " + detail.slice(0, 500)
    );
  }

  const json = await apiResponse.json();

  if (json.status !== 200 || !json.result?.url ||
      !/^https:\/\//i.test(json.result.url)) {
    throw new Error(json.message || "Snowping gagal membuat poster.");
  }

  // Ambil gambar hasil poster.
  const imageResponse = await fetch(json.result.url, {
    signal: AbortSignal.timeout(120000)
  });

  if (!imageResponse.ok) {
    throw new Error("Gagal mengambil gambar poster.");
  }

  const contentType = imageResponse.headers.get("content-type") || "";
  if (!contentType.startsWith("image/")) {
    throw new Error("Hasil Snowping bukan file gambar.");
  }

  const posterBuffer = Buffer.from(await imageResponse.arrayBuffer());

  if (!posterBuffer.length || posterBuffer.length > 12 * 1024 * 1024) {
    throw new Error("Ukuran hasil poster tidak valid atau terlalu besar.");
  }

  // Kirim sebagai Base64 agar byte PNG tidak berubah di Netlify.
  res.setHeader("Cache-Control", "no-store");
  res.json({
    success: true,
    contentType,
    imageBase64: posterBuffer.toString("base64")
  });
}));

app.post("/api/remove-background", upload.single("file"), wrap(async (req, res) => {
  const apiKey = process.env.REMOVE_BG_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      success: false,
      error: "REMOVE_BG_API_KEY belum diatur."
    });
  }

  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: "Foto belum dipilih."
    });
  }

  const form = new FormData();
  form.append(
    "image_file",
    new Blob([req.file.buffer], { type: req.file.mimetype }),
    req.file.originalname || "photo.png"
  );
  form.append("size", "auto");

  const response = await fetch("https://api.remove.bg/v1.0/removebg", {
    method: "POST",
    headers: { "X-Api-Key": apiKey },
    body: form
  });

  if (!response.ok) {
    const message = await response.text();
    console.error("Remove.bg error:", response.status, message.slice(0, 500));
    return res.status(502).json({
      success: false,
      error: "Remove.bg gagal memproses foto. Periksa API key dan kuota."
    });
  }

  const imageBuffer = Buffer.from(await response.arrayBuffer());

  res.json({
    success: true,
    url: "data:image/png;base64," + imageBuffer.toString("base64")
  });
}));

app.get("/api/health", (_req, res) => res.json({
  ok: true,
  service: "website-kelas-viii-hebat",
  persistentStorage: useSupabase
}));

app.get("/api/data", wrap(async (_req, res) => res.json(await getDB())));
app.put("/api/settings", wrap(async (req, res) => { const db = await getDB(); db.className = safeText(req.body.className, 100, "VIII KELAS HEBAT"); db.teacher = safeText(req.body.teacher, 100); await saveDB(db); res.json({ ok: true, className: db.className, teacher: db.teacher }); }));
app.put("/api/structure", wrap(async (req, res) => { if (!Array.isArray(req.body)) return res.status(400).json({ error: "Format data tidak valid." }); const db = await getDB(); db.structure = req.body.slice(0, 30).map(x => ({ role: safeText(x.role, 80), name: safeText(x.name, 100) })); await saveDB(db); res.json(db.structure); }));
app.put("/api/students", wrap(async (req, res) => { if (!Array.isArray(req.body)) return res.status(400).json({ error: "Format data tidak valid." }); const db = await getDB(); db.students = req.body.slice(0, 300).map((x, i) => ({ id: Number(x.id) || Date.now() + i, name: safeText(x.name, 100), number: safeText(x.number, 20), note: safeText(x.note, 500) })); await saveDB(db); res.json(db.students); }));
app.put("/api/piket", wrap(async (req, res) => { if (!Array.isArray(req.body)) return res.status(400).json({ error: "Format data tidak valid." }); const db = await getDB(); db.piket = req.body.slice(0, 14).map(x => ({ day: safeText(x.day, 30), names: safeText(x.names, 500) })); await saveDB(db); res.json(db.piket); }));
app.put("/api/lessons", wrap(async (req, res) => { if (!Array.isArray(req.body)) return res.status(400).json({ error: "Format data tidak valid." }); const db = await getDB(); db.lessons = req.body.slice(0, 300).map(x => ({ day: safeText(x.day, 30), time: safeText(x.time, 40), subject: safeText(x.subject, 100), teacher: safeText(x.teacher, 100) })); await saveDB(db); res.json(db.lessons); }));
app.post("/api/attendance", wrap(async (req, res) => { const db = await getDB(); const { date, studentId, status, note } = req.body || {}; const student = db.students.find(s => s.id === Number(studentId)); if (!student || !/^\d{4}-\d{2}-\d{2}$/.test(String(date || "")) || !["Hadir", "Izin", "Sakit", "Alpa"].includes(status)) return res.status(400).json({ error: "Data absensi tidak valid." }); const record = { date, studentId: student.id, studentName: student.name, status, note: safeText(note, 300) }; const idx = db.attendance.findIndex(a => a.date === date && a.studentId === student.id); if (idx >= 0) db.attendance[idx] = record; else db.attendance.push(record); await saveDB(db); res.json(record); }));
app.delete("/api/attendance/:date/:studentId", wrap(async (req, res) => { const db = await getDB(); db.attendance = db.attendance.filter(a => !(a.date === req.params.date && a.studentId === Number(req.params.studentId))); await saveDB(db); res.json({ ok: true }); }));
app.post("/api/memories", upload.single("file"), wrap(async (req, res) => { const db = await getDB(); const title = safeText(req.body.title, 100, "Kenangan kelas"); const caption = safeText(req.body.caption, 500); const remoteUrl = safeText(req.body.url, 1000); const validRemote = /^https:\/\/\S+$/i.test(remoteUrl); const url = req.file ? await saveUpload(req.file) : (validRemote ? remoteUrl : ""); if (!url) return res.status(400).json({ error: "Pilih foto atau masukkan URL foto HTTPS yang valid." }); const item = { id: Date.now(), title, caption, url, createdAt: new Date().toISOString() }; db.memories.unshift(item); await saveDB(db); res.json(item); }));
app.delete("/api/memories/:id", wrap(async (req, res) => { const db = await getDB(); const item = db.memories.find(m => m.id === Number(req.params.id)); await removeUpload(item?.url); db.memories = db.memories.filter(m => m.id !== Number(req.params.id)); await saveDB(db); res.json({ ok: true }); }));
app.post("/api/playlist-cover", upload.single("file"), wrap(async (req, res) => {
  if (!req.file || !req.file.mimetype.startsWith("image/")) {
    return res.status(400).json({ error: "Pilih file gambar yang valid." });
  }
  const url = await saveUpload(req.file);
  res.json({ success: true, url });
}));


app.post("/api/remove-background", upload.single("file"), wrap(async (req, res) => {
  console.log("[POSTER] Permintaan remove-background diterima");
  const apiKey = process.env.REMOVE_BG_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "API remove.bg belum dikonfigurasi di server." });
  }
  if (!req.file || !req.file.mimetype.startsWith("image/")) {
    return res.status(400).json({ error: "Pilih foto yang valid." });
  }

  const form = new FormData();
  form.append("image_file", new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname);
  form.append("size", "auto");
  form.append("format", "png");

  const result = await fetch("https://api.remove.bg/v1.0/removebg", {
    method: "POST",
    headers: { "X-Api-Key": apiKey },
    body: form
  });

  if (!result.ok) {
    const detail = await result.text();
    console.error("remove.bg error:", result.status, detail.slice(0, 500));
    return res.status(502).json({ error: "Penghapusan background gagal. Periksa API key atau kuota remove.bg." });
  }

  const buffer = Buffer.from(await result.arrayBuffer());
  if (!buffer.length || !String(result.headers.get("content-type") || "").includes("image/")) {
    return res.status(502).json({ error: "Hasil remove.bg tidak valid." });
  }

  const url = await saveUpload({
    originalname: "poster-transparent.png",
    mimetype: "image/png",
    buffer
  });

  res.json({ success: true, url });
}));

app.post("/api/music", upload.single("file"), wrap(async (req, res) => { if (!req.file || !req.file.mimetype.startsWith("audio/")) return res.status(400).json({ error: "Pilih file audio yang valid." }); const db = await getDB(); const url = await saveUpload(req.file); const item = { id: Date.now(), title: safeText(req.body.title, 100, path.basename(req.file.originalname, path.extname(req.file.originalname))), url }; db.music.push(item); await saveDB(db); res.json(item); }));
app.delete("/api/music/:id", wrap(async (req, res) => { const db = await getDB(); const item = db.music.find(m => m.id === Number(req.params.id)); await removeUpload(item?.url); db.music = db.music.filter(m => m.id !== Number(req.params.id)); await saveDB(db); res.json({ ok: true }); }));


// Mengambil tautan preset dari teks HTML publik yang berhasil diakses.
async function findPublicPresetLinks(videoUrl) {
const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), 7000);

try {
const response = await fetch(videoUrl, {
headers: { "User-Agent": "Mozilla/5.0" },
signal: controller.signal,
redirect: "follow"
});

if (!response.ok) return [];
const html = (await response.text()).slice(0, 1500000);
const found = html.match(/https?:\\?\/\\?\/(?:[a-z0-9-]+\\?\.)*(?:alight\\?\.link|alightmotion\\?\.com)[^\\s"'<>\\\\]*/gi) || [];

return [...new Set(found.map(value =>
  value.replace(/\\\\u0026/g, "&").replace(/\\\\\//g, "/")
))].filter(value => {
  try {
    const u = new URL(value);
    return u.protocol === "https:" &&
      (u.hostname === "alight.link" ||
       u.hostname.endsWith(".alight.link") ||
       u.hostname === "alightmotion.com" ||
       u.hostname.endsWith(".alightmotion.com"));
  } catch {
    return false;
  }
}).slice(0, 10);

} catch {
return [];
} finally {
clearTimeout(timer);
}
}


app.post("/api/tiktok-preset", wrap(async (req, res) => {
  const rawUrl = safeText(req.body?.url, 1000);

  let videoUrl;
  try {
    videoUrl = new URL(rawUrl);
  } catch {
    return res.status(400).json({ error: "Link TikTok tidak valid." });
  }

  const host = videoUrl.hostname.toLowerCase();
  if (
    videoUrl.protocol !== "https:" ||
    !(host === "tiktok.com" || host.endsWith(".tiktok.com"))
  ) {
    return res.status(400).json({ error: "Masukkan link TikTok HTTPS." });
  }

  const { findPresetForWebsite } = require("./scrape-amfinder");
  const result = await findPresetForWebsite(rawUrl);
  const presets = Array.isArray(result.presets) ? result.presets : [];
  const video = result.video || {};
  const author = result.author || {};

  res.json({
    ok: true,
    title: result.caption || result.name || "Preset TikTok",
    author: (typeof result.author === "string" ? result.author : (author.nickname || author.uniqueId || author.name || "")),
    thumbnail: result.thumbnail || video.cover || video.thumbnail || "",
    videoId: result.videoId || video.id || "",
    presetLinks: presets.map(item => item.url).filter(Boolean),
    presets,
    scanned: result.scanned || {},
    message: presets.length
      ? `${presets.length} preset ditemukan, termasuk dari komentar jika tersedia.`
      : "Belum ditemukan preset pada video ini."
  });
}));

app.use((err, _req, res, _next) => { console.error(err.message); const status = err instanceof multer.MulterError ? 400 : (err.status || 500); res.status(status).json({ error: err.message || "Terjadi kesalahan." }); });


if (!process.env.VERCEL && !process.env.NETLIFY) {
  app.listen(PORT, HOST, () =>
    console.log(`Website kelas aktif di http://${HOST}:${PORT}${useSupabase ? " (Supabase aktif)" : " (mode lokal)"}`)
  );
}

module.exports = app;

