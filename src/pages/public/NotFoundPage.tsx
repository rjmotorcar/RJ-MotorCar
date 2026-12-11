import { Link } from 'react-router-dom';
import { ArrowLeft, Car, Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-5">
      <p className="text-xs font-bold uppercase tracking-widest text-secondary">404</p>
      <h1 className="font-display text-3xl font-semibold text-primary">Page not found</h1>
      <p className="text-sm text-muted">
        The route you opened does not exist or may have moved.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link
          to="/"
          className="floating-control inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white"
        >
          <ArrowLeft size={16} /> Back Home
        </Link>
        <Link
          to="/vehicles"
          className="inline-flex h-11 items-center gap-2 rounded-full border border-outline-variant bg-surface-low px-5 text-sm font-semibold text-primary hover:bg-surface-high"
        >
          <Car size={16} /> Vehicles
        </Link>
        <Link
          to="/tours"
          className="inline-flex h-11 items-center gap-2 rounded-full border border-outline-variant bg-surface-low px-5 text-sm font-semibold text-primary hover:bg-surface-high"
        >
          <Compass size={16} /> Tours
        </Link>
      </div>
    </div>
  );
}
