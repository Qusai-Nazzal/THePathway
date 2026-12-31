import { proxyCmsRequest } from "@/lib/admin/server";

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
  return proxyCmsRequest(request, {
    method: "GET",
    path: `/admin/inquiries${suffix ? `?${suffix}` : ""}`,
  });
}
