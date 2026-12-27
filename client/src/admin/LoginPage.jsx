import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Lock, AlertTriangle, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { getApiErrorMessage } from '../services/api.js';
import { LoadingScreen } from '../components/LoadingScreen.jsx';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';

export function LoginPage() {
  const { login, isAuthenticated, checkingAuth } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [rateLimited, setRateLimited] = useState(false);

  useDocumentMeta({ title: 'Admin Sign In — Studio CMS' });

  if (checkingAuth) {
    return <LoadingScreen label="Checking Session" />;
  }

  if (isAuthenticated) {
    const dest = location.state?.from?.pathname || '/admin/dashboard';
    return <Navigate to={dest} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setRateLimited(false);
    try {
      await login(email.trim(), password);
      const dest = location.state?.from?.pathname || '/admin/dashboard';
      navigate(dest, { replace: true });
    } catch (err) {
      if (err?.response?.status === 429) setRateLimited(true);
      setError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="swiss-grid-bg flex min-h-screen flex-col justify-between bg-[var(--bg-paper)] px-5 py-10 text-[var(--text-primary)] sm:px-8">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link
          to="/"
          className="editorial-link inline-flex items-center gap-2 font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[var(--text-secondary)] hover:text-[var(--accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Portfolio
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="flex h-8 w-8 items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent)]"
        >
          {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>
      </div>

      <div className="mx-auto my-auto w-full max-w-md border border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 sm:p-10">
        <div className="flex items-center gap-2.5 text-[var(--accent)]">
          <Lock className="h-4 w-4" />
          <span className="font-mono-meta text-[10px] uppercase tracking-[0.24em]">
            Protected Studio CMS
          </span>
        </div>

        <h1 className="mt-4 font-heading text-3xl font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
          Admin Sign In
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Sign in to manage projects, themes, colors, copy, media, and messages.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div>
            <label
              htmlFor="admin-email"
              className="block font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]"
            >
              Email Address
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="mt-2 w-full border-b border-[var(--border-strong)] bg-transparent py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="mt-2 w-full border-b border-[var(--border-strong)] bg-transparent py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className={`flex items-start gap-2.5 border px-3.5 py-3 text-xs leading-relaxed ${
                rateLimited
                  ? 'border-amber-500/70 bg-amber-500/10 text-amber-400'
                  : 'border-red-500/70 bg-red-500/10 text-red-400'
              }`}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 bg-[var(--accent)] py-3.5 font-mono-meta text-xs font-medium uppercase tracking-[0.2em] text-[var(--accent-ink)] transition-transform hover:-translate-y-0.5 disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Authenticating...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <p className="mt-6 border-t border-[var(--border-hairline)] pt-4 font-mono-meta text-[10px] leading-relaxed text-[var(--text-secondary)]">
          Protected by HTTP-only session cookies, CSRF validation, and backend rate limiting (5 failed attempts / 15 min).
        </p>
      </div>

      <p className="mx-auto text-center font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
        Peethani Mounika · Studio Administration
      </p>
    </div>
  );
}
