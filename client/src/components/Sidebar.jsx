import { NavLink } from 'react-router-dom';
import {
  Building2,
  ClipboardList,
  Compass,
  LayoutDashboard,
  PlusCircle,
  Truck,
  Utensils,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LINKS_BY_ROLE = {
  donor: [
    { to: '/donor', label: 'Donor Dashboard', icon: LayoutDashboard, end: true },
    { to: '/donor/create', label: 'Create Food Donation', icon: PlusCircle },
    { to: '/donor/donations', label: 'My Donations', icon: Utensils },
    { to: '/community', label: 'Community Zones', icon: Compass },
  ],
  ngo: [
    { to: '/ngo', label: 'NGO Dashboard', icon: LayoutDashboard, end: true },
    { to: '/ngo/available', label: 'Available Donations', icon: Utensils },
    { to: '/ngo/claims', label: 'NGO Claimed Donations', icon: Building2 },
    { to: '/community', label: 'Community Zones', icon: Compass },
  ],
  volunteer: [
    { to: '/volunteer', label: 'Volunteer Dashboard', icon: LayoutDashboard, end: true },
    { to: '/volunteer/available', label: 'Available Pickup Tasks', icon: Truck },
    { to: '/volunteer/tasks', label: 'My Pickup Tasks', icon: ClipboardList },
    { to: '/community', label: 'Community Zones', icon: Compass },
  ],
  coordinator: [
    { to: '/community', label: 'Community Distribution', icon: Compass, end: true },
    { to: '/donor/create', label: 'Create Food Donation', icon: PlusCircle },
    { to: '/ngo/available', label: 'Available Donations', icon: Utensils },
    { to: '/volunteer/available', label: 'Open Pickup Tasks', icon: Truck },
  ],
};

export function Sidebar() {
  const { user } = useAuth();
  if (!user) return null;

  const links = LINKS_BY_ROLE[user.role] || [];

  return (
    <aside className="w-full shrink-0 lg:w-64">
      <div className="rounded-2xl border border-forest/15 bg-white p-3 shadow-card">
        <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-stone-400">
          {user.role} workspace
        </p>
        <nav className="flex flex-row gap-1.5 overflow-x-auto lg:flex-col">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                    isActive
                      ? 'bg-forest text-white shadow-sm'
                      : 'text-forest/80 hover:bg-cream hover:text-forest'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
