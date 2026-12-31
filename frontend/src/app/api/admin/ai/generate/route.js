import {
  isSameOrigin,
  originForbidden,
  parseJsonBody,
  proxyCmsRequest,
} from "@/lib/admin/server";

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return originForbidden();
  }

  const body = await parseJsonBody(request);

  if (!body || typeof body !== "object") {
    return Response.json(
      { success: false, message: "Invalid request body.", errors: {} },
      { status: 400 },
    );
  }

  return proxyCmsRequest(request, {
    method: "POST",
    path: "/admin/ai/generate",
    body,
  });
}
