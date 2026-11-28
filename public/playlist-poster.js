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
      <label for="poster-blur" style="display:block;margin:14px 0 4px;color:#ddd">
        Blur Background: <span id="poster-blur-value">32</span>
      </label>
      <input id="poster-blur" type="range" min="0" max="60" value="32" style="width:100%">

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
    const blur = Number($("#poster-blur")?.value || 32);

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#11131b";
    ctx.fillRect(0, 0, W, H);

    // Foto asli memenuhi seluruh background.
    if (originalImage) {
      ctx.save();
      ctx.filter = `blur(${blur}px)`;
      ctx.globalAlpha = 0.9;
      const scale = Math.max(W / originalImage.width, H / originalImage.height);
      const bw = originalImage.width * scale * 1.2;
      const bh = originalImage.height * scale * 1.2;
      ctx.drawImage(originalImage, (W-bw)/2, (H-bh)/2, bw, bh);
      ctx.restore();
    }

    const shade = ctx.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, "rgba(5,8,18,.48)");
    shade.addColorStop(.5, "rgba(5,8,18,.25)");
    shade.addColorStop(1, "rgba(5,8,18,.72)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);

    // Color grading hangat dan natural
    const warm = ctx.createLinearGradient(0, 0, W, H);
    warm.addColorStop(0, "rgba(255,224,205,.12)");
    warm.addColorStop(.5, "rgba(255,235,220,.07)");
    warm.addColorStop(1, "rgba(255,195,165,.13)");
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, W, H);

    // Foto asli dan foto cutout memakai transformasi yang SAMA
    const maxW = 850;
    const maxH = 1530;
    const scale = Math.min(
      maxW / originalImage.width,
      maxH / originalImage.height
    );

    const photoW = originalImage.width * scale;
    const photoH = originalImage.height * scale;
    const photoX = (W - photoW) / 2;
    const photoY = 1650 - photoH;

    // Background blur memenuhi seluruh poster
    ctx.save();
    ctx.filter = `blur(${Math.max(blur, 18)}px)`;
    const bgScale = Math.max(
      W / originalImage.width,
      H / originalImage.height
    );
    const bgW = originalImage.width * bgScale * 1.15;
    const bgH = originalImage.height * bgScale * 1.15;
    ctx.globalAlpha = .55;
    ctx.drawImage(
      originalImage,
      (W - bgW) / 2,
      (H - bgH) / 2,
      bgW,
      bgH
    );
    ctx.restore();

    // Foto asli tetap blur pada posisi dan ukuran yang sama
    ctx.save();
    ctx.filter = `blur(${Math.max(blur, 8)}px)`;
    ctx.globalAlpha = .72;
    ctx.drawImage(
      originalImage,
      photoX, photoY, photoW, photoH
    );
    ctx.restore();

    // Lapisan cahaya hangat
    const light = ctx.createRadialGradient(540, 850, 80, 540, 850, 900);
    light.addColorStop(0, "rgba(255,225,205,.18)");
    light.addColorStop(.55, "rgba(255,205,180,.07)");
    light.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);

    // Kartu musik di empat sudut.
    const songs = (currentPlaylist.songs || []).slice(0, 4);
    const positions = [
      {x:35, y:230, angle:-.035},
      {x:745, y:230, angle:.035},
      {x:35, y:1260, angle:.035},
      {x:745, y:1260, angle:-.035}
    ];

    for (let i = 0; i < songs.length; i++) {
      const song = songs[i];
      const pos = positions[i];
      const x = pos.x, y = pos.y, w = 300, h = 410;

      ctx.save();
      ctx.translate(x+w/2, y+h/2);
      ctx.rotate(pos.angle);
      ctx.translate(-w/2, -h/2);

      ctx.shadowColor = "rgba(0,0,0,.55)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 14;
      rounded(ctx, 0, 0, w, h, 28);
      ctx.fillStyle = "rgba(22,25,34,.94)";
      ctx.fill();
      ctx.shadowColor = "transparent";

      ctx.save();
      rounded(ctx, 15, 15, 270, 190, 18);
      ctx.clip();
      try {
        const thumb = await loadImage(song.thumbnail, true);
        cover(ctx, thumb, 15, 15, 270, 190);
      } catch {
        ctx.fillStyle = "#414653";
        ctx.fillRect(15, 15, 270, 190);
      }
      ctx.restore();

      ctx.textAlign = "left";
      ctx.fillStyle = "#fff";
      ctx.font = "bold 21px Arial";
      ctx.fillText(String(song.title || "Untitled").slice(0, 23), 18, 245);

      ctx.fillStyle = "#c4c7d0";
      ctx.font = "17px Arial";
      ctx.fillText(String(song.author || "Unknown Artist").slice(0, 25), 18, 275);

      ctx.fillStyle = "rgba(255,255,255,.25)";
      rounded(ctx, 18, 302, 264, 5, 3);
      ctx.fill();

      ctx.fillStyle = "#fff";
      rounded(ctx, 18, 302, 105, 5, 3);
      ctx.fill();

      ctx.font = "14px Arial";
      ctx.fillStyle = "#c5c8d0";
      ctx.fillText("0:42", 18, 330);
      ctx.textAlign = "right";
      ctx.fillText(song.duration || "3:45", 282, 330);

      ctx.textAlign = "center";
      ctx.fillStyle = "#fff";
      ctx.font = "bold 27px Arial";
      ctx.fillText("◀◀     ▶     ▶▶", 150, 380);
      ctx.restore();
    }

    // Bintang putih bercahaya di atas setiap kartu
    function drawStar(cx, cy, outer = 19) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.shadowColor = "rgba(255,255,255,.95)";
      ctx.shadowBlur = 28;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const radius = i % 2 === 0 ? outer : outer * .25;
        const angle = -Math.PI / 2 + i * Math.PI / 5;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    for (const pos of positions.slice(0, songs.length)) {
      drawStar(pos.x + 150, pos.y - 24, 17);
    }

    // Bayangan kontak di bawah subjek
    ctx.save();
    ctx.filter = "blur(28px)";
    ctx.fillStyle = "rgba(0,0,0,.58)";
    ctx.beginPath();
    ctx.ellipse(540, 1655, 145, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Foto depan: ukuran, posisi, dan skala SAMA dengan foto asli
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.48)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    ctx.filter = "saturate(1.06) sepia(.035)";
    ctx.drawImage(
      cutoutImage,
      photoX, photoY, photoW, photoH
    );
    ctx.restore();

    // Vignette lembut
    const vignette = ctx.createRadialGradient(540, 900, 400, 540, 900, 1150);
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,.48)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 12;
    ctx.font = "bold 34px Arial";
    ctx.fillText("MUSIC COLLECTION", 540, 1840);
    ctx.shadowBlur = 0;
    ctx.font = "22px Arial";
    ctx.fillStyle = "#eee";
    ctx.fillText(currentPlaylist.name || "My Playlist", 540, 1880);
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
