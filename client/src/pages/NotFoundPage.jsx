import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-forest/10 text-forest">
        <Compass className="h-8 w-8" />
      </span>
      <p className="mt-4 text-xs font-bold uppercase tracking-widest text-harvest-dark">404</p>
      <h1 className="mt-1 font-display text-3xl font-bold text-forest">Page Not Found</h1>
      <p className="mt-2 text-sm text-stone-600">
        The route you visited does not exist. Return to AnnSetu to continue rescuing surplus food.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-xl bg-forest px-5 py-2.5 text-sm font-bold text-white hover:bg-forest-light"
      >
        Back to Home
      </Link>
    </div>
  );
}
