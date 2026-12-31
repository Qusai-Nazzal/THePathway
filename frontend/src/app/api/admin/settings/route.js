import {
  PUBLIC_SITE_REVALIDATE_PATHS,
  isSameOrigin,
  originForbidden,
  parseJsonBody,
  proxyCmsRequest,
} from "@/lib/admin/server";

export async function GET(request) {
  return proxyCmsRequest(request, { method: "GET", path: "/admin/settings" });
}

export async function PUT(request) {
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
    method: "PUT",
    path: "/admin/settings",
    body,
    revalidate: PUBLIC_SITE_REVALIDATE_PATHS,
  });
}

