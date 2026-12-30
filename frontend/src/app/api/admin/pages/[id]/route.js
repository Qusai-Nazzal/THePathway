import {
  isPositiveIntegerId,
  isSameOrigin,
  originForbidden,
  parseJsonBody,
  proxyPageRequest,
} from "@/lib/admin/server";

export async function GET(request, { params }) {
  const { id } = await params;

  if (!isPositiveIntegerId(id)) {
    return Response.json(
      { success: false, message: "The requested resource was not found.", errors: {} },
      { status: 404 },
    );
  }

  return proxyPageRequest(request, { method: "GET", path: `/admin/pages/${id}` });
}

export async function PUT(request, { params }) {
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

  const body = await parseJsonBody(request);

  if (!body || typeof body !== "object") {
    return Response.json(
      { success: false, message: "Invalid request body.", errors: {} },
      { status: 400 },
    );
  }

  return proxyPageRequest(request, {
    method: "PUT",
    path: `/admin/pages/${id}`,
    body,
    revalidate: true,
  });
}

export async function DELETE(request, { params }) {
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
    method: "DELETE",
    path: `/admin/pages/${id}`,
    revalidate: true,
  });
}
