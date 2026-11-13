export default async (req) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "https://website-resmi-kelas-8.netlify.app",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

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
        { success: false, error: "Masukkan judul lagu atau tautan Spotify." },
        { status: 400, headers }
      );
    }

    let link = query;

    if (!/^https?:\/\/open\.spotify\.com\/track\/[a-zA-Z0-9]+/i.test(query)) {
      const searchURL = new URL("https://api.zenzxz.my.id/search/spotify");
      searchURL.searchParams.set("q", query);

      const searchResponse = await fetch(searchURL);
      if (!searchResponse.ok) throw new Error("Layanan pencarian Spotify sedang bermasalah.");

      const search = await searchResponse.json();
      const first = search?.result?.results?.[0];

      if (!search.status || !first?.id) {
        throw new Error("Lagu tidak ditemukan.");
      }

      link = `https://open.spotify.com/track/${first.id}`;
    }

    const trackId = link.match(/\/track\/([a-zA-Z0-9]+)/)?.[1];

    if (!trackId) throw new Error("Tautan Spotify tidak valid.");

    return Response.json({
      success: true,
      track: {
        id: trackId,
        url: `https://open.spotify.com/track/${trackId}`,
        embed: `https://open.spotify.com/embed/track/${trackId}`
      }
    }, { headers });

  } catch (error) {
    return Response.json({
      success: false,
      error: error.message || "Pencarian Spotify gagal."
    }, { status: 500, headers });
  }
};
