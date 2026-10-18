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
  $("#footer-class").textContent=data.className||"NEON CLASS";
  $("#stat-students").textContent=String(data.students.length).padStart(2,"0");
  $("#stat-lessons").textContent=String(data.lessons.length).padStart(2,"0");
  $("#stat-memories").textContent=String(data.memories.length).padStart(2,"0");
  $("#stat-attendance").textContent=String(data.attendance.length).padStart(2,"0");
  $("#setting-class").value=data.className||"";$("#setting-teacher").value=data.teacher||"";
  renderStructure();renderStudents();renderPiket();renderLessons();renderAttendance();renderMemories();renderMusic();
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
function renderLessons(){$("#lesson-list").innerHTML=data.lessons.map((l,i)=>`<tr><td><select data-i="${i}" data-k="day">${["Senin","Selasa","Rabu","Kamis","Jumat","Sabtu","Minggu"].map(d=>`<option ${l.day===d?"selected":""}>${d}</option>`).join("")}</select></td><td><input data-i="${i}" data-k="time" value="${esc(l.time)}"></td><td><input data-i="${i}" data-k="subject" value="${esc(l.subject)}"></td><td><input data-i="${i}" data-k="teacher" value="${esc(l.teacher)}"></td><td><button class="remove-btn" data-remove-lesson="${i}">Hapus</button></td></tr>`).join("")||'<tr><td colspan="5">Belum ada jadwal.</td></tr>';$$("[data-remove-lesson]").forEach(b=>b.onclick=()=>{data.lessons.splice(+b.dataset.removeLesson,1);renderLessons();});}
$("#add-lesson").onclick=()=>{data.lessons.push({day:"Senin",time:"07.00–08.00",subject:"Mata pelajaran",teacher:"Nama guru"});renderLessons();};
$("#save-lessons").onclick=async()=>{try{data.lessons=await api("/api/lessons",jsonOpts("PUT",collectFields("#lesson-list",data.lessons)));renderAll();toast("Jadwal pelajaran tersimpan.");}catch(e){toast(e.message)}};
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
(async function () {
  const title = document.getElementById('today-schedule-title');
  const date = document.getElementById('today-schedule-date');
  const list = document.getElementById('today-schedule-list');
  if (!title || !date || !list) return;

  const now = new Date();
  const day = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long', timeZone: 'Asia/Jakarta'
  }).format(now);

  const tanggal = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'full', timeZone: 'Asia/Jakarta'
  }).format(now);

  title.textContent = 'Jadwal Hari Ini — ' +
    day.charAt(0).toUpperCase() + day.slice(1);
  date.textContent = tanggal;

  try {
    const response = await fetch('/api/lessons', { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);

    const data = await response.json();
    const lessons = Array.isArray(data) ? data :
      (data.lessons || data.data || []);

    const normalize = s => String(s || '').toLocaleLowerCase('id-ID').trim();
    const today = normalize(day);
    const aliases = today === 'minggu' ? ['minggu', 'ahad'] :
      today === 'ahad' ? ['ahad', 'minggu'] : [today];

    const todaysLessons = lessons.filter(item =>
      aliases.includes(normalize(item.day))
    );

    list.replaceChildren();

    if (!todaysLessons.length) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = 'Belum ada jadwal untuk hari ini.';
      list.appendChild(p);
      return;
    }

    const ul = document.createElement('ul');
    ul.style.paddingLeft = '20px';

    todaysLessons.forEach(item => {
      const li = document.createElement('li');
      li.style.margin = '10px 0';

      const subject = document.createElement('strong');
      subject.textContent = item.subject || 'Mata pelajaran';

      const detail = document.createElement('div');
      detail.className = 'hint';
      detail.textContent = [item.time, item.teacher]
        .filter(Boolean).join(' · ');

      li.append(subject);
      if (detail.textContent) li.appendChild(detail);
      ul.appendChild(li);
    });

    list.appendChild(ul);
  } catch (error) {
    list.textContent = 'Jadwal belum dapat dimuat. Periksa koneksi dan API server.';
    console.error('Jadwal hari ini:', error);
  }
})();
