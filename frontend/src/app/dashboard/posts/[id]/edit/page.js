import { notFound, redirect } from "next/navigation";
import PostEditor from "@/components/admin/PostEditor";
import { fetchAllCategories } from "@/lib/admin/server";
import { authedApiRequest, getSessionUser } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Edit post | Pathway Dashboard" },
  description: "Edit a Pathway Insights article.",
  robots: { index: false, follow: false },
};

export default async function EditPostPage({ params }) {
  const { id } = await params;

  if (!/^\d+$/.test(String(id))) {
    notFound();
  }

  const [session, { status, payload }, { categories }] = await Promise.all([
    getSessionUser(),
    authedApiRequest(`/admin/posts/${id}`),
    fetchAllCategories(),
  ]);

  const abilities = session.status === "ok" ? session.abilities : [];

  if (status === 401) {
    redirect(`/login?next=${encodeURIComponent(`/dashboard/posts/${id}/edit`)}`);
  }

  if (status === 403) {
    redirect("/dashboard/unauthorized");
  }

  if (status === 404 || !payload?.success || !payload.data) {
    notFound();
  }

  return <PostEditor post={payload.data} categories={categories} abilities={abilities} />;
}
