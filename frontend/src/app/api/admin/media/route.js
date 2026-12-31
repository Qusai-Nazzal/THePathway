import {
  isSameOrigin,
  originForbidden,
  proxyCmsRequest,
  proxyFormRequest,
} from "@/lib/admin/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = new URLSearchParams();

  for (const key of ["page", "per_page", "search", "mime_type", "sort"]) {
    const value = searchParams.get(key);
    if (value) {
      query.set(key, value);
    }
  }

  const suffix = query.toString();
  return proxyCmsRequest(request, {
    method: "GET",
    path: `/admin/media${suffix ? `?${suffix}` : ""}`,
  });
}

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return originForbidden();
  }

  let incoming;
  try {
    incoming = await request.formData();
  } catch {
    return Response.json(
      { success: false, message: "Invalid upload.", errors: {} },
      { status: 400 },
    );
  }

  const file = incoming.get("file");
  const altText = incoming.get("alt_text");

  if (!file || typeof file === "string") {
    return Response.json(
      {
        success: false,
        message: "The file field is required.",
        errors: { file: ["The file field is required."] },
      },
      { status: 422 },
    );
  }

  const outgoing = new FormData();
  outgoing.append("file", file, file.name || "upload");
  if (typeof altText === "string" && altText.trim()) {
    outgoing.append("alt_text", altText.trim());
  }

  return proxyFormRequest(request, { path: "/admin/media", formData: outgoing });
}
