import {
  SERVICES_REVALIDATE_PATHS,
  isPositiveIntegerId,
  isSameOrigin,
  originForbidden,
  parseJsonBody,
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

  return proxyCmsRequest(request, { method: "GET", path: `/admin/services/${id}` });
}

export async function PUT(request, { params }) {
  if (!isSameOrigin(request)) {
    return originForbidden();
  }

  const { id } = await params;

  if (!isPositiveIntegerId(id)) {
    return notFound();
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
    path: `/admin/services/${id}`,
    body,
    revalidate: SERVICES_REVALIDATE_PATHS,
  });
}

export async function DELETE(request, { params }) {
  if (!isSameOrigin(request)) {
    return originForbidden();
  }

  const { id } = await params;

  if (!isPositiveIntegerId(id)) {
    return notFound();
  }

  return proxyCmsRequest(request, {
    method: "DELETE",
    path: `/admin/services/${id}`,
    revalidate: SERVICES_REVALIDATE_PATHS,
  });
}
