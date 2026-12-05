export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-forest/20 border-t-forest" />
      <p className="text-xs font-semibold tracking-wide text-stone-600">{label}</p>
    </div>
  );
}
