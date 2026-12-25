import NotFoundState from "@/components/ui/NotFoundState";

export const metadata = {
  title: "Page not found",
  description:
    "The page you are looking for does not exist or may have moved. Return to the Pathway homepage or explore our services.",
};

export default function NotFound() {
  return <NotFoundState />;
}
