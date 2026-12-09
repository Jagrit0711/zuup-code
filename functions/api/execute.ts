const PISTON_API = "https://emkc.org/api/v2/piston/execute";

type ExecuteRequestBody = {
  language?: string;
  version?: string;
  files?: Array<{ content?: string }>;
  stdin?: string;
};

type ExecuteEnv = {
  PISTON_API_KEY?: string;
};

export async function onRequest({ request, env }: { request: Request; env?: ExecuteEnv }) {
  if (request.method !== "POST") {
    return Response.json(
      { message: "Method Not Allowed" },
      {
        status: 405,
        headers: { Allow: "POST" },
      }
    );
  }

  try {
    const { language, version, files, stdin } = (await request.json()) as ExecuteRequestBody;

    if (!language || !version || !files || !Array.isArray(files)) {
      return Response.json(
        {
          message: "Missing required fields: language, version, files",
        },
        { status: 400 }
      );
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (env?.PISTON_API_KEY) {
      headers.Authorization = env.PISTON_API_KEY;
    }

    const pistonResponse = await fetch(PISTON_API, {
      method: "POST",
      headers,
      body: JSON.stringify({
        language,
        version,
        files,
        ...(stdin !== undefined ? { stdin } : {}),
      }),
    });

    const data = await pistonResponse.json();

    return Response.json(data, {
      status: pistonResponse.status,
    });
  } catch (error: unknown) {
    console.error("Piston proxy error:", error);

    return Response.json(
      {
        message: "Failed to reach Piston API",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 502 }
    );
  }
}