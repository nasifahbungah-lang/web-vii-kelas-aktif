const axios = require("axios");
const cheerio = require("cheerio");

const ALLOWED_HOSTS = [
  "pinterest.com",
  "www.pinterest.com",
  "pin.it"
];

function validPinterestUrl(value) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      ALLOWED_HOSTS.includes(url.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  };

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ success: false, message: "Method not allowed" })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const url = String(body.url || "").trim();

    if (!validPinterestUrl(url)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          message: "Masukkan tautan HTTPS Pinterest yang valid."
        })
      };
    }

    const response = await axios.get(url, {
      timeout: 20000,
      maxContentLength: 4 * 1024 * 1024,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36",
        "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7"
      }
    });

    const finalUrl = new URL(response.request.res.responseUrl || url);

    if (
      finalUrl.protocol !== "https:" ||
      !(
        finalUrl.hostname === "pinterest.com" ||
        finalUrl.hostname.endsWith(".pinterest.com")
      )
    ) {
      throw new Error("Redirect Pinterest tidak valid.");
    }

    const $ = cheerio.load(response.data);
    const leafText = $('script[data-test-id="leaf-snippet"]').text();
    const videoText = $('script[data-test-id="video-snippet"]').text();

    if (!leafText) {
      throw new Error("Metadata Pinterest tidak ditemukan.");
    }

    const info = JSON.parse(leafText);
    const videoInfo = videoText ? JSON.parse(videoText) : null;
    const image = info.image || "";
    const video = videoInfo?.contentUrl || "";

    if (!image && !video) {
      throw new Error("Media tidak ditemukan pada tautan tersebut.");
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        isVideo: Boolean(video),
        title: info.name || info.description || "Pinterest Media",
        image,
        video
      })
    };
  } catch (error) {
    return {
      statusCode: 502,
      headers,
      body: JSON.stringify({
        success: false,
        message: error.message || "Gagal mengambil media Pinterest."
      })
    };
  }
};
