import {
  isPositiveIntegerId,
  isSameOrigin,
  originForbidden,
  proxyCmsRequest,
} from "@/lib/admin/server";

function notFound() {
  return Response.json(
    { success: false, message: "The requested resource was not found.", errors: {} },
    { status: 404 },
  );
}

export async function GET(request, { params }) {
  const { id } = await params;

  if (!isPositiveIntegerId(id)) {
    return notFound();
  }

  return proxyCmsRequest(request, { method: "GET", path: `/admin/media/${id}` });
}

export async function DELETE(request, { params }) {
  if (!isSameOrigin(request)) {
    return originForbidden();
  }

  const { id } = await params;

  if (!isPositiveIntegerId(id)) {
    return notFound();
  }

  return proxyCmsRequest(request, { method: "DELETE", path: `/admin/media/${id}` });
}
