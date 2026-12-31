import ServiceEditor from "@/components/admin/ServiceEditor";
import { fetchAllCategories } from "@/lib/admin/server";

export const metadata = {
  title: { absolute: "Create service | Pathway Dashboard" },
  description: "Create a new Pathway consultancy service.",
  robots: { index: false, follow: false },
};

export default async function CreateServicePage() {
  const { categories } = await fetchAllCategories();

  return <ServiceEditor service={null} categories={categories} />;
}
