const axios = require("axios");

const API_URL = "https://api.socialkit.dev/tiktok/download";

function validTikTokUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();

    return (
      url.protocol === "https:" &&
      (
        host === "tiktok.com" ||
        host.endsWith(".tiktok.com") ||
        host === "tt.site"
      )
    );
  } catch {
    return false;
  }
}

exports.handler = async (event) => {
  const headersOut = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  };

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: headersOut,
      body: JSON.stringify({
        success: false,
        message: "Method not allowed"
      })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const url = String(body.url || "").trim();
    const apiKey = process.env.SOCIALKIT_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        headers: headersOut,
        body: JSON.stringify({
          success: false,
          message: "SOCIALKIT_API_KEY belum diatur di Netlify."
        })
      };
    }

    if (!validTikTokUrl(url)) {
      return {
        statusCode: 400,
        headers: headersOut,
        body: JSON.stringify({
          success: false,
          message: "Masukkan tautan HTTPS TikTok yang valid."
        })
      };
    }

    const response = await axios.post(
      API_URL,
      {
        url,
        format: "mp4",
        quality: "720p"
      },
      {
        timeout: 30000,
        headers: {
          "Content-Type": "application/json",
          "x-access-key": apiKey
        }
      }
    );

    const data = response.data?.data;
    const downloadUrl =
      data?.downloadUrl ||
      data?.download_url ||
      data?.url ||
      "";

    if (!response.data?.success || !downloadUrl) {
      return {
        statusCode: 502,
        headers: headersOut,
        body: JSON.stringify({
          success: false,
          message:
            response.data?.message ||
            "SocialKit tidak memberikan tautan unduhan."
        })
      };
    }

    return {
      statusCode: 200,
      headers: headersOut,
      body: JSON.stringify({
        success: true,
        type: "video",
        title: data.title || "Video TikTok",
        author: data.author || {},
        stats: {
          play: 0,
          like: 0,
          comment: 0,
          share: 0
        },
        images: [],
        video: downloadUrl,
        audio: "",
        quality: data.quality || "720p",
        fileSize: data.fileSize || null,
        fileSizeMB: data.fileSizeMB || null,
        expiresIn: data.expiresIn || "sekitar 1 jam"
      })
    };
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      "Gagal memproses tautan. Periksa API key atau kredit SocialKit.";

    console.error(
      "SocialKit TikTok error:",
      error.response?.status || error.message,
      message
    );

    return {
      statusCode: error.response?.status || 502,
      headers: headersOut,
      body: JSON.stringify({
        success: false,
        message
      })
    };
  }
};
