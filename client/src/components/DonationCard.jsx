import { AlertTriangle, Clock, MapPin } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

export function DonationCard({ donation, actions }) {
  const isExpired =
    donation.expiryTime && new Date(donation.expiryTime).getTime() <= Date.now();

  return (
    <article className="overflow-hidden rounded-2xl border border-forest/15 bg-white shadow-card">
      <div className="flex flex-col sm:flex-row">
        {donation.foodImage?.url && (
          <img
            src={donation.foodImage.url}
            alt={donation.foodName}
            className="h-44 w-full object-cover sm:h-auto sm:w-44"
          />
        )}
        <div className="flex-1 p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-forest">{donation.foodName}</h3>
              <p className="text-xs font-semibold text-stone-500">
                {donation.mealPackets} meal packets • {donation.quantity} {donation.unit} •{' '}
                {(donation.category || '').replace(/_/g, ' ')}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <StatusBadge status={isExpired ? 'expired' : donation.status} />
              {donation.routeType && donation.routeType !== 'unassigned' && (
                <StatusBadge status={donation.routeType} />
              )}
            </div>
          </div>

          <p className="text-xs leading-relaxed text-stone-600">{donation.description}</p>

          <div className="flex flex-wrap gap-4 text-xs text-stone-600">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-forest" />
              {donation.pickupLocation?.address}, {donation.pickupCity}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-harvest-dark" />
              Expires: {new Date(donation.expiryTime).toLocaleString()}
            </span>
          </div>

          {donation.allergens?.length > 0 && (
            <p className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
              <AlertTriangle className="h-3.5 w-3.5 text-harvest-dark" />
              Allergens: {donation.allergens.join(', ')}
            </p>
          )}

          {donation.claimedByNgo && (
            <p className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-forest">
              Claimed by NGO: {donation.claimedByNgo.organizationName}
            </p>
          )}
          {donation.approvedCommunityArea && (
            <p className="rounded-lg bg-harvest/15 px-3 py-1.5 text-xs font-semibold text-[#7A4B06]">
              Approved Community Area: {donation.approvedCommunityArea.name}
            </p>
          )}

          {actions && <div className="pt-1">{actions}</div>}
        </div>
      </div>
    </article>
  );
}
