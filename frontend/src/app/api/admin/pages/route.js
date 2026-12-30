import {
  isSameOrigin,
  originForbidden,
  parseJsonBody,
  proxyPageRequest,
} from "@/lib/admin/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = new URLSearchParams();

  for (const key of ["page", "per_page", "status", "search"]) {
    const value = searchParams.get(key);
    if (value) {
      query.set(key, value);
    }
  }

  const suffix = query.toString();
  return proxyPageRequest(request, {
    method: "GET",
    path: `/admin/pages${suffix ? `?${suffix}` : ""}`,
  });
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

  return proxyPageRequest(request, {
    method: "POST",
    path: "/admin/pages",
    body,
  });
}
