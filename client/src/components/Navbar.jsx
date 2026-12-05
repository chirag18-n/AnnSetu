import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Compass, HandHeart, Info, LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from './StatusBadge';

export function getDashboardPath(role) {
  switch (role) {
    case 'donor':
      return '/donor';
    case 'ngo':
      return '/ngo';
    case 'volunteer':
      return '/volunteer';
    case 'coordinator':
      return '/community';
    default:
      return '/login';
  }
}

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-semibold transition-colors ${
      isActive ? 'text-harvest' : 'text-white/90 hover:text-harvest-light'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-forest-dark/40 bg-forest text-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-harvest text-forest shadow-sm">
            <HandHeart className="h-5 w-5" />
          </span>
          <div>
            <span className="font-display text-xl font-bold tracking-tight text-white">
              AnnSetu
            </span>
            <p className="hidden text-[11px] font-medium tracking-wide text-cream/80 sm:block">
              No Food Wasted. No One Forgotten.
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/community" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <Compass className="h-4 w-4" />
              Community Distribution
            </span>
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <Info className="h-4 w-4" />
              About AnnSetu
            </span>
          </NavLink>
          {user && (
            <NavLink to={getDashboardPath(user.role)} className={navLinkClass}>
              My Dashboard
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-forest-dark/70 px-3 py-1.5">
                <div className="text-right">
                  <p className="text-xs font-semibold leading-tight text-white">
                    {user.organizationName || user.name}
                  </p>
                  <p className="text-[11px] uppercase tracking-wider text-harvest-light">
                    {user.role}
                  </p>
                </div>
                <StatusBadge status={user.verificationStatus} />
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="rounded-xl border border-white/25 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-harvest px-4 py-2 text-sm font-bold text-forest shadow-sm transition hover:bg-harvest-light"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg p-2 text-white hover:bg-white/10 md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-forest-dark px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
              Home
            </NavLink>
            <NavLink
              to="/community"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              Community Distribution
            </NavLink>
            <NavLink to="/about" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              About AnnSetu
            </NavLink>
            {user ? (
              <>
                <NavLink
                  to={getDashboardPath(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  My Dashboard ({user.role})
                </NavLink>
                <div className="flex items-center justify-between rounded-xl bg-forest/70 p-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-harvest" />
                    <span className="text-xs font-medium">{user.email}</span>
                  </div>
                  <StatusBadge status={user.verificationStatus} />
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl border border-white/20 px-4 py-2 text-left text-sm font-semibold text-white"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-xl border border-white/25 px-4 py-2 text-center text-sm font-semibold text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-xl bg-harvest px-4 py-2 text-center text-sm font-bold text-forest"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
