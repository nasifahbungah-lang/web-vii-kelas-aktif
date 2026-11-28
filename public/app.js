window.addEventListener("error", function(e) {
  alert("JS ERROR: " + e.message + " | baris " + e.lineno);
});
window.addEventListener("unhandledrejection", function(e) {
  alert("PROMISE ERROR: " + String(e.reason));
});

let data = null;
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const now = new Date();
const localDate = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
$("#attendance-date").value = localDate;
$("#today-label").textContent = "TODAY · " + now.toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"}).toUpperCase();
$("#footer-year").textContent = now.getFullYear();

function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("show"),2600);}
async function api(url,opts={}){const r=await fetch(url,opts);const body=await r.json().catch(()=>({}));if(!r.ok)throw new Error(body.error||"Permintaan gagal.");return body;}
function jsonOpts(method,body){return {method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)};}
function showSection(id){if(!$("#"+id))id="beranda";$$(".section").forEach(s=>s.classList.toggle("visible",s.id===id));$$(".nav a").forEach(a=>a.classList.toggle("active",a.dataset.section===id));$("#main-nav").classList.remove("open");$("#menu-toggle").setAttribute("aria-expanded","false");history.replaceState(null,"",`#${id}`);window.scrollTo({top:0,behavior:"smooth"});}
$$(".nav a").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();showSection(a.dataset.section)}));
$$("[data-go]").forEach(b=>b.addEventListener("click",()=>showSection(b.dataset.go)));
$("#menu-toggle").addEventListener("click",()=>{const nav=$("#main-nav");const open=nav.classList.toggle("open");$("#menu-toggle").setAttribute("aria-expanded",String(open));});
async function refresh(){try{data=await api("/api/data");renderAll();}catch(e){toast("Gagal memuat data: "+e.message);}}
function renderAll(){
  $("#class-title").textContent="VIII KELAS HEBAT";
  $("#teacher-line").textContent=`Wali kelas: ${data.teacher||"Belum diatur"} · Satu kelas. Banyak cerita.`;
  $("#footer-class").textContent="VIII KELAS HEBAT";
  $("#stat-students").textContent=String(data.students.length).padStart(2,"0");
  $("#stat-lessons").textContent=String(data.lessons.length).padStart(2,"0");
  $("#stat-memories").textContent=String(data.memories.length).padStart(2,"0");
  $("#stat-attendance").textContent=String(data.attendance.length).padStart(2,"0");
  $("#setting-class").value=data.className||"";$("#setting-teacher").value=data.teacher||"";
  renderStructure();renderStudents();renderPiket();renderAttendance();renderMemories();renderMusic();
}
function renderStructure(){$("#structure-list").innerHTML=data.structure.map((x,i)=>`<article class="structure-card"><span class="role-label">ROLE / ${String(i+1).padStart(2,"0")}</span><label class="field-label">Jabatan<input data-i="${i}" data-k="role" value="${esc(x.role)}"></label><label class="field-label">Nama<input data-i="${i}" data-k="name" value="${esc(x.name)}"></label><button class="remove-btn" data-remove-structure="${i}">Hapus jabatan</button></article>`).join("")||'<div class="empty">Belum ada struktur kelas.</div>';$$("[data-remove-structure]").forEach(b=>b.onclick=()=>{data.structure.splice(+b.dataset.removeStructure,1);renderStructure();});}
$("#add-structure").onclick=()=>{data.structure.push({role:"Jabatan baru",name:""});renderStructure();};
$("#save-structure").onclick=async()=>{try{const arr=collectFields("#structure-list",data.structure);data.structure=await api("/api/structure",jsonOpts("PUT",arr));renderStructure();toast("Struktur kelas tersimpan.");}catch(e){toast(e.message)}};
function collectFields(root,source){const out=source.map(x=>({...x}));$$("[data-i][data-k]",$(root)).forEach(el=>{const i=Number(el.dataset.i);if(out[i])out[i][el.dataset.k]=el.value;});return out;}
function renderStudents(){$("#student-list").innerHTML=data.students.map((s,i)=>`<tr><td><input data-i="${i}" data-k="number" value="${esc(s.number)}" aria-label="Nomor absen"></td><td><input data-i="${i}" data-k="name" value="${esc(s.name)}" aria-label="Nama siswa"></td><td><input data-i="${i}" data-k="note" value="${esc(s.note)}" aria-label="Keterangan"></td><td><button class="remove-btn" data-remove-student="${i}">Hapus</button></td></tr>`).join("")||'<tr><td colspan="4">Belum ada siswa.</td></tr>';$$("[data-remove-student]").forEach(b=>b.onclick=()=>{if(confirm("Hapus siswa dari daftar?")){data.students.splice(+b.dataset.removeStudent,1);renderStudents();}});}
$("#add-student").onclick=()=>{data.students.push({id:Date.now(),name:"",number:String(data.students.length+1).padStart(2,"0"),note:""});renderStudents();};
$("#save-students").onclick=async()=>{try{const arr=collectFields("#student-list",data.students);data.students=await api("/api/students",jsonOpts("PUT",arr));renderAll();toast("Data siswa tersimpan.");}catch(e){toast(e.message)}};
function renderPiket(){$("#piket-list").innerHTML=data.piket.map((p,i)=>`<article class="piket-card"><span class="role-label">DUTY / ${String(i+1).padStart(2,"0")}</span><label class="field-label">Hari<input data-i="${i}" data-k="day" value="${esc(p.day)}"></label><label class="field-label">Nama petugas<input data-i="${i}" data-k="names" value="${esc(p.names)}" placeholder="Nama dipisahkan koma"></label><button class="remove-btn" data-remove-piket="${i}">Hapus jadwal</button></article>`).join("")||'<div class="empty">Belum ada jadwal piket.</div>';$$("[data-remove-piket]").forEach(b=>b.onclick=()=>{data.piket.splice(+b.dataset.removePiket,1);renderPiket();});}
$("#add-piket").onclick=()=>{data.piket.push({day:"Hari baru",names:""});renderPiket();};
$("#save-piket").onclick=async()=>{try{data.piket=await api("/api/piket",jsonOpts("PUT",collectFields("#piket-list",data.piket)));renderPiket();toast("Jadwal piket tersimpan.");}catch(e){toast(e.message)}};
$("#attendance-date").addEventListener("change",renderAttendance);
function renderAttendance(){const date=$("#attendance-date").value||localDate;$("#attendance-list").innerHTML=data.students.map(s=>{const r=data.attendance.find(a=>a.date===date&&a.studentId===s.id);return `<tr><td>${esc(s.name)} <span style="color:#928ba9">#${esc(s.number)}</span></td><td><select id="status-${s.id}">${["Hadir","Izin","Sakit","Alpa"].map(st=>`<option ${r?.status===st?"selected":""}>${st}</option>`).join("")}</select></td><td><input id="note-${s.id}" value="${esc(r?.note||"")}" placeholder="Opsional"></td><td><button class="btn btn-primary" data-save-attendance="${s.id}">Simpan</button></td></tr>`;}).join("")||'<tr><td colspan="4">Tambahkan siswa terlebih dahulu.</td></tr>';$$("[data-save-attendance]").forEach(b=>b.onclick=()=>saveAttendance(Number(b.dataset.saveAttendance)));const records=data.attendance.filter(a=>a.date===date);$("#attendance-history").innerHTML=records.map(a=>`<div class="history-row"><span>${esc(a.studentName)}${a.note?" · "+esc(a.note):""}</span><span class="pill ${a.status}">${a.status}</span></div>`).join("")||'<div class="empty">Belum ada absensi untuk tanggal ini.</div>';}
async function saveAttendance(studentId){try{const r=await api("/api/attendance",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({date:$("#attendance-date").value,studentId,status:$(`#status-${studentId}`).value,note:$(`#note-${studentId}`).value})});const i=data.attendance.findIndex(a=>a.date===r.date&&a.studentId===r.studentId);if(i>=0)data.attendance[i]=r;else data.attendance.push(r);renderAttendance();$("#stat-attendance").textContent=String(data.attendance.length).padStart(2,"0");toast("Absensi tersimpan.");}catch(e){toast(e.message)}}
$("#memory-form").addEventListener("submit",async e=>{e.preventDefault();try{const r=await api("/api/memories",{method:"POST",body:new FormData(e.currentTarget)});data.memories.unshift(r);renderMemories();$("#stat-memories").textContent=String(data.memories.length).padStart(2,"0");e.currentTarget.reset();toast("Kenangan ditambahkan.");}catch(err){toast(err.message)}});
function renderMemories(){$("#memory-list").innerHTML=data.memories.map(m=>`<article class="memory-card"><img src="${esc(m.url)}" alt="${esc(m.title)}" loading="lazy" onerror="this.style.display='none'"><div class="memory-body"><h3>${esc(m.title)}</h3><p>${esc(m.caption||"Tidak ada caption")}</p><div class="memory-actions"><button class="remove-btn" data-delete-memory="${m.id}">Hapus foto</button></div></div></article>`).join("")||'<div class="empty">Arsip kenangan masih kosong. Tambahkan foto pertama.</div>';$$("[data-delete-memory]").forEach(b=>b.onclick=()=>deleteMemory(Number(b.dataset.deleteMemory)));}
async function deleteMemory(id){if(!confirm("Hapus foto kenangan ini?"))return;try{await api(`/api/memories/${id}`,{method:"DELETE"});data.memories=data.memories.filter(m=>m.id!==id);renderMemories();$("#stat-memories").textContent=String(data.memories.length).padStart(2,"0");toast("Foto dihapus.");}catch(e){toast(e.message)}}
$("#music-form").addEventListener("submit",async e=>{e.preventDefault();try{const r=await api("/api/music",{method:"POST",body:new FormData(e.currentTarget)});data.music.push(r);renderMusic();e.currentTarget.reset();toast("Musik berhasil diunggah.");}catch(err){toast(err.message)}});
function renderMusic(){$("#music-list").innerHTML=data.music.map(m=>`<div class="track"><span style="color:var(--neon);font-size:18px">♫</span><span class="track-title">${esc(m.title)}</span><button data-play-music="${m.id}">▶ Putar</button><button class="remove-btn" data-delete-music="${m.id}">Hapus</button></div>`).join("")||'<div class="empty">Playlist masih kosong. Unggah audio untuk menambahkan lagu.</div>';$$('[data-play-music]').forEach(b=>b.onclick=()=>playMusic(Number(b.dataset.playMusic)));$$('[data-delete-music]').forEach(b=>b.onclick=()=>deleteMusic(Number(b.dataset.deleteMusic)));}
function playMusic(id){const m=data.music.find(x=>x.id===id);if(!m)return;const player=$("#audio-player");player.src=m.url;player.dataset.trackId=String(id);$("#now-playing").textContent=m.title;player.play().catch(()=>toast("Tekan tombol play pada pemutar audio."));}
$("#audio-player").addEventListener("ended",()=>{if(!$("#music-autoplay").checked||!data?.music?.length)return;const current=Number($("#audio-player").dataset.trackId);const index=data.music.findIndex(m=>m.id===current);const next=data.music[(index+1)%data.music.length];if(next)playMusic(next.id);});
async function deleteMusic(id){if(!confirm("Hapus lagu ini dari playlist?"))return;try{await api(`/api/music/${id}`,{method:"DELETE"});data.music=data.music.filter(m=>m.id!==id);renderMusic();toast("Lagu dihapus.");}catch(e){toast(e.message)}}



// --- YouTube Search ---
(() => {
  const form = $("#spotify-form");
  const input = $("#spotify-query");
  const status = $("#spotify-status");
  const results = $("#spotify-results");
  const player = $("#spotify-player");

  if (!form || form.dataset.youtubeReady) return;
  form.dataset.youtubeReady = "true";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const query = input.value.trim();
    if (!query) return;

    status.textContent = "Sedang mencari video YouTube...";
    results.replaceChildren();
    player.replaceChildren();

    try {
      const response = await fetch("/api/spotify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query })
      });

      const raw = await response.text();
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(`Respons server bukan JSON (HTTP ${response.status}). Muat ulang halaman.`);
      }

      if (!response.ok || data.success !== true || !Array.isArray(data.results)) {
        throw new Error(data.error || "Pencarian YouTube gagal.");
      }

      if (!data.results.length) {
        status.textContent = "Video tidak ditemukan.";
        return;
      }

      data.results.forEach((video) => {
        const videoId = String(video.videoId || "").trim();
        if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return;

        const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

        const card = document.createElement("div");
        card.className = "track";
        card.style.cssText =
          "display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:12px 0";

        if (video.thumbnail) {
          const image = document.createElement("img");
          image.src = video.thumbnail;
          image.alt = video.title || "Thumbnail YouTube";
          image.loading = "lazy";
          image.style.cssText = "width:110px;border-radius:10px";
          card.appendChild(image);
        }

        const info = document.createElement("div");
        info.style.cssText = "flex:1;min-width:150px";

        const title = document.createElement("b");
        title.textContent = video.title || "Tanpa judul";
        info.appendChild(title);

        const details = document.createElement("p");
        details.textContent =
          `${video.author || "YouTube"} · ${video.duration || "-"} · ` +
          `${Number(video.views || 0).toLocaleString("id-ID")} tayangan`;
        info.appendChild(details);
        card.appendChild(info);

        const play = document.createElement("button");
        play.type = "button";
        play.className = "btn btn-primary";
        play.textContent = "▶ Putar";

        play.addEventListener("click", () => {
          player.replaceChildren();

          const frame = document.createElement("iframe");
          frame.src =
            `https://www.youtube.com/embed/${videoId}?rel=0`;
          frame.title = video.title || "YouTube Player";
          frame.width = "100%";
          frame.height = "240";
          frame.style.cssText = "border:0;border-radius:12px";
          frame.allow =
            "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
          frame.allowFullscreen = true;
          frame.loading = "lazy";
          frame.referrerPolicy = "strict-origin-when-cross-origin";

          player.appendChild(frame);

          const fallback = document.createElement("p");
          fallback.className = "hint";
          fallback.textContent =
            "Jika video tidak dapat diputar di sini, buka langsung di YouTube: ";

          const link = document.createElement("a");
          link.href = watchUrl;
          link.textContent = "Buka di YouTube";
          link.target = "_blank";
          link.rel = "noopener noreferrer";

          fallback.appendChild(link);
          player.appendChild(fallback);

          $("#now-playing").textContent = video.title || "YouTube";
          status.textContent =
            "Video dipilih. Jika pemutar tertanam tidak mendukung video ini, gunakan tautan YouTube.";
        });

        card.appendChild(play);

        const add = document.createElement("button");
        add.type = "button";
        add.className = "btn btn-ghost";
        add.textContent = "＋ Tambahkan ke Playlist";
        add.dataset.addYoutube = JSON.stringify({
          videoId,
          title: video.title || "Tanpa judul",
          author: video.author || "YouTube",
          thumbnail: video.thumbnail || "",
          duration: video.duration || ""
        });
        card.appendChild(add);

        const openLink = document.createElement("a");
        openLink.href = watchUrl;
        openLink.textContent = "Buka di YouTube";
        openLink.target = "_blank";
        openLink.rel = "noopener noreferrer";
        card.appendChild(openLink);

        results.appendChild(card);
      });

      if (!results.children.length) {
        status.textContent = "Hasil ditemukan, tetapi ID video tidak valid.";
      } else {
        status.textContent =
          `${results.children.length} video ditemukan. Pilih Putar atau Buka di YouTube.`;
      }
    } catch (error) {
      status.textContent = error.message || "Pencarian YouTube gagal.";
    }
  });
})();

$("#settings-form").addEventListener("submit",async e=>{e.preventDefault();try{await api("/api/settings",jsonOpts("PUT",{className:$("#setting-class").value,teacher:$("#setting-teacher").value}));await refresh();toast("Pengaturan tersimpan.");}catch(err){toast(err.message)}});
const section=location.hash.slice(1);refresh().then(()=>{if(section&&$("#"+section))showSection(section);});


// TODAY SCHEDULE AUTO
(function () {
  const title = document.getElementById('today-schedule-title');
  const date = document.getElementById('today-schedule-date');
  const list = document.getElementById('today-schedule-list');
  if (!title || !date || !list) return;

  const schedule = {
    'Minggu': [
      'Pembiasaan pagi', 'Matematika', 'Bahasa Inggris',
      'IPA Terpadu', 'Qurditas'
    ],
    'Senin': [
      'Pembiasaan pagi', 'Matematika', 'A. Akhlak',
      'IPS Terpadu', 'Bahasa Indonesia'
    ],
    'Selasa': [
      'Pembiasaan pagi', 'Matematika', 'PJOK',
      'Fikih', 'IPS Terpadu'
    ],
    'Rabu': [
      'Pembiasaan pagi', 'Bahasa Arab/Nashor', 'IPA Terpadu',
      'Bahasa Indonesia', 'Seni Rupa/TIK'
    ],
    'Kamis': [
      'Pembiasaan pagi', 'Pendidikan Pancasila', 'Tahfidz',
      'Bahasa Arab/Nashor', 'TIK'
    ],
    'Sabtu': [
      'Apel Pagi', 'Bahasa Inggris', 'KMD', 'SKI', 'Bahasa Daerah'
    ]
  };

  let offset = 0;
  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:12px 0';

  function showSchedule() {
  const now = new Date();
  now.setDate(now.getDate() + offset);

  const day = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long', timeZone: 'Asia/Jakarta'
  }).format(now);
  const dateText = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'full', timeZone: 'Asia/Jakarta'
  }).format(now);

  const capitalDay = day.charAt(0).toUpperCase() + day.slice(1);
  title.textContent = 'Jadwal Hari Ini — ' + capitalDay;
  date.textContent = dateText;
  list.replaceChildren();

  const lessons = schedule[capitalDay] || [];
  if (!lessons.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = 'Tidak ada jadwal sekolah untuk hari ini.';
    list.appendChild(p);
    return;
  }

  const ul = document.createElement('ul');
  ul.style.paddingLeft = '20px';
  lessons.forEach((subject, index) => {
    const li = document.createElement('li');
    li.style.margin = '10px 0';
    const strong = document.createElement('strong');
    strong.textContent = subject;
    li.appendChild(strong);
    ul.appendChild(li);
  });
  list.appendChild(ul);
  }

  const todayBtn = document.createElement('button');
  todayBtn.textContent = 'Hari Ini';
  todayBtn.onclick = () => { offset = 0; showSchedule(); };

  const yesterdayBtn = document.createElement('button');
  yesterdayBtn.textContent = 'Jadwal Kemarin';
  yesterdayBtn.onclick = () => { offset = -1; showSchedule(); };

  controls.append(todayBtn, yesterdayBtn);
  list.parentElement.insertBefore(controls, list);
  showSchedule();
})();



/* Game kuis dan ular */
(() => {
  const $ = id => document.getElementById(id);
  const quizBank = [
{q:"Organ yang menyerap sebagian besar sari makanan adalah ...",a:["Lambung","Usus halus","Kerongkongan","Usus besar"],k:1},
{q:"Enzim pada air liur yang membantu mencerna amilum adalah ...",a:["Pepsin","Tripsin","Amilase","Lipase"],k:2},
{q:"Pembuluh darah yang membawa darah keluar dari jantung disebut ...",a:["Vena","Arteri","Kapiler","Alveolus"],k:1},
{q:"Tempat pertukaran gas oksigen dan karbon dioksida di paru-paru adalah ...",a:["Bronkus","Trakea","Laring","Alveolus"],k:3},
{q:"Satuan gaya dalam SI adalah ...",a:["Joule","Watt","Newton","Meter"],k:2},
{q:"Jika gaya 20 N menggerakkan benda sejauh 3 m searah gaya, usaha yang dilakukan adalah ...",a:["6 J","23 J","60 J","80 J"],k:2},
{q:"Perpindahan kalor melalui zat tanpa perpindahan partikel secara keseluruhan disebut ...",a:["Konveksi","Konduksi","Radiasi","Evaporasi"],k:1},
{q:"Bunyi tidak dapat merambat melalui ...",a:["Air","Besi","Udara","Ruang hampa"],k:3},
{q:"Banyak getaran tiap detik disebut ...",a:["Amplitudo","Frekuensi","Periode","Panjang gelombang"],k:1},
{q:"Bayangan pada cermin datar bersifat ...",a:["Nyata dan terbalik","Maya dan tegak","Nyata dan diperbesar","Maya dan terbalik"],k:1},
{q:"Perubahan wujud dari cair menjadi gas disebut ...",a:["Membeku","Mengembun","Menguap","Menyublim"],k:2},
{q:"Zat tunggal yang tidak dapat diuraikan secara kimia menjadi zat lebih sederhana disebut ...",a:["Campuran","Larutan","Senyawa","Unsur"],k:3},
{q:"Gas yang dibutuhkan tumbuhan untuk fotosintesis adalah ...",a:["Oksigen","Karbon dioksida","Nitrogen","Hidrogen"],k:1},
{q:"Planet terbesar dalam tata surya adalah ...",a:["Bumi","Saturnus","Jupiter","Neptunus"],k:2},
{q:"Perubahan energi pada lampu yang menyala adalah ...",a:["Cahaya menjadi listrik","Listrik menjadi cahaya dan panas","Panas menjadi kimia","Gerak menjadi listrik"],k:1},
{q:"Gaya yang menarik benda ke arah pusat Bumi adalah ...",a:["Gesek","Magnet","Pegas","Gravitasi"],k:3},
{q:"Bagian tumbuhan yang paling banyak menyerap air dari tanah adalah ...",a:["Daun","Bunga","Akar","Buah"],k:2},
{q:"Organ yang menyaring darah dan menghasilkan urine adalah ...",a:["Jantung","Ginjal","Hati","Pankreas"],k:1},
{q:"Peristiwa ketika cahaya berubah arah saat melewati dua medium berbeda disebut ...",a:["Pemantulan","Pembiasan","Penyerapan","Difraksi"],k:1},
{q:"Sumber energi utama bagi sebagian besar ekosistem di Bumi adalah ...",a:["Bulan","Angin","Matahari","Tanah"],k:2}
];

  let quiz = [];
  let remainingQuiz = [];
  let qi = 0, score = 0, answered = false, finished = false;
  const qbox = $("quiz-question"), opts = $("quiz-options");
  const next = $("quiz-next");

  function startQuiz() {
    if (remainingQuiz.length === 0) {
      remainingQuiz = [...quizBank].sort(() => Math.random() - 0.5);
    }
    quiz = remainingQuiz.splice(0, Math.min(8, remainingQuiz.length));
    qi = 0;
    score = 0;
    answered = false;
    finished = false;
    renderQuiz();
  }

  function renderQuiz() {
    answered = false;
    $("quiz-feedback").textContent = "";
    $("quiz-score").textContent = score;
    $("quiz-progress").textContent = `Soal ${qi + 1} dari ${quiz.length}`;
    qbox.textContent = quiz[qi].q;
    opts.replaceChildren();

    quiz[qi].a.forEach((answer, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = String.fromCharCode(65 + i) + ". " + answer;
      b.onclick = () => {
        if (answered || finished) return;
        answered = true;
        const correct = i === quiz[qi].k;
        if (correct) score++;
        $("quiz-score").textContent = score;
        $("quiz-feedback").textContent = correct
          ? "Benar! 🎉"
          : "Belum tepat. Jawaban: " + quiz[qi].a[quiz[qi].k];
        [...opts.children].forEach(el => el.disabled = true);
        next.textContent = qi === quiz.length - 1 ? "Lihat Hasil" : "Soal Berikutnya";
      };
      opts.appendChild(b);
    });

    next.textContent = "Pilih Jawaban";
  }

  next.onclick = () => {
    if (finished) {
      startQuiz();
      return;
    }
    if (!answered) {
      $("quiz-feedback").textContent = "Pilih jawaban dahulu.";
      return;
    }
    if (qi < quiz.length - 1) {
      qi++;
      renderQuiz();
    } else {
      finished = true;
      qbox.textContent = `Kuis selesai! Skor kamu ${score}/${quiz.length}.`;
      $("quiz-progress").textContent = "Hasil akhir";
      opts.replaceChildren();
      $("quiz-feedback").textContent = `Ronde selesai! Skor ${score}/${quiz.length}. Soal baru dimulai dalam 3 detik...`;
          next.textContent = "Menyiapkan soal baru...";
          next.disabled = true;
          setTimeout(() => {
            next.disabled = false;
            startQuiz();
          }, 3000);
    }
  };

  startQuiz();
  document.querySelectorAll("[data-game]").forEach(b=>{
    b.onclick=()=>{
      const snake=b.dataset.game==="snake";
      $("quiz-game").hidden=snake;
      $("snake-game").hidden=!snake;
    };
  });

  const canvas=$("snake-canvas"), ctx=canvas.getContext("2d");
  const cell=15, cells=20;
  let snake, food, dir, pending, timer=null, alive=false, snakeScore=0;
  function placeFood(){
    do {food={x:Math.floor(Math.random()*cells),y:Math.floor(Math.random()*cells)}}
    while(snake.some(p=>p.x===food.x&&p.y===food.y));
  }
  function draw(){
    if (!ctx) return;
    ctx.fillStyle="#090914";
    ctx.fillRect(0,0,300,300);

    if (food && Number.isFinite(food.x) && Number.isFinite(food.y)) {
      ctx.fillStyle="#fb7185";
      ctx.fillRect(food.x*cell,food.y*cell,cell-1,cell-1);
    }

    if (Array.isArray(snake)) {
      snake.forEach((p,i)=>{
        if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
        ctx.fillStyle=i===0?"#c084fc":"#7c3aed";
        ctx.fillRect(p.x*cell,p.y*cell,cell-1,cell-1);
      });
    }
  }
  function start(){
    clearInterval(timer);
    snake=[{x:10,y:10},{x:9,y:10},{x:8,y:10}];
    dir={x:1,y:0};pending=dir;snakeScore=0;alive=true;
    $("snake-score").textContent="0";
    $("snake-status").textContent="Arahkan ular dengan tombol.";
    placeFood();draw();timer=setInterval(tick,150);
  }
  function tick(){
    if(!alive || !snake || !snake.length || !dir || !pending || !food)return;
    dir=pending;
    const head={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
    const eating=head.x===food.x&&head.y===food.y;
    if(head.x<0||head.x>=cells||head.y<0||head.y>=cells||
      snake.slice(0,eating?snake.length:snake.length-1).some(p=>p.x===head.x&&p.y===head.y)){
      alive=false;clearInterval(timer);
      $("snake-status").textContent="Game selesai! Skor: "+snakeScore+". Tekan Mulai / Ulangi.";
      return;
    }
    snake.unshift(head);
    if(eating){snakeScore++;$("snake-score").textContent=snakeScore;placeFood();}
    else snake.pop();
    draw();
  }
  function turn(d){
    if(!d || !dir)return;
    if(d.x!==-dir.x||d.y!==-dir.y)pending=d;
  }
  const dirs={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
  document.querySelectorAll("[data-dir]").forEach(b=>b.onclick=()=>turn(dirs[b.dataset.dir]));
  $("snake-start").onclick=start;
  document.addEventListener("keydown",e=>{
    const map={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"};
    if(map[e.key]&&!$("snake-game").hidden){e.preventDefault();turn(dirs[map[e.key]]);}
  });
  draw();
})();

/* Pencarian preset melalui tautan video TikTok */
(() => {
  const form = document.getElementById("tiktok-preset-form");
  if (!form) return;

  const input = document.getElementById("tiktok-preset-link");
  const status = document.getElementById("tiktok-preset-status");

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const url = input.value.trim();

    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();

      if (
        parsed.protocol !== "https:" ||
        !(host === "tiktok.com" || host.endsWith(".tiktok.com"))
      ) {
        status.textContent = "Masukkan tautan HTTPS dari TikTok.";
        return;
      }

      status.textContent = "Memeriksa informasi video TikTok...";

      const response = await fetch("/api/tiktok-preset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url })
      });

      const result = await response.json();

      if (!response.ok) {
        status.textContent = result.error || "Video tidak dapat diperiksa.";
        return;
      }

      status.replaceChildren();

      const title = document.createElement("p");
      title.textContent = "Judul: " + (result.title || "Tidak tersedia");
      status.appendChild(title);

      const author = document.createElement("p");
      author.textContent = "Pembuat: " + (result.author || "Tidak tersedia");
      status.appendChild(author);

      if (result.thumbnail) {
        const image = document.createElement("img");
        image.src = result.thumbnail;
        image.alt = "Pratinjau video TikTok";
        image.loading = "lazy";
        image.style.maxWidth = "100%";
        image.style.borderRadius = "12px";
        status.appendChild(image);
      }

      const presets = Array.isArray(result.presets) && result.presets.length
        ? result.presets
        : (Array.isArray(result.presetLinks) ? result.presetLinks.map(link => ({ url: link })) : []);

      if (presets.length) {
        const heading = document.createElement("h3");
        heading.textContent = "Preset Alight Motion ditemukan";
        status.appendChild(heading);

        presets.forEach(preset => {
          const link = typeof preset === "string" ? preset : preset.url;
          if (!link) return;

          let safeUrl;
          try {
            safeUrl = new URL(link);
            if (safeUrl.protocol !== "https:") return;
          } catch {
            return;
          }

          const card = document.createElement("div");
          card.style.cssText = "padding:14px;margin:12px 0;border:1px solid #8b5cf6;border-radius:14px;background:rgba(139,92,246,.08);";

          if (preset.thumbnail) {
            const image = document.createElement("img");
            image.src = preset.thumbnail;
            image.alt = preset.name || "Pratinjau preset";
            image.loading = "lazy";
            image.style.cssText = "width:100%;max-width:240px;border-radius:10px;display:block;margin-bottom:10px;";
            card.appendChild(image);
          }

          const name = document.createElement("h4");
          name.textContent = preset.name || "Preset Alight Motion";
          name.style.margin = "0 0 8px";
          card.appendChild(name);

          const format = document.createElement("p");
          format.textContent = "Format: " + (preset.format || preset.type || "Preset");
          card.appendChild(format);

          const source = document.createElement("p");
          source.textContent = "Sumber: " + (preset.sourceLabel || preset.source || "TikTok");
          card.appendChild(source);

          if (preset.description || preset.detail) {
            const detail = document.createElement("p");
            detail.textContent = preset.description || preset.detail;
            card.appendChild(detail);
          }

          const open = document.createElement("a");
          open.href = safeUrl.href;
          open.target = "_blank";
          open.rel = "noopener noreferrer";
          open.textContent = "Buka Preset";
          open.style.cssText = "display:inline-block;padding:9px 14px;border-radius:9px;background:#7c3aed;color:white;text-decoration:none;font-weight:600;";
          card.appendChild(open);

          status.appendChild(card);
        });
      }

      const message = document.createElement("p");
      message.textContent = result.message || "Pemeriksaan selesai.";
      status.appendChild(message);

      const openVideo = document.createElement("a");
      openVideo.href = url;
      openVideo.target = "_blank";
      openVideo.rel = "noopener noreferrer";
      openVideo.textContent = "Buka video TikTok asli";

      status.appendChild(openVideo);

      if (result.videoId) {
        const searchPreset = document.createElement("a");
        searchPreset.href =
          "https://www.google.com/search?q=" +
          encodeURIComponent(
            '"alight motion" "' + result.videoId + '" preset'
          );
        searchPreset.target = "_blank";
        searchPreset.rel = "noopener noreferrer";
        searchPreset.textContent = "Cari preset berdasarkan ID video";
        searchPreset.style.display = "inline-block";
        searchPreset.style.marginTop = "12px";
        status.appendChild(document.createElement("br"));
        status.appendChild(searchPreset);
      }
    } catch (_) {
      status.textContent =
        "Tidak dapat menghubungi layanan TikTok. Periksa koneksi atau coba lagi nanti.";
    }
  });


// ===== KATALOG ANIME BAWAAN =====
const animeCatalogData = [
  {
    title: "Pokémon",
    genre: "Adventure",
    description: "Petualangan seorang pelatih Pokémon bersama teman-temannya.",
    image: "https://cdn.myanimelist.net/images/anime/13/ além.jpg",
    search: "Pokémon official anime"
  },
  {
    title: "Haikyu!!",
    genre: "Sports",
    description: "Tim voli sekolah berjuang untuk berkembang dan meraih prestasi.",
    image: "https://cdn.myanimelist.net/images/anime/7/76014.jpg",
    search: "Haikyu official anime"
  },
  {
    title: "Spy x Family",
    genre: "Comedy",
    description: "Keluarga unik menjalani kehidupan penuh rahasia dan kejadian lucu.",
    image: "https://cdn.myanimelist.net/images/anime/1441/122795.jpg",
    search: "Spy x Family official anime"
  },
  {
    title: "Doraemon",
    genre: "Comedy",
    description: "Robot kucing dari masa depan membantu Nobita dengan alat ajaib.",
    image: "https://cdn.myanimelist.net/images/anime/6/6817.jpg",
    search: "Doraemon official anime"
  },
  {
    title: "Dr. Stone",
    genre: "Adventure",
    description: "Senku membangun kembali peradaban dengan ilmu pengetahuan.",
    image: "https://cdn.myanimelist.net/images/anime/1613/102576.jpg",
    search: "Dr Stone official anime"
  },
  {
    title: "K-On!",
    genre: "Slice of Life",
    description: "Kisah persahabatan para siswi yang membentuk klub musik.",
    image: "https://cdn.myanimelist.net/images/anime/10/76120.jpg",
    search: "K-On official anime"
  },
  {
    title: "Kimi ni Todoke",
    genre: "Romance",
    description: "Kisah persahabatan dan hubungan yang tumbuh perlahan.",
    image: "https://cdn.myanimelist.net/images/anime/序.jpg",
    search: "Kimi ni Todoke official anime"
  },
  {
    title: "The Angel Next Door Spoils Me Rotten",
    genre: "Romance",
    description: "Kisah dua tetangga yang saling membantu.",
    image: "https://cdn.myanimelist.net/images/anime/1683/123884.jpg",
    search: "The Angel Next Door Spoils Me Rotten official anime"
  }

  ,
  {
    title: "Horimiya",
    genre: "Romance",
    description: "Dua siswa dengan sisi kepribadian yang berbeda semakin dekat.",
    image: "https://cdn.myanimelist.net/images/anime/ self.jpg",
    search: "Horimiya official anime"
  },
  {
    title: "Kubo Won't Let Me Be Invisible",
    genre: "Romance",
    description: "Seorang siswi selalu memperhatikan teman sekelasnya yang pendiam.",
    image: "https://cdn.myanimelist.net/images/anime/167 然.jpg",
    search: "Kubo Won't Let Me Be Invisible official anime"
  },
  {
    title: "The Dangers in My Heart",
    genre: "Romance",
    description: "Hubungan dua siswa berkembang dari pertemuan yang tak terduga.",
    image: "https://cdn.myanimelist.net/images/anime/1830/136046.jpg",
    search: "The Dangers in My Heart official anime"
  },
  {
    title: "My Love Story with Yamada-kun at Lv999",
    genre: "Romance",
    description: "Kisah cinta yang berawal dari dunia game online.",
    image: "https://cdn.myanimelist.net/images/anime/1420/134021.jpg",
    search: "My Love Story with Yamada-kun at Lv999 official anime"
  },
  {
    title: "Lovely Complex",
    genre: "Romance",
    description: "Dua teman yang sering bertengkar mulai menyadari perasaan mereka.",
    image: "https://cdn.myanimelist.net/images/anime/ set.jpg",
    search: "Lovely Complex official anime"
  },
  {
    title: "Tsuki ga Kirei",
    genre: "Romance",
    description: "Kisah cinta pertama yang sederhana dan menyentuh.",
    image: "https://cdn.myanimelist.net/images/anime/12/85991.jpg",
    search: "Tsuki ga Kirei official anime"
  }

];


function renderAnimeCatalog() {
  const grid = document.querySelector("#anime-catalog");
  const searchBox = document.querySelector("#anime-search");
  const genreBox = document.querySelector("#anime-genre");

  if (!grid) return;

  const query = (searchBox?.value || "").toLowerCase().trim();
  const genre = genreBox?.value || "all";

  const filtered = animeCatalogData.filter(anime =>
    anime.title.toLowerCase().includes(query) &&
    (genre === "all" || anime.genre === genre)
  );

  grid.style.display = "grid";
  grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(220px, 1fr))";
  grid.style.gap = "16px";

  grid.innerHTML = filtered.map(anime => `
    <article class="anime-card">
      <img src="${anime.image}" alt="Poster" onerror="this.style.display='none'">
      <div class="anime-card-body">
        <span class="anime-genre">${anime.genre}</span>
        <h3>${anime.title}</h3>
        <p>${anime.description}</p>
        <a class="btn btn-primary anime-watch"
           href="https://www.youtube.com/results?search_query=${encodeURIComponent(anime.search)}"
           target="_blank" rel="noopener noreferrer">Cari sumber resmi ↗</a>
      </div>
    </article>
  `).join("") || '<p>Anime tidak ditemukan.</p>';
}


$("#anime-search")?.addEventListener("input", renderAnimeCatalog);
$("#anime-genre")?.addEventListener("change", renderAnimeCatalog);
renderAnimeCatalog();

})();


// DIAGNOSTIK SEMENTARA KATALOG ANIME
window.addEventListener("error", function (event) {
  const box = document.createElement("pre");
  box.id = "anime-debug-error";
  box.style.cssText = "display:block;background:#300;color:#fff;padding:12px;margin:12px;border:2px solid red;white-space:pre-wrap;overflow-wrap:anywhere;z-index:99999;position:relative;";
  box.textContent = "ERROR JAVASCRIPT:\n" + (event.message || "Tidak diketahui") +
    "\nFile: " + (event.filename || "") +
    "\nBaris: " + (event.lineno || "");
  document.body.appendChild(box);
});

window.addEventListener("unhandledrejection", function (event) {
  const box = document.createElement("pre");
  box.style.cssText = "display:block;background:#300;color:#fff;padding:12px;margin:12px;border:2px solid red;white-space:pre-wrap;overflow-wrap:anywhere;z-index:99999;position:relative;";
  box.textContent = "PROMISE ERROR:\n" + String(event.reason);
  document.body.appendChild(box);
});

document.addEventListener("DOMContentLoaded", function () {
  const grid = document.querySelector("#anime-catalog");
  if (grid && !grid.innerHTML.trim()) {
    grid.innerHTML = '<pre style="color:#ff7070;padding:12px">DIAGNOSTIK: elemen katalog ada, tetapi belum berisi kartu.</pre>';
  }
});

// --- Pinterest Downloader (PinDL) ---
(() => {
  const form = document.getElementById("pindl-form");
  const input = document.getElementById("pindl-url");
  const status = document.getElementById("pindl-status");
  const result = document.getElementById("pindl-result");

  if (!form || form.dataset.pindlReady) return;
  form.dataset.pindlReady = "true";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const url = input.value.trim();
    status.textContent = "Sedang mengambil media...";
    result.replaceChildren();

    try {
      const response = await fetch("/api/pindl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url })
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || data.error || "Gagal mengambil media.");
      }

      const mediaUrl = data.video || data.image;
      if (!mediaUrl) throw new Error("Media tidak ditemukan pada tautan tersebut.");

      const media = document.createElement(data.video ? "video" : "img");
      media.src = mediaUrl;
      media.controls = Boolean(data.video);
      media.alt = "Media Pinterest";
      media.style.maxWidth = "100%";
      media.style.borderRadius = "12px";

      const download = document.createElement("a");
      download.href = mediaUrl;
      download.textContent = "Buka / unduh media";
      download.target = "_blank";
      download.rel = "noopener noreferrer";
      download.style.display = "block";
      download.style.marginTop = "12px";

      result.append(media, download);
      status.textContent = "Media berhasil ditemukan.";
    } catch (error) {
      status.textContent = error.message || "Terjadi kesalahan.";
    }
  });
})();

// --- TikTok Downloader ---
(() => {
  const form = document.getElementById("tiktok-dl-form");
  const input = document.getElementById("tiktok-dl-url");
  const status = document.getElementById("tiktok-dl-status");
  const result = document.getElementById("tiktok-dl-result");

  if (!form || form.dataset.tiktokReady) return;
  form.dataset.tiktokReady = "true";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    status.textContent = "Sedang mengambil media TikTok...";
    result.replaceChildren();

    try {
      const response = await fetch("/api/tiktok", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: input.value.trim() })
      });

      const data = await response.json();

      if (!response.ok || data.success !== true) {
        throw new Error(data.error || data.message || "Media TikTok gagal ditemukan.");
      }

      const author = data.author || {};
      const stats = data.stats || {};
      const info = document.createElement("p");
      info.textContent =
        `@${author.unique_id || author.uniqueId || "-"} · ` +
        `Tayangan ${Number(stats.play || 0).toLocaleString()} · ` +
        `Suka ${Number(stats.like || 0).toLocaleString()}`;
      result.appendChild(info);

      const title = document.createElement("p");
      title.textContent = data.title || "-";
      result.appendChild(title);

      const mediaItems = Array.isArray(data.images)
        ? data.images
        : data.images
          ? [data.images]
          : [];

      if (mediaItems.length) {
        mediaItems.forEach((url, index) => {
          const image = document.createElement("img");
          image.src = url;
          image.alt = `Foto TikTok ${index + 1}`;
          image.loading = "lazy";
          image.style.maxWidth = "100%";
          image.style.borderRadius = "12px";
          image.style.display = "block";
          image.style.marginTop = "12px";
          result.appendChild(image);

          const link = document.createElement("a");
          link.href = url;
          link.textContent = `Buka / unduh foto ${index + 1}`;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.style.display = "block";
          result.appendChild(link);
        });
      } else if (data.video) {
        const video = document.createElement("video");
        video.src = data.video;
        video.controls = true;
        video.playsInline = true;
        video.style.maxWidth = "100%";
        video.style.borderRadius = "12px";
        result.appendChild(video);

        const link = document.createElement("a");
        link.href = data.video;
        link.textContent = "Buka / unduh video";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.style.display = "block";
        link.style.marginTop = "12px";
        result.appendChild(link);
      } else {
        throw new Error("Video atau foto tidak ditemukan.");
      }

      if (data.audio) {
        const audio = document.createElement("audio");
        audio.src = data.audio;
        audio.controls = true;
        audio.style.display = "block";
        audio.style.marginTop = "12px";
        result.appendChild(audio);
      }

      status.textContent = "Media berhasil ditemukan.";
    } catch (error) {
      status.textContent = error.message || "Terjadi kesalahan.";
    }
  });
})();
