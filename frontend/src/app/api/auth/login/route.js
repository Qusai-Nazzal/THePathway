import {
  isSameOriginRequest,
  laravelRequest,
  setAuthCookie,
} from "@/lib/auth/server";

const GENERIC_CREDENTIALS_ERROR = "These credentials do not match our records.";

function json(body, status) {
  return Response.json(body, { status });
}

export async function POST(request) {
  if (!isSameOriginRequest(request)) {
    return json({ error: GENERIC_CREDENTIALS_ERROR }, 403);
  }

  let email = "";
  let password = "";

  try {
    const body = await request.json();
    email = typeof body?.email === "string" ? body.email.trim() : "";
    password = typeof body?.password === "string" ? body.password : "";
  } catch {
    return json({ error: GENERIC_CREDENTIALS_ERROR }, 401);
  }

  if (!email || !password) {
    return json({ error: GENERIC_CREDENTIALS_ERROR }, 401);
  }

  const { status, payload } = await laravelRequest("/auth/login", {
    method: "POST",
    body: { email, password },
  });

  if (status === 200 && payload?.success && payload.data?.access_token) {
    const user = payload.data.user;

    await setAuthCookie(payload.data.access_token);

    return json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      200,
    );
  }

  if (status === 429) {
    return json(
      { error: "Too many sign-in attempts. Please wait a moment and try again." },
      429,
    );
  }

  if (status === 401 || status === 422) {
    return json({ error: GENERIC_CREDENTIALS_ERROR }, 401);
  }

  return json(
    { error: "Sign-in is unavailable right now. Please try again shortly." },
    502,
  );
}
