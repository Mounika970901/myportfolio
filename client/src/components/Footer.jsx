import { ArrowUpRight } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { safeExternalUrl } from '../utils/formatters.js';

export function Footer() {
  const { settings } = usePortfolio();
  const fullName = settings?.fullName || 'Peethani Mounika';
  const email = settings?.email || 'mounika120613@gmail.com';
  const location = settings?.location || 'Hyderabad, Telangana, India';
  const github = safeExternalUrl(settings?.githubUrl);
  const linkedin = safeExternalUrl(settings?.linkedinUrl);
  const tagline = settings?.copy?.footerTagline || 'Crafted dynamically with Graphite & Electric Lime.';
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-primary)]">
      <div className="mx-auto max-w-[1380px] px-5 py-14 sm:px-8 lg:px-12 lg:py-16">
        <div className="grid gap-10 border-b border-[var(--border-hairline)] pb-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="font-mono-meta text-[10px] uppercase tracking-[0.24em] text-[var(--accent)]">
              Direct Inquiry
            </p>
            <a
              href={`mailto:${email}`}
              className="mt-3 inline-flex items-center gap-3 font-heading text-2xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent)] sm:text-4xl"
            >
              <span>{email}</span>
              <ArrowUpRight className="h-6 w-6 shrink-0" />
            </a>
            <p className="mt-3 text-xs text-[var(--text-secondary)]">{tagline}</p>
          </div>

          <div className="grid grid-cols-2 gap-8 lg:col-span-5 lg:justify-self-end">
            <div>
              <p className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--text-secondary)]">
                Index
              </p>
              <ul className="mt-4 space-y-2 font-mono-meta text-xs text-[var(--text-secondary)]">
                <li><a href="/#about" className="hover:text-[var(--accent)] transition-colors">01 / About</a></li>
                <li><a href="/#skills" className="hover:text-[var(--accent)] transition-colors">02 / Skills</a></li>
                <li><a href="/#projects" className="hover:text-[var(--accent)] transition-colors">03 / Work</a></li>
                <li><a href="/#education" className="hover:text-[var(--accent)] transition-colors">05 / Education</a></li>
                <li><a href="/#contact" className="hover:text-[var(--accent)] transition-colors">08 / Contact</a></li>
              </ul>
            </div>
            {(github || linkedin) && (
              <div>
                <p className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--text-secondary)]">
                  Social
                </p>
                <ul className="mt-4 space-y-2 font-mono-meta text-xs text-[var(--text-secondary)]">
                  {github && (
                    <li>
                      <a href={github} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--accent)] transition-colors">
                        GitHub
                      </a>
                    </li>
                  )}
                  {linkedin && (
                    <li>
                      <a href={linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--accent)] transition-colors">
                        LinkedIn
                      </a>
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 pt-7 font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)] sm:flex-row sm:items-center">
          <p>© {year} {fullName}</p>
          <p>{location}</p>
        </div>
      </div>
    </footer>
  );
}
