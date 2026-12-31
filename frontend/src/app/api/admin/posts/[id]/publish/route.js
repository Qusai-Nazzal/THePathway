import {
  INSIGHTS_REVALIDATE_PATHS,
  isPositiveIntegerId,
  isSameOrigin,
  originForbidden,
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

  return proxyCmsRequest(request, {
    method: "POST",
    path: `/admin/posts/${id}/publish`,
    revalidate: INSIGHTS_REVALIDATE_PATHS,
  });
}
