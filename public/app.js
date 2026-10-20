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
    {q:"Planet yang dikenal sebagai Planet Merah adalah ...", a:["Venus","Mars","Jupiter","Merkurius"], k:1},
    {q:"Proses tumbuhan membuat makanan disebut ...", a:["Respirasi","Evaporasi","Fotosintesis","Kondensasi"], k:2},
    {q:"Rumus kimia air adalah ...", a:["CO2","O2","NaCl","H2O"], k:3},
    {q:"Organ tubuh yang memompa darah adalah ...", a:["Paru-paru","Jantung","Ginjal","Lambung"], k:1},
    {q:"Satuan gaya dalam SI adalah ...", a:["Joule","Watt","Newton","Meter"], k:2},
    {q:"Benua terbesar di dunia adalah ...", a:["Asia","Afrika","Eropa","Australia"], k:0},
    {q:"Hewan yang mengalami metamorfosis sempurna adalah ...", a:["Kucing","Kupu-kupu","Ayam","Kambing"], k:1},
    {q:"Pusat tata surya kita adalah ...", a:["Bumi","Bulan","Matahari","Mars"], k:2}
  ];

  let quiz = [];
  let qi = 0, score = 0, answered = false, finished = false;
  const qbox = $("quiz-question"), opts = $("quiz-options");
  const next = $("quiz-next");

  function startQuiz() {
    quiz = [...quizBank].sort(() => Math.random() - 0.5);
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
    ctx.fillStyle="#090914";ctx.fillRect(0,0,300,300);
    ctx.fillStyle="#fb7185";ctx.fillRect(food.x*cell,food.y*cell,cell-1,cell-1);
    snake.forEach((p,i)=>{
      ctx.fillStyle=i===0?"#c084fc":"#7c3aed";
      ctx.fillRect(p.x*cell,p.y*cell,cell-1,cell-1);
    });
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
    if(!alive)return;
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


/* Preset AM: daftar link TikTok dan link unduhan yang diberikan pengguna */
(() => {
  const $ = id => document.getElementById(id);
  const form = $("preset-form");
  if (!form) return;

  const storageKey = "kelasVIII_preset_am_v1";
  let items = [];
  try {
    items = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(items)) items = [];
  } catch (_) { items = []; }

  function validUrl(value, hosts) {
    try {
      const u = new URL(value);
      return u.protocol === "https:" &&
        hosts.some(host => u.hostname === host ||
          u.hostname.endsWith("." + host));
    } catch (_) { return false; }
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
      $("preset-notice").textContent = "Daftar berhasil disimpan di browser ini.";
      return true;
    } catch (_) {
      $("preset-notice").textContent = "Penyimpanan browser penuh atau tidak tersedia.";
      return false;
    }
  }

  function addLink(card, label, url) {
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = label;
    card.appendChild(a);
  }

  function render() {
    const list = $("preset-list");
    list.replaceChildren();
    const term = $("preset-search").value.trim().toLowerCase();
    const large = $("preset-large").checked;

    const shown = items.filter(item =>
      item.name.toLowerCase().includes(term) &&
      (!large || (Number.isFinite(item.size) && item.size >= 5))
    );

    if (!shown.length) {
      const p = document.createElement("p");
      p.textContent = "Belum ada preset yang cocok.";
      list.appendChild(p);
      return;
    }

    shown.forEach(item => {
      const card = document.createElement("article");
      card.className = "preset-card";
      const title = document.createElement("h3");
      title.textContent = item.name;
      card.appendChild(title);

      const details = document.createElement("p");
      details.textContent = "Format: " + item.format + " · Ukuran: " +
        (Number.isFinite(item.size) ? item.size + " MB" : "belum diketahui");
      card.appendChild(details);

      addLink(card, "Buka TikTok", item.tiktok);
      if (item.download) addLink(card, "Buka tautan unduhan", item.download);

      const del = document.createElement("button");
      del.type = "button";
      del.className = "preset-delete";
      del.textContent = "Hapus";
      del.onclick = () => {
        items = items.filter(x => x.id !== item.id);
        save();
        render();
      };
      card.appendChild(del);
      list.appendChild(card);
    });
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const name = $("preset-name").value.trim();
    const tiktok = $("preset-link").value.trim();
    const download = $("preset-download").value.trim();
    const sizeText = $("preset-size").value.trim();
    const size = sizeText === "" ? null : Number(sizeText);

    if (!name || !validUrl(tiktok, ["tiktok.com"])) {
      $("preset-notice").textContent = "Masukkan nama dan tautan HTTPS TikTok yang valid.";
      return;
    }
    if (download && !validUrl(download, [
      "mediafire.com", "drive.google.com", "mega.nz",
      "github.com", "dropbox.com"
    ])) {
      $("preset-notice").textContent =
        "Tautan unduhan harus HTTPS dari sumber yang didukung.";
      return;
    }
    if (size !== null && (!Number.isFinite(size) || size < 0)) {
      $("preset-notice").textContent = "Ukuran file tidak valid.";
      return;
    }

    items.unshift({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      name, tiktok, download,
      format: $("preset-format").value,
      size
    });

    if (!save()) {
      items.shift();
      return;
    }
    form.reset();
    render();
  });

  $("preset-search").addEventListener("input", render);
  $("preset-large").addEventListener("change", render);
  render();
})();
