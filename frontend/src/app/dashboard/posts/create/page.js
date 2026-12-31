import PostCreateEntry from "@/components/admin/PostCreateEntry";
import { fetchAllCategories } from "@/lib/admin/server";
import { getSessionUser } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Create post | Pathway Dashboard" },
  description: "Create a new Pathway Insights article.",
  robots: { index: false, follow: false },
};

export default async function CreatePostPage() {
  const [session, { categories }] = await Promise.all([
    getSessionUser(),
    fetchAllCategories(),
  ]);
  const abilities = session.status === "ok" ? session.abilities : [];

  return <PostCreateEntry categories={categories} abilities={abilities} />;
}
