import { notFound, redirect } from "next/navigation";
import PageEditor from "@/components/admin/PageEditor";
import { authedApiRequest, getSessionUser } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Edit page | Pathway Dashboard" },
  description: "Edit a Pathway website page.",
  robots: { index: false, follow: false },
};

export default async function EditPagePage({ params }) {
  const { id } = await params;

  if (!/^\d+$/.test(String(id))) {
    notFound();
  }

  const [session, { status, payload }] = await Promise.all([
    getSessionUser(),
    authedApiRequest(`/admin/pages/${id}`),
  ]);

  const abilities = session.status === "ok" ? session.abilities : [];

  if (status === 401) {
    redirect(`/login?next=${encodeURIComponent(`/dashboard/pages/${id}/edit`)}`);
  }

  if (status === 403) {
    redirect("/dashboard/unauthorized");
  }

  if (status === 404 || !payload?.success || !payload.data) {
    notFound();
  }

  return <PageEditor page={payload.data} abilities={abilities} />;
}
