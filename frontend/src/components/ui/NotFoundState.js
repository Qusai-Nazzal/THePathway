import Button from "./Button";

export default function NotFoundState({
  title = "Page not found",
  message = "The page you are looking for does not exist or may have moved.",
}) {
  return (
    <section className="px-5 py-24 text-center sm:px-8">
      <p aria-hidden="true" className="font-serif text-7xl text-copper sm:text-8xl">
        404
      </p>
      <h1 className="mt-6 font-serif text-4xl text-navy">{title}</h1>
      <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-muted sm:text-lg">
        {message}
      </p>
      <div className="mt-8">
        <Button href="/">Go to the homepage</Button>
      </div>
    </section>
  );
}
