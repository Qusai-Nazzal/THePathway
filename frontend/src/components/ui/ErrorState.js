import Button from "./Button";

export default function ErrorState({
  title = "Something went wrong",
  message = "We could not load this content right now. Please try again.",
  onRetry,
  action,
}) {
  return (
    <div
      role="alert"
      className="rounded-[2px] border border-error/40 bg-error/5 px-6 py-10 text-center"
    >
      <h3 className="font-serif text-2xl text-navy">{title}</h3>
      <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-muted">{message}</p>
      {action ??
        (onRetry ? (
          <div className="mt-6">
            <Button variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          </div>
        ) : null)}
    </div>
  );
}
