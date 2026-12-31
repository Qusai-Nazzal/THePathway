import {
  INSIGHTS_REVALIDATE_PATHS,
  isSameOrigin,
  originForbidden,
  parseJsonBody,
  proxyCmsRequest,
} from "@/lib/admin/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = new URLSearchParams();

  for (const key of ["page", "per_page", "status", "search", "category"]) {
    const value = searchParams.get(key);
    if (value) {
      query.set(key, value);
    }
  }

  const suffix = query.toString();
  return proxyCmsRequest(request, {
    method: "GET",
    path: `/admin/posts${suffix ? `?${suffix}` : ""}`,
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

  return proxyCmsRequest(request, {
    method: "POST",
    path: "/admin/posts",
    body,
    revalidate: INSIGHTS_REVALIDATE_PATHS,
  });
}
