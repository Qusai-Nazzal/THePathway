import {
  SERVICES_REVALIDATE_PATHS,
  isPositiveIntegerId,
  isSameOrigin,
  originForbidden,
  parseJsonBody,
  proxyCmsRequest,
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

  const body = await parseJsonBody(request);

  if (!body || typeof body !== "object" || typeof body.is_visible !== "boolean") {
    return Response.json(
      {
        success: false,
        message: "The is visible field is required.",
        errors: { is_visible: ["The is visible field is required."] },
      },
      { status: 422 },
    );
  }

  return proxyCmsRequest(request, {
    method: "POST",
    path: `/admin/services/${id}/visibility`,
    body: { is_visible: body.is_visible },
    revalidate: SERVICES_REVALIDATE_PATHS,
  });
}
