export default function LoadingState({ message = "Loading…" }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-4 py-16 text-center">
      <span
        aria-hidden="true"
        className="h-10 w-10 animate-spin rounded-full border-2 border-stone border-t-copper"
      />
      <p className="text-base text-muted">{message}</p>
    </div>
  );
}
