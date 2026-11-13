import yts from "yt-search";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "https://website-resmi-kelas-8.netlify.app",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }

  if (req.method !== "POST") {
    return Response.json(
      { success: false, error: "Gunakan metode POST." },
      { status: 405, headers }
    );
  }

  try {
    const body = await req.json();
    const query = String(body.query || "").trim();

    if (!query) {
      return Response.json(
        { success: false, error: "Masukkan judul lagu atau kata pencarian." },
        { status: 400, headers }
      );
    }

    const results = await yts(query);
    const videos = results.all
      .filter(item => item.type === "video" && item.videoId)
      .slice(0, 8)
      .map(item => ({
        videoId: item.videoId,
        url: item.url,
        title: item.title,
        description: item.description || "",
        thumbnail: item.thumbnail || item.image || "",
        duration: item.timestamp || "",
        seconds: item.seconds || 0,
        views: item.views || 0,
        author: item.author?.name || "YouTube"
      }));

    if (!videos.length) {
      throw new Error("Video tidak ditemukan.");
    }

    return Response.json({
      success: true,
      results: videos
    }, { headers });

  } catch (error) {
    return Response.json({
      success: false,
      error: error.message || "Pencarian YouTube gagal."
    }, { status: 500, headers });
  }
};
