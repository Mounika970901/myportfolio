import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <p className="font-mono-meta text-xs uppercase tracking-[0.26em] text-[var(--accent)]">404</p>
      <h1 className="mt-4 font-serif-editorial text-5xl font-normal">Page not found</h1>
      <p className="mt-3 max-w-md text-sm text-[var(--text-secondary)]">
        The page you requested does not exist or may have been moved.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex items-center gap-2 bg-[var(--bg-ink)] px-6 py-3 text-xs uppercase tracking-[0.18em] text-white hover:bg-[var(--accent)] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Return Home
      </Link>
    </div>
  );
}

