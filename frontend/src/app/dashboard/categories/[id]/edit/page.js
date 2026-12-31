import { notFound, redirect } from "next/navigation";
import CategoryEditor from "@/components/admin/CategoryEditor";
import { authedApiRequest } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Edit category | Pathway Dashboard" },
  description: "Edit a Pathway Insights category.",
  robots: { index: false, follow: false },
};

export default async function EditCategoryPage({ params }) {
  const { id } = await params;

  if (!/^\d+$/.test(String(id))) {
    notFound();
  }

  const { status, payload } = await authedApiRequest(`/admin/categories/${id}`);

  if (status === 401) {
    redirect(`/login?next=${encodeURIComponent(`/dashboard/categories/${id}/edit`)}`);
  }

  if (status === 403) {
    redirect("/dashboard/unauthorized");
  }

  if (status === 404 || !payload?.success || !payload.data) {
    notFound();
  }

  return <CategoryEditor category={payload.data} />;
}
