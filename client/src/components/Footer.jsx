import { Link } from 'react-router-dom';
import { HandHeart } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-forest/10 bg-forest-dark text-cream">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-harvest text-forest">
            <HandHeart className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-bold text-white">AnnSetu</p>
            <p className="text-xs text-cream/75">
              No Food Wasted. No One Forgotten. Independent community surplus redistribution platform.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-cream/80">
          <Link to="/" className="hover:text-harvest">
            Home
          </Link>
          <Link to="/community" className="hover:text-harvest">
            Community Distribution
          </Link>
          <Link to="/about" className="hover:text-harvest">
            About & Food Safety
          </Link>
          <Link to="/login" className="hover:text-harvest">
            Sign In
          </Link>
          <Link to="/register" className="hover:text-harvest">
            Register
          </Link>
        </div>
      </div>
    </footer>
  );
}
