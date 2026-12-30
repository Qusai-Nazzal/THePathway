import {
  isPositiveIntegerId,
  isSameOrigin,
  originForbidden,
  proxyPageRequest,
} from "@/lib/admin/server";

export async function POST(request, { params }) {
  if (!isSameOrigin(request)) {
    return originForbidden();
  }

  const { id } = await params;

  if (!isPositiveIntegerId(id)) {
    return Response.json(
      { success: false, message: "The requested resource was not found.", errors: {} },
      { status: 404 },
    );
  }

  return proxyPageRequest(request, {
    method: "POST",
    path: `/admin/pages/${id}/archive`,
    revalidate: true,
  });
}
