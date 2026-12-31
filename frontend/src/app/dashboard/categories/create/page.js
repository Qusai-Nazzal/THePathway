import CategoryEditor from "@/components/admin/CategoryEditor";

export const metadata = {
  title: { absolute: "Create category | Pathway Dashboard" },
  description: "Create a new Pathway Insights category.",
  robots: { index: false, follow: false },
};

export default function CreateCategoryPage() {
  return <CategoryEditor category={null} />;
}
