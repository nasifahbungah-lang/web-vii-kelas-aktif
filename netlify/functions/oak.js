
exports.handler = async (event) => {
  if (event.httpMethod !== "GET") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method tidak diizinkan" })
    };
  }

  const key = process.env.OAK_API_KEY;

  if (!key) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "OAK_API_KEY belum diatur di Netlify" })
    };
  }

  try {
    const response = await fetch(
      "https://open-api.thenational.academy/api/v1/key-stages/3/subject/science/questions",
      {
        headers: {
          Authorization: `Bearer ${key}`,
          Accept: "application/json"
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        body: JSON.stringify({
          error: "Oak API gagal merespons",
          detail: data
        })
      };
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      },
      body: JSON.stringify(data)
    };
  } catch {
    return {
      statusCode: 502,
      body: JSON.stringify({ error: "Tidak dapat menghubungi Oak API" })
    };
  }
};

