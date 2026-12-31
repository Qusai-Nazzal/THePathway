import { notFound, redirect } from "next/navigation";
import ServiceEditor from "@/components/admin/ServiceEditor";
import { fetchAllCategories } from "@/lib/admin/server";
import { authedApiRequest } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Edit service | Pathway Dashboard" },
  description: "Edit a Pathway consultancy service.",
  robots: { index: false, follow: false },
};

export default async function EditServicePage({ params }) {
  const { id } = await params;

  if (!/^\d+$/.test(String(id))) {
    notFound();
  }

  const [{ status, payload }, { categories }] = await Promise.all([
    authedApiRequest(`/admin/services/${id}`),
    fetchAllCategories(),
  ]);

  if (status === 401) {
    redirect(`/login?next=${encodeURIComponent(`/dashboard/services/${id}/edit`)}`);
  }

  if (status === 403) {
    redirect("/dashboard/unauthorized");
  }

  if (status === 404 || !payload?.success || !payload.data) {
    notFound();
  }

  return <ServiceEditor service={payload.data} categories={categories} />;
}
