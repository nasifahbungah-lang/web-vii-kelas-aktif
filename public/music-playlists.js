(() => {
  const $ = (s) => document.querySelector(s);
  const KEY = "viii_kelas_hebat_playlists";

  let playlists = [];
  let activeId = null;

  try {
    playlists = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(playlists)) playlists = [];
  } catch {
    playlists = [];
  }

  const save = () => localStorage.setItem(KEY, JSON.stringify(playlists));
  const esc = (v = "") => String(v).replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));

  function render() {
    const grid = $("#playlist-grid");
    const detail = $("#playlist-detail");

    if (!grid || !detail) return;

    grid.style.display = activeId ? "none" : "grid";
    detail.style.display = activeId ? "block" : "none";

    grid.innerHTML = playlists.map(p => `
      <article class="panel" style="padding:12px;cursor:pointer">
        <img src="${esc(p.cover || "")}" alt=""
          style="width:100%;height:150px;object-fit:cover;border-radius:12px;background:#222"
          onerror="this.style.display='none'">
        <h3 style="margin:10px 0 4px">${esc(p.name)}</h3>
        <p class="hint">${p.songs.length} lagu</p>
        <button class="btn btn-primary" data-open="${p.id}">Buka Playlist</button>
        <button class="remove-btn" data-delete="${p.id}">Hapus</button>
      </article>
    `).join("") || `<p class="empty">Belum ada playlist. Tekan Tambah Playlist untuk membuatnya.</p>`;

    grid.querySelectorAll("[data-open]").forEach(b => {
      b.onclick = () => {
        activeId = Number(b.dataset.open);
        render();
      };
    });

    grid.querySelectorAll("[data-delete]").forEach(b => {
      b.onclick = () => {
        if (!confirm("Hapus playlist ini?")) return;
        playlists = playlists.filter(p => p.id !== Number(b.dataset.delete));
        save();
        render();
      };
    });

    if (!activeId) return;

    const p = playlists.find(x => x.id === activeId);
    if (!p) {
      activeId = null;
      render();
      return;
    }

    $("#playlist-detail-content").innerHTML = `
      <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
        <img src="${esc(p.cover || "")}" alt=""
          style="width:125px;height:125px;object-fit:cover;border-radius:14px;background:#222"
          onerror="this.style.display='none'">
        <div>
          <span class="kicker">PLAYLIST</span>
          <h2>${esc(p.name)}</h2>
          <p class="hint">${p.songs.length} lagu</p>
          <button class="btn btn-primary" data-create-poster="${p.id}" type="button">✦ Buat Poster</button>
        </div>
      </div>
      <div style="margin-top:18px">
        ${p.songs.map((song, i) => `
          <div class="track" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
            <img src="${esc(song.thumbnail || "")}" alt=""
              style="width:75px;height:55px;object-fit:cover;border-radius:8px"
              onerror="this.style.display='none'">
            <div style="flex:1;min-width:120px">
              <b>${esc(song.title)}</b>
              <p class="hint">${esc(song.author || "YouTube")}</p>
            </div>
            <button class="btn btn-primary" data-song-play="${i}">▶ Putar</button>
            <button class="remove-btn" data-song-delete="${i}">Hapus</button>
          </div>
        `).join("") || `<p class="empty">Playlist ini belum memiliki lagu.</p>`}
      </div>
    `;

    $("#playlist-detail-content").querySelectorAll("[data-song-play]").forEach(b => {
      b.onclick = () => playYoutube(p.songs[Number(b.dataset.songPlay)]);
    });

    $("#playlist-detail-content").querySelectorAll("[data-song-delete]").forEach(b => {
      b.onclick = () => {
        p.songs.splice(Number(b.dataset.songDelete), 1);
        save();
        render();
      };
    });
  }

  function playYoutube(song) {
    const player = $("#spotify-player");
    const now = $("#now-playing");
    if (!song || !player) return;

    const frame = document.createElement("iframe");
    frame.src = `https://www.youtube.com/embed/${encodeURIComponent(song.videoId)}?autoplay=1&rel=0`;
    frame.title = song.title || "YouTube Player";
    frame.width = "100%";
    frame.height = "240";
    frame.allow = "autoplay; encrypted-media; picture-in-picture";
    frame.allowFullscreen = true;
    frame.style.cssText = "border:0;border-radius:12px";
    player.replaceChildren(frame);

    if (now) now.textContent = song.title || "YouTube";
  }

  $("#add-playlist-btn")?.addEventListener("click", () => {
    const name = prompt("Masukkan nama playlist:");
    if (!name || !name.trim()) return;

    const playlist = {
      id: Date.now(),
      name: name.trim(),
      cover: "",
      songs: []
    };

    playlists.push(playlist);
    save();
    render();

    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/*";
    picker.style.display = "none";
    document.body.appendChild(picker);

    picker.addEventListener("change", async () => {
      const file = picker.files?.[0];
      if (!file) {
        picker.remove();
        return;
      }

      if (!file.type.startsWith("image/")) {
        alert("Pilih file gambar yang valid.");
        picker.remove();
        return;
      }

      if (file.size > 12 * 1024 * 1024) {
        alert("Ukuran foto maksimal 12 MB.");
        picker.remove();
        return;
      }

      const form = new FormData();
      form.append("file", file);

      try {
        const response = await fetch("/api/playlist-cover", {
          method: "POST",
          body: form
        });

        const data = await response.json();

        if (!response.ok || !data.success || !data.url) {
          throw new Error(data.error || "Upload foto gagal.");
        }

        playlist.cover = data.url;
        save();
        render();
        alert("Foto sampul berhasil diunggah!");
      } catch (error) {
        alert(error.message || "Gagal mengunggah foto sampul.");
      } finally {
        picker.remove();
      }
    });

    picker.click();
  });

  $("#back-playlists")?.addEventListener("click", () => {
    activeId = null;
    render();
  });

  document.addEventListener("click", event => {
    const button = event.target.closest("[data-add-youtube]");
    if (!button) return;

    if (!playlists.length) {
      alert("Buat playlist terlebih dahulu.");
      return;
    }

    const video = JSON.parse(button.dataset.addYoutube);
    const choices = playlists.map((p, i) => `${i + 1}. ${p.name}`).join("\n");
    const answer = prompt("Tambahkan lagu ke playlist nomor:\n" + choices);

    if (!answer) return;

    const index = Number(answer) - 1;
    const playlist = playlists[index];

    if (!playlist) {
      alert("Nomor playlist tidak valid.");
      return;
    }

    if (playlist.songs.some(s => s.videoId === video.videoId)) {
      alert("Lagu sudah ada di playlist.");
      return;
    }

    playlist.songs.push(video);
    save();
    render();
    alert("Lagu berhasil ditambahkan ke " + playlist.name);
  });

  window.addEventListener("youtubeResultsReady", render);
  render();

  window.addEventListener("storage", event => {
    if (event.key !== KEY) return;
    try {
      playlists = JSON.parse(event.newValue || "[]");
      render();
    } catch {}
  });
})();
