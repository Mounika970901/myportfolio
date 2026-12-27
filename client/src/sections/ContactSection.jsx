import { useState } from 'react';
import { ArrowUpRight, CheckCircle2, Github, Linkedin, Loader2, Mail, MapPin, Phone } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { api, getApiErrorMessage } from '../services/api.js';
import { Hairline, Reveal, SectionIndex } from '../components/MotionPrimitives.jsx';
import { safeExternalUrl } from '../utils/formatters.js';

export function ContactSection() {
  const { settings } = usePortfolio();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState(null);

  const copy = settings?.copy || {};
  const email = settings?.email || 'mounika120613@gmail.com';
  const phone = settings?.phone || '9100999616';
  const location = settings?.location || 'Hyderabad, Telangana, India';
  const githubUrl = safeExternalUrl(settings?.githubUrl);
  const linkedinUrl = safeExternalUrl(settings?.linkedinUrl);
  const headingLines = (copy.contactHeading || "LET'S BUILD\nSOMETHING\nMEANINGFUL.").split('\n');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await api.post('/contact', form);
      setStatus({
        type: 'success',
        message: res.data?.message || 'Thank you for reaching out. Your message has been saved.',
      });
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setStatus({
        type: 'error',
        message: getApiErrorMessage(err, 'Could not send message. Please check your entries and try again.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="swiss-grid-bg border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-20 lg:py-28"
      aria-label="Contact"
    >
      <div className="mx-auto max-w-[1380px] scroll-mt-20 px-5 sm:px-8 lg:px-12">
        <Hairline />
        <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Reveal>
              <SectionIndex number="08" label={copy.contactLabel || 'Contact'} />
              <h2 className="mt-5 font-heading text-[clamp(2.4rem,4.8vw,3.9rem)] font-bold uppercase leading-[0.98] tracking-[-0.035em] text-[var(--text-primary)]">
                {headingLines.map((line, idx) => (
                  <span key={idx} className={idx === headingLines.length - 1 ? 'block italic text-[var(--accent)]' : 'block'}>
                    {line}
                  </span>
                ))}
              </h2>
              <p className="mt-6 max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
                {copy.contactDescription ||
                  'Open to software development roles, internships, and collaborative projects. Messages are saved directly to my inbox.'}
              </p>

              <dl className="mt-10 space-y-5 border-t border-[var(--border-hairline)] pt-8 text-sm">
                <div className="flex items-start gap-3.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <div>
                    <dt className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
                      Email
                    </dt>
                    <dd className="mt-0.5">
                      <a href={`mailto:${email}`} className="text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors">
                        {email}
                      </a>
                    </dd>
                  </div>
                </div>

                {phone && (
                  <div className="flex items-start gap-3.5">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div>
                      <dt className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
                        Phone
                      </dt>
                      <dd className="mt-0.5">
                        <a href={`tel:${phone}`} className="text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors">
                          {phone}
                        </a>
                      </dd>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <div>
                    <dt className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
                      Location
                    </dt>
                    <dd className="mt-0.5 text-[var(--text-primary)]">{location}</dd>
                  </div>
                </div>
              </dl>

              {(githubUrl || linkedinUrl) && (
                <div className="mt-8 flex flex-wrap gap-6 border-t border-[var(--border-hairline)] pt-6">
                  {githubUrl && (
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="editorial-link font-mono-meta text-xs uppercase tracking-[0.16em] text-[var(--text-primary)] hover:text-[var(--accent)]"
                    >
                      <Github className="h-4 w-4" /> GitHub
                    </a>
                  )}
                  {linkedinUrl && (
                    <a
                      href={linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="editorial-link font-mono-meta text-xs uppercase tracking-[0.16em] text-[var(--text-primary)] hover:text-[var(--accent)]"
                    >
                      <Linkedin className="h-4 w-4" /> LinkedIn
                    </a>
                  )}
                </div>
              )}
            </Reveal>
          </div>

          <div className="lg:col-span-7 lg:pl-10">
            <Reveal delay={0.1}>
              <form
                onSubmit={handleSubmit}
                className="space-y-6 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-6 sm:p-9"
              >
                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]"
                    >
                      Name *
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Your full name"
                      className="mt-2 w-full border-b border-[var(--border-strong)] bg-transparent py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/50 focus:border-[var(--accent)] focus:outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]"
                    >
                      Email *
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      value={form.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                      className="mt-2 w-full border-b border-[var(--border-strong)] bg-transparent py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/50 focus:border-[var(--accent)] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]"
                  >
                    Subject *
                  </label>
                  <input
                    id="contact-subject"
                    name="subject"
                    type="text"
                    required
                    minLength={2}
                    maxLength={200}
                    value={form.subject}
                    onChange={handleChange}
                    placeholder="Role opportunity, collaboration, or inquiry"
                    className="mt-2 w-full border-b border-[var(--border-strong)] bg-transparent py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/50 focus:border-[var(--accent)] focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]"
                  >
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    required
                    minLength={10}
                    maxLength={5000}
                    rows={5}
                    value={form.message}
                    onChange={handleChange}
                    placeholder="Write your message here (at least 10 characters)…"
                    className="mt-2 w-full resize-y border-b border-[var(--border-strong)] bg-transparent py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/50 focus:border-[var(--accent)] focus:outline-none transition-colors"
                  />
                </div>

                {status && (
                  <div
                    role="status"
                    className={`flex items-start gap-2.5 border px-4 py-3 text-sm ${
                      status.type === 'success'
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-red-500/70 bg-red-500/10 text-red-400'
                    }`}
                  >
                    {status.type === 'success' && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    )}
                    <span>{status.message}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="group inline-flex items-center gap-2.5 bg-[var(--accent)] px-7 py-3.5 font-mono-meta text-xs font-medium uppercase tracking-[0.18em] text-[var(--accent-ink)] transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Sending...
                    </>
                  ) : (
                    <>
                      <span>{copy.contactSubmitLabel || 'Send Message'}</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </>
                  )}
                </button>
              </form>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
