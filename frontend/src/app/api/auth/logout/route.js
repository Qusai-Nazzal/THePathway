import {
  clearAuthCookie,
  getAuthToken,
  isSameOriginRequest,
  laravelRequest,
} from "@/lib/auth/server";

export async function POST(request) {
  if (!isSameOriginRequest(request)) {
    return Response.json(
      { error: "Sign-out could not be completed from this origin." },
      { status: 403 },
    );
  }

  let revoked = false;
  const token = await getAuthToken();

  if (token) {
    try {
      const { status } = await laravelRequest("/auth/logout", {
        method: "POST",
        token,
      });

      revoked = status === 200;
    } catch {
      revoked = false;
    }
  }

  await clearAuthCookie();

  return Response.json({ success: true, revoked });
}
