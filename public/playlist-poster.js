(() => {
  const KEY = "viii_kelas_hebat_playlists";
  const $ = s => document.querySelector(s);

  const style = document.createElement("style");
  style.textContent = `
    #poster-modal {
      position:fixed; inset:0; z-index:99999; display:none;
      overflow:auto; background:rgba(5,7,13,.96);
      padding:18px; color:white;
    }
    #poster-modal .poster-wrap {
      max-width:560px; margin:auto;
    }
    #poster-modal canvas {
      width:100%; height:auto; display:block;
      border-radius:14px; background:#171923;
      box-shadow:0 15px 55px #0009;
    }
    #poster-modal button {
      padding:11px 15px; border:0; border-radius:10px;
      cursor:pointer; font-weight:700; margin:4px;
    }
    #poster-modal .poster-primary {
      background:#fff; color:#111;
    }
    #poster-modal .poster-secondary {
      background:#292d39; color:white;
    }
    #poster-modal input { max-width:100%; margin:10px 0; }
  `;
  document.head.appendChild(style);

  const modal = document.createElement("div");
  modal.id = "poster-modal";
  modal.innerHTML = `
    <div class="poster-wrap">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h2 style="margin:8px 0 14px">Buat Poster Playlist</h2>
        <button class="poster-secondary" id="poster-close">✕</button>
      </div>
      <p style="color:#aaa;font-size:13px">
        Pilih foto utama. Background akan dihapus otomatis.
        Poster menggunakan maksimal 4 lagu pertama.
      </p>
      <input id="poster-photo" type="file" accept="image/*">
      <div>
        <button class="poster-primary" id="poster-process">Hapus Background & Buat Poster</button>
        <button class="poster-secondary" id="poster-save">Simpan PNG</button>
      </div>
      <p id="poster-status" style="font-size:13px;color:#bbb"></p>
      <canvas id="poster-canvas" width="1080" height="1920"></canvas>
    </div>
  `;
  document.body.appendChild(modal);

  let currentPlaylist = null;
  let originalImage = null;
  let cutoutImage = null;

  const status = text => {
    $("#poster-status").textContent = text;
  };

  function loadImage(src, crossOrigin = false) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (crossOrigin) img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function rounded(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function cover(ctx, img, x, y, w, h) {
    const scale = Math.max(w / img.width, h / img.height);
    const sw = w / scale, sh = h / scale;
    ctx.drawImage(
      img,
      (img.width - sw) / 2,
      (img.height - sh) / 2,
      sw, sh, x, y, w, h
    );
  }

  async function drawPoster() {
    if (!cutoutImage || !currentPlaylist) return;

    const canvas = $("#poster-canvas");
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    // Foto asli sebagai background blur.
    if (originalImage) {
      ctx.save();
      ctx.filter = "blur(32px)";
      ctx.globalAlpha = 0.85;

      const scale = Math.max(
        W / originalImage.width,
        H / originalImage.height
      );
      const bw = originalImage.width * scale * 1.15;
      const bh = originalImage.height * scale * 1.15;

      ctx.drawImage(originalImage, (W-bw)/2, (H-bh)/2, bw, bh);
      ctx.restore();
    }

    // Overlay gelap.
    const overlay = ctx.createLinearGradient(0, 0, W, H);
    overlay.addColorStop(0, "rgba(20,25,40,0.25)");
    overlay.addColorStop(1, "rgba(5,8,18,0.65)");
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, W, H);

    const glow = (x, y, radius, color) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, color);
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.fillRect(x-radius, y-radius, radius*2, radius*2);
    };

    glow(540, 760, 700, "rgba(255,220,235,.34)");
    glow(540, 1500, 650, "rgba(90,120,180,.25)");

    const songs = (currentPlaylist.songs || []).slice(0, 4);
    const positions = [
      {x:55, y:230, angle:-.09},
      {x:625, y:230, angle:.09},
      {x:55, y:1240, angle:.08},
      {x:625, y:1240, angle:-.08}
    ];

    for (let i = 0; i < songs.length; i++) {
      const song = songs[i];
      const pos = positions[i];
      const x = pos.x, y = pos.y, w = 400, h = 440;

      ctx.save();
      ctx.translate(x+w/2, y+h/2);
      ctx.rotate(pos.angle);
      ctx.translate(-w/2, -h/2);

      ctx.shadowColor = "rgba(0,0,0,.55)";
      ctx.shadowBlur = 35;
      ctx.shadowOffsetY = 18;
      rounded(ctx, 0, 0, w, h, 34);
      ctx.fillStyle = "rgba(35,38,47,.88)";
      ctx.fill();

      ctx.shadowColor = "transparent";
      ctx.save();
      rounded(ctx, 20, 20, 360, 250, 22);
      ctx.clip();

      try {
        const thumb = await loadImage(song.thumbnail, true);
        cover(ctx, thumb, 20, 20, 360, 250);
      } catch {
        ctx.fillStyle = "#555";
        ctx.fillRect(20, 20, 360, 250);
      }
      ctx.restore();

      ctx.fillStyle = "#fff";
      ctx.font = "bold 27px Arial";
      ctx.fillText("♫  PLAYLIST", 25, 315);

      ctx.font = "bold 25px Arial";
      const title = String(song.title || "Untitled").slice(0, 25);
      ctx.fillText(title, 25, 355);

      ctx.font = "21px Arial";
      ctx.fillStyle = "#d0d0d0";
      ctx.fillText(String(song.author || "YouTube").slice(0, 28), 25, 385);

      ctx.strokeStyle = "#ddd";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(25, 405);
      ctx.lineTo(375, 405);
      ctx.stroke();

      ctx.font = "bold 28px Arial";
      ctx.fillStyle = "#fff";
      ctx.fillText("◀◀       ▶       ▶▶", 78, 435);

      ctx.restore();
    }

    // Lapisan foto transparan yang lebih besar di belakang foto utama.
    const maxW = 790, maxH = 1510;
    const scale = Math.min(maxW/cutoutImage.width, maxH/cutoutImage.height);
    const pw = cutoutImage.width * scale;
    const ph = cutoutImage.height * scale;
    const px = (W-pw)/2;
    const py = (H-ph)/2 + 20;

    ctx.save();
    ctx.globalAlpha = .38;
    ctx.shadowColor = "#fff";
    ctx.shadowBlur = 65;
    ctx.drawImage(cutoutImage, px-12, py-12, pw+24, ph+24);
    ctx.restore();

    // Foto utama berada paling depan.
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.35)";
    ctx.shadowBlur = 28;
    ctx.drawImage(cutoutImage, px, py, pw, ph);
    ctx.restore();

    // Kilauan dekoratif.
    function sparkle(x, y, size) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = "rgba(255,255,255,.9)";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#fff";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.lineTo(size, 0);
      ctx.moveTo(0, -size);
      ctx.lineTo(0, size);
      ctx.stroke();
      ctx.restore();
    }

    [[75,190,24],[1000,190,20],[85,1170,22],[990,1150,24],
     [180,1660,15],[900,1680,18]].forEach(p => sparkle(...p));

    const footer = "MUSIC COLLECTION";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.font = "bold 42px Arial";
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 15;
    ctx.fillText(footer, 540, 1850);
    ctx.shadowBlur = 0;
    ctx.font = "22px Arial";
    ctx.fillStyle = "#ddd";
    ctx.fillText(currentPlaylist.name || "My Playlist", 540, 1890);
    ctx.textAlign = "left";
  }

  document.addEventListener("click", event => {
    const button = event.target.closest("[data-create-poster]");
    if (!button) return;

    try {
      const playlists = JSON.parse(localStorage.getItem(KEY) || "[]");
      currentPlaylist = playlists.find(
        p => p.id === Number(button.dataset.createPoster)
      );
      if (!currentPlaylist) return alert("Playlist tidak ditemukan.");

      if (!currentPlaylist.songs?.length) {
        return alert("Tambahkan lagu terlebih dahulu.");
      }

      originalImage = null;
      cutoutImage = null;
      $("#poster-photo").value = "";
      status("Pilih foto untuk mulai membuat poster.");
      modal.style.display = "block";
      drawPoster().catch(() => {});
    } catch {
      alert("Gagal membuka editor poster.");
    }
  });

  $("#poster-close").onclick = () => {
    modal.style.display = "none";
  };

  $("#poster-process").onclick = async () => {
    const file = $("#poster-photo").files?.[0];
    if (!file) return alert("Pilih foto terlebih dahulu.");
    if (!file.type.startsWith("image/")) return alert("File harus berupa gambar.");
    if (file.size > 12 * 1024 * 1024) return alert("Ukuran foto maksimal 12 MB.");

    try {
      status("Sedang menghapus background foto...");
      $("#poster-process").disabled = true;

      originalImage = await loadImage(URL.createObjectURL(file));

      const form = new FormData();
      form.append("file", file);

      const response = await fetch("/api/remove-background", {
        method: "POST",
        body: form
      });
      const data = await response.json();

      if (!response.ok || !data.success || !data.url) {
        throw new Error(data.error || "Penghapusan background gagal.");
      }

      cutoutImage = await loadImage(data.url, true);
      await drawPoster();
      status("Poster berhasil dibuat! Kamu bisa menyimpan PNG.");
    } catch (error) {
      status(error.message || "Terjadi kesalahan.");
      alert(error.message || "Gagal membuat poster.");
    } finally {
      $("#poster-process").disabled = false;
    }
  };

  $("#poster-save").onclick = () => {
    if (!cutoutImage) return alert("Buat poster terlebih dahulu.");

    try {
      const link = document.createElement("a");
      link.download = "poster-playlist.png";
      link.href = $("#poster-canvas").toDataURL("image/png");
      link.click();
    } catch {
      alert("Gambar tidak dapat diekspor. Periksa akses gambar sampul lagu.");
    }
  };
})();
