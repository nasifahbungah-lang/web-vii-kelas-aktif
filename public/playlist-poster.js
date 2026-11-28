
(() => {
  "use strict";

  const KEY = "viii_kelas_hebat_playlists";
  const $ = (selector) => document.querySelector(selector);

  // =========================
  // STYLE EDITOR POSTER
  // =========================

  const style = document.createElement("style");

  style.textContent = `
    #poster-modal {
      position: fixed;
      inset: 0;
      z-index: 99999;
      display: none;
      overflow-y: auto;
      background: rgba(5, 6, 14, .97);
      padding: 18px;
      color: white;
      box-sizing: border-box;
    }

    #poster-modal * {
      box-sizing: border-box;
    }

    #poster-modal .poster-wrap {
      max-width: 560px;
      margin: auto;
    }

    #poster-modal canvas {
      width: 100%;
      height: auto;
      display: block;
      margin-top: 16px;
      border-radius: 16px;
      background: #171923;
      box-shadow: 0 15px 55px #0009;
    }

    #poster-modal button {
      padding: 11px 15px;
      border: 0;
      border-radius: 10px;
      cursor: pointer;
      font-weight: 700;
      margin: 4px;
    }

    #poster-modal button:disabled {
      opacity: .5;
      cursor: wait;
    }

    #poster-modal .poster-primary {
      background: white;
      color: #111;
    }

    #poster-modal .poster-secondary {
      background: #292d39;
      color: white;
    }

    #poster-modal input[type="file"] {
      display: block;
      width: 100%;
      margin: 14px 0;
      padding: 12px;
      border: 1px solid #343849;
      border-radius: 10px;
      background: #151824;
      color: white;
    }

    #poster-modal input[type="range"] {
      width: 100%;
      accent-color: #b7a2ff;
    }

    #poster-modal .poster-controls {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin-top: 12px;
    }

    #poster-modal .poster-hint {
      color: #a9adbd;
      font-size: 13px;
      line-height: 1.6;
    }
  `;

  document.head.appendChild(style);

  // =========================
  // MODAL
  // =========================

  const modal = document.createElement("div");
  modal.id = "poster-modal";

  modal.innerHTML = `
    <div class="poster-wrap">

      <div style="
        display:flex;
        justify-content:space-between;
        align-items:center;
      ">
        <h2 style="margin:8px 0 14px">
          Buat Poster Playlist
        </h2>

        <button
          class="poster-secondary"
          id="poster-close"
          type="button"
        >✕</button>
      </div>

      <p class="poster-hint">
        Foto depan akan dihapus background-nya.
        Foto asli akan menjadi background blur.
      </p>

      <label for="poster-photo">Pilih foto utama</label>
      <input
        id="poster-photo"
        type="file"
        accept="image/*"
      >

      <label
        for="poster-blur"
        style="display:block;margin:14px 0 4px"
      >
        Blur Background:
        <b id="poster-blur-value">32</b>
      </label>

      <input
        id="poster-blur"
        type="range"
        min="0"
        max="60"
        value="32"
      >

      <div class="poster-controls">
        <button
          class="poster-primary"
          id="poster-process"
          type="button"
        >
          Hapus Background & Buat Poster
        </button>

        <button
          class="poster-secondary"
          id="poster-save"
          type="button"
        >
          Simpan PNG
        </button>
      </div>

      <p
        id="poster-status"
        class="poster-hint"
        aria-live="polite"
      >
        Pilih foto untuk mulai.
      </p>

      <canvas
        id="poster-canvas"
        width="1080"
        height="1920"
      ></canvas>

    </div>
  `;

  document.body.appendChild(modal);

  // =========================
  // STATE
  // =========================

  let currentPlaylist = null;
  let originalImage = null;
  let cutoutImage = null;
  let originalObjectURL = null;
  let renderVersion = 0;

  const canvas = $("#poster-canvas");
  const ctx = canvas.getContext("2d");

  const status = (message) => {
    $("#poster-status").textContent = message;
  };

  // =========================
  // IMAGE LOADER
  // =========================

  function loadImage(src, crossOrigin = false) {
    return new Promise((resolve, reject) => {
      const img = new Image();

      if (crossOrigin) {
        img.crossOrigin = "anonymous";
      }

      img.onload = () => resolve(img);
      img.onerror = () => reject(
        new Error("Gambar gagal dimuat.")
      );

      img.src = src;
    });
  }

  function rounded(ctx, x, y, w, h, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
  }

  function cover(ctx, img, x, y, w, h) {
    const scale = Math.max(
      w / img.width,
      h / img.height
    );

    const sw = w / scale;
    const sh = h / scale;

    ctx.drawImage(
      img,
      (img.width - sw) / 2,
      (img.height - sh) / 2,
      sw,
      sh,
      x,
      y,
      w,
      h
    );
  }

  // =========================
  // BACKGROUND
  // =========================

  function drawBackground(W, H, blur) {
    ctx.save();

    ctx.fillStyle = "#10111a";
    ctx.fillRect(0, 0, W, H);

    if (originalImage) {
      const scale = Math.max(
        W / originalImage.width,
        H / originalImage.height
      );

      const bgW = originalImage.width * scale * 1.18;
      const bgH = originalImage.height * scale * 1.18;

      ctx.filter = `blur(${blur}px)`;
      ctx.globalAlpha = .85;

      ctx.drawImage(
        originalImage,
        (W - bgW) / 2,
        (H - bgH) / 2,
        bgW,
        bgH
      );
    }

    ctx.restore();

    // Lapisan gelap
    const shade = ctx.createLinearGradient(0, 0, 0, H);

    shade.addColorStop(0, "rgba(8,8,18,.55)");
    shade.addColorStop(.5, "rgba(8,8,18,.25)");
    shade.addColorStop(1, "rgba(8,8,18,.75)");

    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);

    // Nuansa ungu
    const purple = ctx.createLinearGradient(0, 0, W, H);

    purple.addColorStop(
      0,
      "rgba(112,86,170,.17)"
    );

    purple.addColorStop(
      .5,
      "rgba(90,75,145,.06)"
    );

    purple.addColorStop(
      1,
      "rgba(30,20,55,.25)"
    );

    ctx.fillStyle = purple;
    ctx.fillRect(0, 0, W, H);
  }

  // =========================
  // MUSIC CARD
  // =========================

  async function drawMusicCard(song, pos) {
    const x = pos.x;
    const y = pos.y;
    const w = 270;
    const h = 365;

    ctx.save();

    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(pos.angle);
    ctx.translate(-w / 2, -h / 2);

    // Card shadow
    ctx.shadowColor = "rgba(0,0,0,.65)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 15;

    rounded(ctx, 0, 0, w, h, 25);
    ctx.fillStyle = "rgba(24,25,36,.94)";
    ctx.fill();

    ctx.shadowColor = "transparent";

    // Album cover
    ctx.save();

    rounded(ctx, 14, 14, 242, 165, 16);
    ctx.clip();

    try {
      if (!song.thumbnail) {
        throw new Error("Tidak ada thumbnail.");
      }

      const thumbnail = await loadImage(
        song.thumbnail,
        true
      );

      cover(
        ctx,
        thumbnail,
        14,
        14,
        242,
        165
      );
    } catch {
      const gradient = ctx.createLinearGradient(
        0, 0, 270, 180
      );

      gradient.addColorStop(0, "#55506f");
      gradient.addColorStop(1, "#191b29");

      ctx.fillStyle = gradient;
      ctx.fillRect(14, 14, 242, 165);

      ctx.fillStyle = "#fff";
      ctx.font = "bold 50px Arial";
      ctx.textAlign = "center";
      ctx.fillText("♫", 135, 110);
    }

    ctx.restore();

    // Song title
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff";
    ctx.font = "bold 20px Arial";

    ctx.fillText(
      String(song.title || "Untitled").slice(0, 23),
      17,
      220
    );

    // Artist
    ctx.fillStyle = "#bfc1ce";
    ctx.font = "16px Arial";

    ctx.fillText(
      String(song.author || "Unknown Artist").slice(0, 25),
      17,
      249
    );

    // Progress bar
    ctx.fillStyle = "rgba(255,255,255,.25)";
    rounded(ctx, 17, 278, 236, 5, 3);
    ctx.fill();

    ctx.fillStyle = "#c7b6ff";
    rounded(ctx, 17, 278, 95, 5, 3);
    ctx.fill();

    // Duration
    ctx.font = "13px Arial";
    ctx.fillStyle = "#c4c5d0";

    ctx.fillText("0:42", 17, 304);

    ctx.textAlign = "right";

    ctx.fillText(
      song.duration || "3:45",
      253,
      304
    );

    // Music controls
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.font = "bold 25px Arial";

    ctx.fillText(
      "◀◀     ▶     ▶▶",
      135,
      345
    );

    ctx.restore();
  }

  // =========================
  // STARS
  // =========================

  function drawStar(cx, cy, size) {
    ctx.save();

    ctx.translate(cx, cy);

    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 25;

    ctx.fillStyle = "#fff";

    ctx.beginPath();

    for (let i = 0; i < 10; i++) {
      const radius =
        i % 2 === 0 ? size : size * .23;

      const angle =
        -Math.PI / 2 + i * Math.PI / 5;

      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }

    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawSparkles() {
    const stars = [
      [90, 700, 8],
      [970, 680, 10],
      [130, 1100, 6],
      [920, 1120, 7],
      [540, 180, 5],
      [540, 1480, 6],
      [800, 500, 5],
      [280, 550, 5],
      [750, 900, 4],
      [300, 1350, 5]
    ];

    stars.forEach((star) => {
      drawStar(star[0], star[1], star[2]);
    });
  }

  // =========================
  // MAIN POSTER
  // =========================

  async function drawPoster() {
    if (!originalImage || !cutoutImage || !currentPlaylist) {
      return;
    }

    const version = ++renderVersion;

    const W = canvas.width;
    const H = canvas.height;

    const blur = Number($("#poster-blur").value);

    ctx.clearRect(0, 0, W, H);

    // Background foto asli blur
    drawBackground(W, H, blur);

    // Transformasi foto depan dan belakang
    // Menggunakan ukuran dan posisi yang sama.

    const maxW = 790;
    const maxH = 1510;

    const scale = Math.min(
      maxW / originalImage.width,
      maxH / originalImage.height
    );

    const photoW = originalImage.width * scale;
    const photoH = originalImage.height * scale;

    const photoX = (W - photoW) / 2;
    const photoY = 1580 - photoH;

    // Foto asli blur pada posisi subjek
    ctx.save();

    ctx.filter = `blur(${blur}px)`;
    ctx.globalAlpha = .75;

    ctx.drawImage(
      originalImage,
      photoX,
      photoY,
      photoW,
      photoH
    );

    ctx.restore();

    // Cahaya tengah
    const light = ctx.createRadialGradient(
      540, 850, 80,
      540, 850, 850
    );

    light.addColorStop(
      0,
      "rgba(177,145,255,.15)"
    );

    light.addColorStop(
      .6,
      "rgba(130,105,190,.06)"
    );

    light.addColorStop(
      1,
      "rgba(0,0,0,0)"
    );

    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);

    // Kartu lagu
    const positions = [
      { x: 28, y: 260, angle: -.035 },
      { x: 782, y: 260, angle: .035 },
      { x: 28, y: 1250, angle: .035 },
      { x: 782, y: 1250, angle: -.035 }
    ];

    const songs = (
      currentPlaylist.songs || []
    ).slice(0, 4);

    for (let i = 0; i < songs.length; i++) {
      if (version !== renderVersion) return;

      await drawMusicCard(
        songs[i],
        positions[i]
      );
    }

    // Bintang
    drawSparkles();

    positions.slice(0, songs.length).forEach((pos) => {
      drawStar(pos.x + 135, pos.y - 18, 15);
    });

    // Bayangan subjek
    ctx.save();

    ctx.filter = "blur(30px)";
    ctx.fillStyle = "rgba(0,0,0,.55)";

    ctx.beginPath();

    ctx.ellipse(
      540,
      1620,
      155,
      25,
      0,
      0,
      Math.PI * 2
    );

    ctx.fill();
    ctx.restore();

    // Foto depan transparan dan tajam
    ctx.save();

    ctx.shadowColor = "rgba(0,0,0,.5)";
    ctx.shadowBlur = 25;
    ctx.shadowOffsetY = 12;

    ctx.filter = "none";

    ctx.drawImage(
      cutoutImage,
      photoX,
      photoY,
      photoW,
      photoH
    );

    ctx.restore();

    // Vignette
    const vignette = ctx.createRadialGradient(
      540, 900, 380,
      540, 900, 1150
    );

    vignette.addColorStop(
      0,
      "rgba(0,0,0,0)"
    );

    vignette.addColorStop(
      1,
      "rgba(0,0,0,.45)"
    );

    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);

    // Footer
    ctx.textAlign = "center";

    ctx.fillStyle = "#fff";
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 12;

    ctx.font = "bold 34px Arial";

    ctx.fillText(
      "MUSIC COLLECTION",
      540,
      1835
    );

    ctx.shadowBlur = 0;

    ctx.font = "22px Arial";
    ctx.fillStyle = "#e0dced";

    ctx.fillText(
      currentPlaylist.name || "My Playlist",
      540,
      1880
    );

    ctx.textAlign = "left";
  }

  // =========================
  // OPEN EDITOR
  // =========================

  document.addEventListener("click", (event) => {
    const button = event.target.closest(
      "[data-create-poster]"
    );

    if (!button) return;

    try {
      const playlists = JSON.parse(
        localStorage.getItem(KEY) || "[]"
      );

      currentPlaylist = playlists.find(
        (playlist) =>
          playlist.id === Number(button.dataset.createPoster)
      );

      if (!currentPlaylist) {
        alert("Playlist tidak ditemukan.");
        return;
      }

      if (!currentPlaylist.songs?.length) {
        alert("Tambahkan lagu terlebih dahulu.");
        return;
      }

      originalImage = null;
      cutoutImage = null;

      $("#poster-photo").value = "";
      $("#poster-blur").value = 32;
      $("#poster-blur-value").textContent = "32";

      ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
      );

      if (originalObjectURL) {
        URL.revokeObjectURL(originalObjectURL);
        originalObjectURL = null;
      }

      status("Pilih foto untuk mulai membuat poster.");

      modal.style.display = "block";

    } catch (error) {
      console.error(error);
      alert("Gagal membuka editor poster.");
    }
  });

  // =========================
  // CLOSE
  // =========================

  $("#poster-close").onclick = () => {
    modal.style.display = "none";
  };

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      modal.style.display = "none";
    }
  });

  // =========================
  // BLUR SLIDER
  // =========================

  $("#poster-blur").addEventListener("input", async (event) => {
    const value = Number(event.target.value);

    $("#poster-blur-value").textContent = value;

    if (originalImage && cutoutImage) {
      try {
        await drawPoster();
      } catch (error) {
        console.error(error);
      }
    }
  });

  // =========================
  // PROCESS PHOTO
  // =========================

  $("#poster-process").onclick = async () => {
    const file = $("#poster-photo").files?.[0];

    if (!file) {
      alert("Pilih foto terlebih dahulu.");
      return;
    }

    if (!file.type.startsWith("image/")) {
      alert("File harus berupa gambar.");
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      alert("Ukuran foto maksimal 12 MB.");
      return;
    }

    const processButton = $("#poster-process");

    try {
      processButton.disabled = true;

      status("Membaca foto asli...");

      if (originalObjectURL) {
        URL.revokeObjectURL(originalObjectURL);
      }

      originalObjectURL = URL.createObjectURL(file);

      originalImage = await loadImage(
        originalObjectURL
      );

      status("Sedang menghapus background foto...");

      const form = new FormData();
      form.append("file", file);

      const response = await fetch(
        "/api/remove-background",
        {
          method: "POST",
          body: form
        }
      );

      let data;

      try {
        data = await response.json();
      } catch {
        throw new Error(
          "Server tidak mengirim respons JSON."
        );
      }

      if (
        !response.ok ||
        !data.success ||
        !data.url
      ) {
        throw new Error(
          data.error || "Penghapusan background gagal."
        );
      }

      status("Memuat foto transparan...");

      cutoutImage = await loadImage(
        data.url,
        true
      );

      status("Sedang menyusun poster...");

      await drawPoster();

      status(
        "Poster berhasil dibuat! Geser slider blur atau simpan PNG."
      );

    } catch (error) {
      console.error(error);

      status(
        error.message || "Terjadi kesalahan."
      );

      alert(
        error.message || "Gagal membuat poster."
      );

    } finally {
      processButton.disabled = false;
    }
  };

  // =========================
  // SAVE PNG
  // =========================

  $("#poster-save").onclick = async () => {
    if (!cutoutImage || !originalImage) {
      alert("Buat poster terlebih dahulu.");
      return;
    }

    try {
      await drawPoster();

      const link = document.createElement("a");

      link.download = "poster-playlist.png";

      link.href = canvas.toDataURL("image/png");

      link.click();

      status("Poster PNG berhasil disiapkan.");

    } catch (error) {
      console.error(error);

      alert(
        "Poster tidak dapat disimpan. Periksa apakah gambar sampul lagu mengizinkan akses dari website."
      );
    }
  };

})();
 
