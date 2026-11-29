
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
    if (!cutoutImage || !originalImage || !currentPlaylist) return;

    const W = canvas.width;
    const H = canvas.height;
    const version = ++renderVersion;
    const blur = Number($("#poster-blur").value);

    ctx.clearRect(0, 0, W, H);

    // 1. Background: foto asli memenuhi poster dengan blur.
    ctx.fillStyle = "#20232d";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.filter = `blur(${Math.max(blur, 12)}px)`;
    const bgScale = Math.max(
      W / originalImage.width,
      H / originalImage.height
    );
    const bgW = originalImage.width * bgScale * 1.18;
    const bgH = originalImage.height * bgScale * 1.18;
    ctx.drawImage(originalImage, (W - bgW) / 2, (H - bgH) / 2, bgW, bgH);
    ctx.restore();

    // Warna latar seperti referensi: terang di atas, gelap di bawah.
    const atmosphere = ctx.createLinearGradient(0, 0, 0, H);
    atmosphere.addColorStop(0, "rgba(190,198,213,.48)");
    atmosphere.addColorStop(.38, "rgba(170,174,190,.20)");
    atmosphere.addColorStop(.68, "rgba(20,24,31,.38)");
    atmosphere.addColorStop(1, "rgba(5,8,12,.88)");
    ctx.fillStyle = atmosphere;
    ctx.fillRect(0, 0, W, H);

    // Cahaya lembut di belakang subjek.
    const glow = ctx.createRadialGradient(540, 780, 60, 540, 780, 760);
    glow.addColorStop(0, "rgba(255,229,216,.30)");
    glow.addColorStop(.55, "rgba(255,218,205,.10)");
    glow.addColorStop(1, "rgba(255,218,205,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 2. Kartu musik. Semua kartu digambar DI BELAKANG foto utama.
    const songs = (currentPlaylist.songs || []).slice(0, 4);
    const positions = [
      { x: 38,  y: 245,  angle: -0.075 },
      { x: 742, y: 205,  angle:  0.075 },
      { x: 35,  y: 1190, angle:  0.065 },
      { x: 745, y: 1165, angle: -0.065 }
    ];

    for (let i = 0; i < songs.length; i++) {
      if (version !== renderVersion) return;
      const song = songs[i];
      const pos = positions[i];
      const w = 300;
      const h = 455;

      ctx.save();
      ctx.translate(pos.x + w / 2, pos.y + h / 2);
      ctx.rotate(pos.angle);
      ctx.translate(-w / 2, -h / 2);

      // Bayangan kartu.
      ctx.shadowColor = "rgba(0,0,0,.48)";
      ctx.shadowBlur = 30;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 16;

      rounded(ctx, 0, 0, w, h, 30);
      ctx.fillStyle = "rgba(54,56,62,.96)";
      ctx.fill();

      ctx.shadowColor = "transparent";
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255,255,255,.42)";
      rounded(ctx, 1, 1, w - 2, h - 2, 29);
      ctx.stroke();

      // Label kecil di bagian atas.
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(255,255,255,.62)";
      ctx.font = "italic 12px Arial";
      ctx.fillText("♪  PLAYING FROM PLAYLIST", 18, 25);

      // Sampul lagu.
      ctx.save();
      rounded(ctx, 15, 40, 270, 205, 17);
      ctx.clip();

      try {
        if (song.thumbnail) {
          const thumb = await loadImage(song.thumbnail, true);
          cover(ctx, thumb, 15, 40, 270, 205);
        } else {
          ctx.fillStyle = "#777984";
          ctx.fillRect(15, 40, 270, 205);
        }
      } catch {
        ctx.fillStyle = "#777984";
        ctx.fillRect(15, 40, 270, 205);
      }
      ctx.restore();

      // Judul dan penyanyi.
      ctx.fillStyle = "#fff";
      ctx.font = "bold 21px Arial";
      ctx.fillText(String(song.title || "Untitled").slice(0, 24), 18, 285);

      ctx.fillStyle = "rgba(255,255,255,.70)";
      ctx.font = "17px Arial";
      ctx.fillText(String(song.author || "Unknown Artist").slice(0, 25), 18, 312);

      // Ikon hati.
      ctx.textAlign = "right";
      ctx.font = "27px Arial";
      ctx.fillStyle = "#fff";
      ctx.fillText("♡", 280, 285);

      // Progress bar.
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(255,255,255,.36)";
      rounded(ctx, 18, 342, 264, 5, 3);
      ctx.fill();

      ctx.fillStyle = "#fff";
      rounded(ctx, 18, 342, 105, 5, 3);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(123, 344.5, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();

      ctx.font = "13px Arial";
      ctx.fillStyle = "rgba(255,255,255,.72)";
      ctx.fillText("0:42", 18, 369);
      ctx.textAlign = "right";
      ctx.fillText(song.duration || "3:45", 282, 369);

      // Kontrol pemutar musik.
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff";
      ctx.font = "bold 27px Arial";
      ctx.fillText("◀◀", 75, 423);
      ctx.font = "bold 35px Arial";
      ctx.fillText("Ⅱ", 150, 426);
      ctx.font = "bold 27px Arial";
      ctx.fillText("▶▶", 225, 423);

      // Garis volume di bawah.
      ctx.textAlign = "left";
      ctx.font = "15px Arial";
      ctx.fillStyle = "rgba(255,255,255,.78)";
      ctx.fillText("◖))", 17, 445);
      ctx.textAlign = "right";
      ctx.fillText("◖))", 282, 445);

      ctx.restore();
    }

    // 3. Bintang berkilau di sekitar kartu.
    function drawSparkle(x, y, size) {
      ctx.save();
      ctx.translate(x, y);
      ctx.shadowColor = "rgba(255,255,255,.95)";
      ctx.shadowBlur = 25;
      ctx.strokeStyle = "rgba(255,255,255,.95)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(0, size);
      ctx.moveTo(-size, 0);
      ctx.lineTo(size, 0);
      ctx.stroke();

      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(0, 0, size * .22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const sparkles = [
      [40, 225, 22], [155, 225, 13], [770, 190, 18],
      [1000, 1160, 20], [70, 1165, 17], [570, 1760, 14],
      [910, 850, 12], [170, 900, 10]
    ];
    sparkles.forEach(s => drawSparkle(s[0], s[1], s[2]));

    // 4. FOTO UTAMA: BESAR, DI TENGAH, DAN DI DEPAN KARTU
    const maxW = W * 0.94;
    const maxH = H * 0.96;

    const photoScale = Math.min(
      maxW / cutoutImage.width,
      maxH / cutoutImage.height
    );

    const photoW = cutoutImage.width * photoScale;
    const photoH = cutoutImage.height * photoScale;

    const photoX = (W - photoW) / 2;
    const photoY = H - photoH + 8;

    // Bayangan lantai agar kaki terlihat berpijak.
    ctx.save();
    const groundShadow = ctx.createRadialGradient(
      W / 2, H - 48, 8,
      W / 2, H - 48, W * 0.34
    );
    groundShadow.addColorStop(0, "rgba(0,0,0,.58)");
    groundShadow.addColorStop(.55, "rgba(0,0,0,.24)");
    groundShadow.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = groundShadow;
    ctx.beginPath();
    ctx.ellipse(W / 2, H - 48, W * 0.34, 75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Cahaya lembut di belakang tubuh.
    ctx.save();
    const subjectGlow = ctx.createRadialGradient(
      W / 2, H * 0.53, 30,
      W / 2, H * 0.53, W * 0.48
    );
    subjectGlow.addColorStop(0, "rgba(255,235,225,.20)");
    subjectGlow.addColorStop(.6, "rgba(255,225,215,.07)");
    subjectGlow.addColorStop(1, "rgba(255,225,215,0)");

    ctx.fillStyle = subjectGlow;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Drop shadow mengikuti bentuk subjek, bukan kotak gambar.
    ctx.save();
    ctx.filter =
      "drop-shadow(0px 18px 22px rgba(0,0,0,.48)) saturate(1.04) sepia(.025)";
    ctx.drawImage(cutoutImage, photoX, photoY, photoW, photoH);
    ctx.restore();

    // 5. Vignette tipis, tidak menutupi detail foto.
    const vignette = ctx.createRadialGradient(540, 850, 500, 540, 850, 1150);
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,.30)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);

    // Identitas poster sendiri, bukan logo aplikasi referensi.
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,.94)";
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 10;
    ctx.font = "bold 34px Arial";
    ctx.fillText("MUSIC COLLECTION", 540, 1835);
    ctx.shadowBlur = 0;
    ctx.font = "22px Arial";
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.fillText(currentPlaylist.name || "My Playlist", 540, 1880);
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
 
