import { notFound, redirect } from "next/navigation";
import InquiryDetailWorkspace from "@/components/admin/InquiryDetailWorkspace";
import { authedApiRequest } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Inquiry | Pathway Dashboard" },
  description: "View a Pathway contact inquiry.",
  robots: { index: false, follow: false },
};

export default async function DashboardInquiryDetailPage({ params }) {
  const { id } = await params;

  if (!/^\d+$/.test(String(id))) {
    notFound();
  }

  const { status, payload } = await authedApiRequest(`/admin/inquiries/${id}`);

  if (status === 401) {
    redirect(`/login?next=${encodeURIComponent(`/dashboard/inquiries/${id}`)}`);
  }

  if (status === 403) {
    redirect("/dashboard/unauthorized");
  }

  if (status === 404 || !payload?.success || !payload.data) {
    notFound();
  }

  return <InquiryDetailWorkspace inquiry={payload.data} />;
}
