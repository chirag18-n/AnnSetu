export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-forest/25 bg-white p-8 text-center shadow-sm">
      {Icon && <Icon className="mx-auto h-9 w-9 text-forest/40" />}
      <h3 className="mt-3 font-display text-lg font-bold text-forest">{title}</h3>
      {description && <p className="mx-auto mt-1 max-w-md text-xs text-stone-600">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
