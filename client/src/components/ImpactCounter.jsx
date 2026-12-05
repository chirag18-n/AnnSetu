export function ImpactCounter({ stats, isDemoFallback = false }) {
  const items = [
    {
      label: 'Meals Rescued',
      value: stats?.totalMealsRescued ?? 0,
      sub: 'Delivered safely to recipients',
      accent: 'text-white',
    },
    {
      label: 'Active Meal Packets',
      value: stats?.activeMealPackets ?? 0,
      sub: 'Unexpired surplus available',
      accent: 'text-harvest',
    },
    {
      label: 'Partner NGOs',
      value: stats?.totalNgos ?? 0,
      sub: 'Verified food rescue orgs',
      accent: 'text-white',
    },
    {
      label: 'Community Zones',
      value: stats?.totalCommunityAreas ?? 0,
      sub: 'Mapped distribution hubs',
      accent: 'text-harvest-light',
    },
  ];

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-4">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-harvest-light">
              {item.label}
            </p>
            <p className={`mt-2 font-display text-3xl font-bold ${item.accent}`}>
              {Number(item.value).toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-cream/80">{item.sub}</p>
          </div>
        ))}
      </div>
      <p className="text-right text-[11px] font-medium text-cream/75">
        {isDemoFallback
          ? 'Demonstration baseline shown (connect backend API for live MongoDB totals)'
          : 'Live statistics synced from MongoDB'}
      </p>
    </div>
  );
}
