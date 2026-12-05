const STATUS_MAP = {
  available: { label: 'Available', classes: 'bg-emerald-100 text-forest border-emerald-200' },
  claimed_by_ngo: { label: 'NGO Claimed', classes: 'bg-sky-100 text-sky-900 border-sky-200' },
  ngo_declined: {
    label: 'Needs Community Route',
    classes: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  community_approved: {
    label: 'Community Approved',
    classes: 'bg-harvest/25 text-[#6D4405] border-harvest/50',
  },
  pickup_assigned: {
    label: 'Volunteer Assigned',
    classes: 'bg-indigo-100 text-indigo-900 border-indigo-200',
  },
  collected: { label: 'Collected', classes: 'bg-purple-100 text-purple-900 border-purple-200' },
  delivered: { label: 'Delivered', classes: 'bg-forest text-white border-forest' },
  open: { label: 'Open Pickup', classes: 'bg-harvest/20 text-[#6D4405] border-harvest/40' },
  accepted: { label: 'Accepted', classes: 'bg-sky-100 text-sky-900 border-sky-200' },
  verified: { label: 'Verified', classes: 'bg-emerald-100 text-forest border-emerald-300' },
  pending: { label: 'Pending Review', classes: 'bg-amber-100 text-amber-900 border-amber-300' },
  rejected: { label: 'Rejected', classes: 'bg-rose-100 text-rose-900 border-rose-300' },
  ngo_route: { label: 'NGO Route', classes: 'bg-emerald-50 text-forest border-emerald-200' },
  community_route: {
    label: 'Community Route',
    classes: 'bg-harvest/20 text-[#6D4405] border-harvest/50',
  },
};

export function StatusBadge({ status, className = '' }) {
  const cfg = STATUS_MAP[status] || {
    label: (status || 'unknown').replace(/_/g, ' '),
    classes: 'bg-stone-100 text-stone-700 border-stone-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide capitalize ${cfg.classes} ${className}`}
    >
      {cfg.label}
    </span>
  );
}
