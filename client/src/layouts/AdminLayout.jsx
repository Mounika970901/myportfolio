import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  GraduationCap,
  Award,
  Briefcase,
  Image as ImageIcon,
  Mail,
  Settings,
  Link2,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const ADMIN_LINKS = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/projects', label: 'Projects', icon: FolderKanban },
  { to: '/admin/experience', label: 'Experience', icon: Briefcase },
  { to: '/admin/education', label: 'Education', icon: GraduationCap },
  { to: '/admin/certifications', label: 'Certifications', icon: Award },
  { to: '/admin/media', label: 'Media Library', icon: ImageIcon },
  { to: '/admin/messages', label: 'Messages', icon: Mail },
  { to: '/admin/settings?tab=social', label: 'Social Links', icon: Link2 },
  { to: '/admin/settings', label: 'Theme & Settings', icon: Settings },
];

export function AdminLayout() {
  const { admin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isLinkActive = (to) => {
    const params = new URLSearchParams(location.search);
    const activeTab = params.get('tab');
    if (to === '/admin/settings?tab=social') {
      return location.pathname === '/admin/settings' && activeTab === 'social';
    }
    if (to === '/admin/settings') {
      return location.pathname === '/admin/settings' && activeTab !== 'social';
    }
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out safely.');
    navigate('/admin/login', { replace: true });
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]">
      <div>
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center bg-[var(--accent)] font-heading text-xs font-bold text-[var(--accent-ink)]">
              PM
            </span>
            <div>
              <p className="font-heading text-sm font-semibold tracking-wide">Studio CMS</p>
              <p className="font-mono-meta text-[9px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
                Control Panel
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-4 flex flex-col gap-0.5 px-3" aria-label="Admin navigation">
          {ADMIN_LINKS.map(({ to, label, icon: Icon }) => {
            const isActive = isLinkActive(to);
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 border-l-2 px-3 py-2.5 text-sm transition-colors ${
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-paper)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[var(--border-hairline)] p-4">
        <div className="mb-3 flex items-center justify-between px-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-[var(--text-primary)]">{admin?.name || 'Admin'}</p>
            <p className="truncate font-mono-meta text-[10px] text-[var(--text-secondary)]">{admin?.email}</p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
        <div className="flex flex-col gap-1.5">
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-3 py-2 font-mono-meta text-[10px] uppercase tracking-[0.16em] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <span>View Live Site</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 font-mono-meta text-[10px] uppercase tracking-[0.16em] text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-paper)] text-[var(--text-primary)]">
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {navContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0">{navContent}</div>
          <div className="flex-1 bg-black/60" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-paper)] px-5 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="flex h-9 w-9 items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="font-heading text-sm font-semibold">Studio CMS</span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        <main className="swiss-grid-bg flex-1 p-5 sm:p-8 lg:p-10">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
