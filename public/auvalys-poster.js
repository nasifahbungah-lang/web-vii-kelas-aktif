(() => {
  const form = document.getElementById("auvalys-form");
  if (!form) return;

  const photo = document.getElementById("auvalys-photo");
  const button = document.getElementById("auvalys-create");
  const status = document.getElementById("auvalys-status");
  const result = document.getElementById("auvalys-result");
  const preview = document.getElementById("auvalys-preview");
  const download = document.getElementById("auvalys-download");
  let currentUrl = null;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const file = photo.files && photo.files[0];
    const songs = [...form.querySelectorAll(".auvalys-song")]
      .map(input => input.value.trim())
      .filter(Boolean);

    if (!file) {
      status.textContent = "Pilih foto terlebih dahulu.";
      return;
    }
    if (!file.type.startsWith("image/")) {
      status.textContent = "File harus berupa gambar.";
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      status.textContent = "Ukuran foto maksimal 15 MB.";
      return;
    }
    if (songs.length < 1 || songs.length > 5) {
      status.textContent = "Masukkan 1 sampai 5 judul lagu.";
      return;
    }

    const body = new FormData();
    body.append("file", file);
    body.append("songs", JSON.stringify(songs));

    button.disabled = true;
    result.style.display = "none";
    status.textContent = "Sedang membuat poster Auvalys. Mohon tunggu...";

    try {
      const response = await fetch("/api/auvalys-poster", {
        method: "POST",
        body
      });

      if (!response.ok) {
        let message = "Gagal membuat poster.";
        try {
          const data = await response.json();
          message = data.error || data.message || message;
        } catch (_) {}
        throw new Error(message);
      }

      const data = await response.json();
      if (!data.success || !data.imageBase64) {
        throw new Error("Data gambar poster tidak lengkap.");
      }

      const binary = atob(data.imageBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      const blob = new Blob([bytes], {
        type: data.contentType || "image/png"
      });

      if (!blob.type.startsWith("image/")) {
        throw new Error("Format gambar poster tidak valid.");
      }

      if (currentUrl) URL.revokeObjectURL(currentUrl);
      currentUrl = URL.createObjectURL(blob);
      preview.src = currentUrl;
      download.href = currentUrl;
      result.style.display = "block";
      status.textContent = "Poster berhasil dibuat!";
    } catch (error) {
      status.textContent = "Gagal: " + (error.message || "Terjadi kesalahan.");
    } finally {
      button.disabled = false;
    }
  });

  window.addEventListener("beforeunload", () => {
    if (currentUrl) URL.revokeObjectURL(currentUrl);
  });
})();