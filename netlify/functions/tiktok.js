const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Access-Control-Allow-Origin": "https://website-resmi-kelas-8.netlify.app",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "https://website-resmi-kelas-8.netlify.app",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      }
    });
  }

  if (req.method !== "POST") {
    return json({ success: false, error: "Gunakan metode POST." }, 405);
  }

  try {
    const body = await req.json();
    const match = String(body.url || "").match(/https?:\/\/[^\s]+/i);

    if (!match) {
      return json({ success: false, error: "Tautan tidak valid." }, 400);
    }

    const url = new URL(match[0].replace(/[),.]+$/, ""));
    const host = url.hostname.toLowerCase();

    if (
      url.protocol !== "https:" ||
      !(host === "tiktok.com" || host.endsWith(".tiktok.com"))
    ) {
      return json({ success: false, error: "Tautan harus berasal dari TikTok." }, 400);
    }

    const providers = [
      `https://www.tikwm.com/api/?url=${encodeURIComponent(url.href)}&hd=1`,
      `https://api.siputzx.my.id/api/d/tiktok?url=${encodeURIComponent(url.href)}`
    ];

    let data = null;

    for (const endpoint of providers) {
      try {
        const response = await fetch(endpoint, {
          signal: AbortSignal.timeout(15000),
          headers: { "User-Agent": "Mozilla/5.0" }
        });

        if (!response.ok) continue;

        const result = await response.json();
        const candidate = result?.data || result?.result || result;

        if (candidate && (
          candidate.play || candidate.video ||
          candidate.no_watermark || candidate.images
        )) {
          data = candidate;
          break;
        }
      } catch (error) {
        console.log("Provider gagal:", error.message);
      }
    }

    if (!data) {
      return json({
        success: false,
        error: "Media tidak ditemukan atau penyedia sedang bermasalah."
      }, 502);
    }

    const rawImages =
      data.images || data.image || data.photo || data.images_url || [];

    const images = Array.isArray(rawImages)
      ? rawImages
      : rawImages ? [rawImages] : [];

    const author = data.author || {};

    return json({
      success: true,
      type: images.length ? "photo" : "video",
      title: data.title || data.desc || "-",
      author: {
        nickname: author.nickname || author.name || "-",
        username: author.unique_id || author.uniqueId || "-"
      },
      stats: {
        play: data.play_count || data.stats?.playCount || 0,
        like: data.digg_count || data.like_count || 0,
        comment: data.comment_count || 0,
        share: data.share_count || 0
      },
      video: data.play || data.video || data.no_watermark ||
        data.play_url || data.video_url || null,
      images,
      audio: data.music || data.audio || data.music_url ||
        data.music_info?.url || null
    });
  } catch (error) {
    console.error(error);
    return json({
      success: false,
      error: "Terjadi kesalahan saat memproses tautan."
    }, 500);
  }
};
