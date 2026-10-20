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
  defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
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

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "website-vii-kelas-aktif", persistentStorage: useSupabase }));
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
  const raw = safeText(req.body?.url, 1000);
  let videoUrl;

  try {
    videoUrl = new URL(raw);
  } catch {
    return res.status(400).json({ error: "Tautan TikTok tidak valid." });
  }

  const host = videoUrl.hostname.toLowerCase();
  const isTikTokHost =
    host === "tiktok.com" || host.endsWith(".tiktok.com");
  const isShortLink =
    host === "vt.tiktok.com" || host === "vm.tiktok.com";
  const isVideoPath =
    /^\/@[^/]+\/video\/\d+/.test(videoUrl.pathname) ||
    /^\/t\/[A-Za-z0-9]+/.test(videoUrl.pathname) ||
    /^\/embed\/v2\/\d+/.test(videoUrl.pathname);

  if (
    videoUrl.protocol !== "https:" ||
    (!isTikTokHost && !isShortLink) ||
    (!isVideoPath && !isShortLink)
  ) {
    return res.status(400).json({
      error: "Masukkan tautan video TikTok yang valid."
    });
  }

  if (host === "vt.tiktok.com" || host === "vm.tiktok.com") {
    const redirectController = new AbortController();
    const redirectTimeout = setTimeout(
      () => redirectController.abort(), 10000
    );
    try {
      const redirectResponse = await fetch(videoUrl.href, {
        redirect: "follow",
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: redirectController.signal
      });
      const resolvedUrl = new URL(redirectResponse.url);
      const resolvedHost = resolvedUrl.hostname.toLowerCase();
      if (
        resolvedUrl.protocol !== "https:" ||
        !(resolvedHost === "tiktok.com" ||
          resolvedHost.endsWith(".tiktok.com")) ||
        !/^\/@[^/]+\/video\/\d+/.test(resolvedUrl.pathname)
      ) {
        return res.status(502).json({
          error: "Tautan pendek tidak berhasil diarahkan ke halaman video TikTok."
        });
      }
      videoUrl = resolvedUrl;
    } catch {
      return res.status(502).json({
        error: "Tidak dapat membuka tautan pendek TikTok. Coba lagi."
      });
    } finally {
      clearTimeout(redirectTimeout);
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const endpoint = "https://www.tiktok.com/oembed?url=" +
      encodeURIComponent(videoUrl.href);
    const response = await fetch(endpoint, {
      headers: { Accept: "application/json" },
      signal: controller.signal
    });

    if (!response.ok) {
      return res.status(502).json({
        error: "TikTok tidak menyediakan metadata video ini. Periksa apakah tautan dapat diakses."
      });
    }

    const meta = await response.json();
    const description = String(meta.title || "").trim().slice(0, 1000);
    const author = String(meta.author_name || "").trim().slice(0, 200);

    const videoIdMatch = videoUrl.pathname.match(/\/video\/(\d+)/);
    const videoId = videoIdMatch ? videoIdMatch[1] : null;

    if (!description && !author && !videoId) {
      return res.status(502).json({
        error: "Metadata video dan ID video tidak tersedia."
      });
    }
    const links = [...description.matchAll(/https?:\/\/[^\s<>"']+/gi)]
      .map(match => match[0].replace(/[),.!?]+$/, ""))
      .filter(link => {
        try {
          const u = new URL(link);
          return u.protocol === "https:" &&
            (u.hostname === "alight.link" ||
             u.hostname.endsWith(".alight.link") ||
             u.hostname === "alightmotion.com" ||
             u.hostname.endsWith(".alightmotion.com"));
        } catch {
          return false;
        }
      });

    const publicLinks = await findPublicPresetLinks(videoUrl.href);

    res.json({
      ok: true,
      title: description,
      author,
      thumbnail: typeof meta.thumbnail_url === "string" &&
        meta.thumbnail_url.startsWith("https:")
        ? meta.thumbnail_url : null,
      videoId,
      presetLinks: [...new Set([...links, ...publicLinks])],
      message: (links.length || publicLinks.length)
        ? "Tautan preset ditemukan pada informasi video."
        : "Tautan preset belum ditemukan otomatis. Buka video TikTok asli dan periksa caption, komentar, atau profil pembuat."
    });
  } catch {
    res.status(502).json({
      error: "Tidak dapat mengambil metadata TikTok saat ini."
    });
  } finally {
    clearTimeout(timeout);
  }
}));

app.use((err, _req, res, _next) => { console.error(err.message); const status = err instanceof multer.MulterError ? 400 : (err.status || 500); res.status(status).json({ error: err.message || "Terjadi kesalahan." }); });


if (!process.env.VERCEL && !process.env.NETLIFY) {
  app.listen(PORT, HOST, () =>
    console.log(`Website kelas aktif di http://${HOST}:${PORT}${useSupabase ? " (Supabase aktif)" : " (mode lokal)"}`)
  );
}

module.exports = app;

