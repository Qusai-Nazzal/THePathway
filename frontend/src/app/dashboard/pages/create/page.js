import PageEditor from "@/components/admin/PageEditor";
import { getSessionUser } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Create page | Pathway Dashboard" },
  description: "Create a new Pathway website page.",
  robots: { index: false, follow: false },
};

export default async function CreatePagePage() {
  const session = await getSessionUser();
  const abilities = session.status === "ok" ? session.abilities : [];

  return <PageEditor page={null} abilities={abilities} />;
}
