export default function EmptyState({
  title = "Nothing here yet",
  message,
  action,
}) {
  return (
    <div className="rounded-[2px] border border-dashed border-stone bg-white/40 px-6 py-12 text-center">
      <h3 className="font-serif text-2xl text-navy">{title}</h3>
      {message ? (
        <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-muted">{message}</p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
