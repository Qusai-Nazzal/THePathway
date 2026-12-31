import {
  PUBLIC_SITE_REVALIDATE_PATHS,
  isSameOrigin,
  originForbidden,
  parseJsonBody,
  proxyCmsRequest,
} from "@/lib/admin/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const location = searchParams.get("location");
  const query = location ? `?location=${encodeURIComponent(location)}` : "";

  return proxyCmsRequest(request, { method: "GET", path: `/admin/navigation${query}` });
}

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
    path: "/admin/navigation",
    body,
    revalidate: PUBLIC_SITE_REVALIDATE_PATHS,
  });
}

