const yts = require("yt-search");

exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "https://website-resmi-kelas-8.netlify.app",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers,
      body: ""
    };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({
        success: false,
        error: "Gunakan metode POST."
      })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const query = String(body.query || "").trim();

    if (!query) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: "Masukkan judul lagu atau kata pencarian."
        })
      };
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

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        results: videos
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: error.message || "Pencarian YouTube gagal."
      })
    };
  }
};
