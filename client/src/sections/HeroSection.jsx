import { useMemo, useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { ArrowDownRight, Download, Github, Linkedin, MapPin, Mail, Terminal } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getInitials, safeExternalUrl } from '../utils/formatters.js';
import {
  buildLanyardBackImage,
  buildLanyardFrontFallback,
  buildLanyardStrapImage,
} from '../utils/badgeCanvas.js';
import Lanyard from '../components/Lanyard.jsx';
import { EDITORIAL_EASE } from '../components/MotionPrimitives.jsx';

/**
 * Interactive cursor-responsive Digital Identity Plate (desktop only; static under reduced-motion).
 */
function DigitalIdentityPlate({ fullName, location, profileUrl, profileAlt, roleLabel, availability }) {
  const plateRef = useRef(null);
  const reduceMotion = useReducedMotion() ?? false;
  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  const smoothX = useSpring(mx, { stiffness: 180, damping: 22 });
  const smoothY = useSpring(my, { stiffness: 180, damping: 22 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-6, 6]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [6, -6]);
  const shiftX = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const shiftY = useTransform(smoothY, [-0.5, 0.5], [-8, 8]);

  const handleMove = (e) => {
    if (reduceMotion || e.pointerType === 'touch') return;
    const rect = plateRef.current?.getBoundingClientRect();
    if (!rect) return;
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const initials = getInitials(fullName) || 'PM';

  return (
    <div
      ref={plateRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className="relative mx-auto max-w-sm [perspective:1200px] lg:ml-auto lg:mr-0"
    >
      <motion.div
        style={reduceMotion ? undefined : { rotateX, rotateY }}
        className="relative aspect-[4/5] w-full overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)]"
      >
        {profileUrl ? (
          <>
            <img
              src={profileUrl}
              alt={profileAlt || fullName}
              className="h-full w-full object-cover object-top"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--bg-paper)]/90 px-4 py-3 font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-primary)] backdrop-blur-sm">
              <span>{fullName}</span>
              <span className="inline-flex items-center gap-1.5 text-[var(--accent)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                ID · IT&apos;26
              </span>
            </div>
          </>
        ) : (
          <div className="relative flex h-full flex-col justify-between p-6 sm:p-7">
            {/* Moving technical grid background */}
            <div className="identity-grid-drift pointer-events-none absolute inset-0 opacity-80" aria-hidden="true" />
            {/* Subtle horizontal scanline */}
            <div
              aria-hidden="true"
              className="identity-scan pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-[var(--accent-soft)] to-transparent"
            />

            {/* Corner registration marks */}
            <span className="absolute left-0 top-0 h-3 w-3 border-l-2 border-t-2 border-[var(--accent)]" aria-hidden="true" />
            <span className="absolute right-0 top-0 h-3 w-3 border-r-2 border-t-2 border-[var(--accent)]" aria-hidden="true" />
            <span className="absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-[var(--accent)]" aria-hidden="true" />
            <span className="absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2 border-[var(--accent)]" aria-hidden="true" />

            {/* Top telemetry bar */}
            <div className="relative z-10 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3.5 font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="h-3 w-3 text-[var(--accent)]" />
                Identity.sys
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
                </span>
                Active
              </span>
            </div>

            {/* Center interactive monogram */}
            <motion.div
              style={reduceMotion ? undefined : { x: shiftX, y: shiftY }}
              className="relative z-10 my-auto text-center"
            >
              <div className="mx-auto mb-4 inline-flex items-center gap-2 border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-3 py-1 font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[var(--text-secondary)]">
                <span>B.Tech IT</span>
                <span className="text-[var(--accent)]">/</span>
                <span>2026</span>
              </div>

              <span className="block select-none font-heading text-[clamp(4.8rem,9vw,6.4rem)] font-bold leading-none tracking-[-0.06em] text-[var(--text-primary)]">
                {initials}
                <span className="text-[var(--accent)]">.</span>
              </span>

              <div className="mx-auto mt-5 h-px w-16 bg-[var(--accent)]" />
              <p className="mt-4 font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--text-primary)]">
                {roleLabel}
              </p>
              <p className="mt-1 font-mono-meta text-[10px] text-[var(--text-secondary)]">
                MRITS · JNTUH · CGPA 8.3
              </p>
            </motion.div>

            {/* Bottom status metadata */}
            <div className="relative z-10 space-y-2 border-t border-[var(--border-hairline)] pt-3.5 font-mono-meta text-[10px] uppercase tracking-[0.16em] text-[var(--text-secondary)]">
              <div className="flex items-center justify-between">
                <span>Status</span>
                <span className="max-w-[170px] truncate text-[var(--text-primary)]">{availability}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Base</span>
                <span className="max-w-[170px] truncate">{location.split(',')[0]}</span>
              </div>
            </div>
          </div>
        )}
      </motion.div>

      <div className="mt-3 flex items-center justify-between font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
        <span>{fullName}</span>
        <span>17.3850° N · 78.4867° E</span>
      </div>
    </div>
  );
}

export function HeroSection() {
  const { settings } = usePortfolio();
  const { activePalette, isDark } = useTheme();
  const toast = useToast();

  const copy = settings?.copy || {};
  const fullName = settings?.fullName || 'Peethani Mounika';
  const nameParts = fullName.trim().split(/\s+/);
  const firstName = nameParts.slice(0, -1).join(' ') || fullName;
  const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';

  const headline =
    settings?.headline ||
    'Building thoughtful software with curiosity, creativity, and clarity.';
  const subheadline =
    settings?.subheadline ||
    'B.Tech Information Technology graduate interested in software development, web technologies, and continuous learning.';
  const location = settings?.location || 'Hyderabad, Telangana, India';
  const availability = settings?.availabilityLabel || 'Open to Software Roles';
  const editionLabel = copy.editionLabel || `PORTFOLIO / EDITION ${new Date().getFullYear()}`;
  const plateRoleLabel = copy.plateRoleLabel || 'Software Development';
  const ctaWork = copy.ctaWork || 'Explore My Work';
  const ctaResume = copy.ctaResume || 'Download Resume';
  const ctaContact = copy.ctaContact || 'Contact Me';

  const githubUrl = safeExternalUrl(settings?.githubUrl);
  const linkedinUrl = safeExternalUrl(settings?.linkedinUrl);
  const resumeUrl = safeExternalUrl(settings?.resumeFile?.url);
  const profileUrl = safeExternalUrl(settings?.profileImage?.url);

  const badgeMeta = useMemo(
    () => ({
      fullName,
      roleLabel: plateRoleLabel,
      location,
      availability,
      editionLabel,
      email: settings?.email || '',
      palette: activePalette,
    }),
    [fullName, plateRoleLabel, location, availability, editionLabel, settings?.email, activePalette]
  );

  const backBadgeUrl = useMemo(() => buildLanyardBackImage(badgeMeta), [badgeMeta]);
  const fallbackFrontUrl = useMemo(
    () => (profileUrl ? undefined : buildLanyardFrontFallback(badgeMeta)),
    [profileUrl, badgeMeta]
  );
  const strapImageUrl = useMemo(
    () => buildLanyardStrapImage({ fullName, palette: activePalette }),
    [fullName, activePalette]
  );

  const handleResumeClick = () => {
    if (!resumeUrl) {
      toast.info('Resume PDF has not been uploaded yet. Please check back soon or contact directly.');
    }
  };

  return (
    <section
      aria-label="Introduction"
      className="swiss-grid-bg relative border-b border-[var(--border-hairline)]"
    >
      <div className="mx-auto max-w-[1380px] px-5 pb-20 pt-10 sm:px-8 sm:pt-14 lg:px-12 lg:pb-28 lg:pt-16">
        {/* Top annotation rail */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
          className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-5 font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[var(--text-secondary)]"
        >
          <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
            <span className="h-1.5 w-1.5 bg-[var(--accent)]" aria-hidden="true" />
            {editionLabel}
          </span>
          <span className="inline-flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
            {location}
          </span>
        </motion.div>

        {/* Asymmetrical two-column hero */}
        <div className="mt-12 grid items-center gap-12 lg:mt-16 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7 xl:col-span-8">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.08, ease: EDITORIAL_EASE }}
              className="font-heading text-[clamp(3.1rem,8.4vw,6.9rem)] font-bold uppercase leading-[0.92] tracking-[-0.045em] text-[var(--text-primary)]"
            >
              {firstName}
              {lastName && (
                <>
                  <br />
                  <span className="italic font-medium text-[var(--accent)]">{lastName}</span>
                </>
              )}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.22, ease: EDITORIAL_EASE }}
              className="mt-8 max-w-2xl font-heading text-xl font-medium leading-snug tracking-[-0.015em] text-[var(--text-primary)] sm:text-2xl lg:text-[26px]"
            >
              {headline}
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.3, ease: EDITORIAL_EASE }}
              className="mt-4 max-w-xl text-sm leading-[1.8] text-[var(--text-secondary)] sm:text-[15px]"
            >
              {subheadline}
            </motion.p>

            {/* Primary CTA group */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.38, ease: EDITORIAL_EASE }}
              className="mt-9 flex flex-wrap items-center gap-3"
            >
              <a
                href="#projects"
                className="group inline-flex items-center gap-2.5 bg-[var(--accent)] px-6 py-3.5 font-mono-meta text-xs font-medium uppercase tracking-[0.16em] text-[var(--accent-ink)] transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0"
              >
                <span>{ctaWork}</span>
                <ArrowDownRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </a>

              {resumeUrl ? (
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="inline-flex items-center gap-2.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-3.5 font-mono-meta text-xs font-medium uppercase tracking-[0.16em] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{ctaResume}</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleResumeClick}
                  className="inline-flex items-center gap-2.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-3.5 font-mono-meta text-xs font-medium uppercase tracking-[0.16em] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{ctaResume}</span>
                </button>
              )}

              <a
                href="#contact"
                className="editorial-link ml-1 inline-flex items-center gap-2 py-2 font-mono-meta text-xs font-medium uppercase tracking-[0.16em] text-[var(--text-primary)]"
              >
                <Mail className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>{ctaContact}</span>
              </a>
            </motion.div>

            {(githubUrl || linkedinUrl) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.65, delay: 0.5 }}
                className="mt-8 flex items-center gap-6 border-t border-[var(--border-hairline)] pt-5"
              >
                {githubUrl && (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="editorial-link font-mono-meta text-xs uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--accent)]"
                  >
                    <Github className="h-4 w-4" /> GitHub
                  </a>
                )}
                {linkedinUrl && (
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="editorial-link font-mono-meta text-xs uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--accent)]"
                  >
                    <Linkedin className="h-4 w-4" /> LinkedIn
                  </a>
                )}
              </motion.div>
            )}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.16, ease: EDITORIAL_EASE }}
            className="relative lg:col-span-5 lg:-mt-16 xl:col-span-4"
          >
            <div className="relative h-[500px] w-full sm:h-[560px] lg:h-[620px]">
              <Lanyard
                frontImage={profileUrl || fallbackFrontUrl}
                backImage={backBadgeUrl}
                strapImage={strapImageUrl}
                imageFit="cover"
                cardColor={activePalette?.surface || '#202520'}
                strapColor={isDark ? '#121412' : '#1E201D'}
                strapWidth={0.72}
                strapLength={0.42}
                size={0.58}
                cornerRadius={0.28}
                orientation="portrait"
                finish="glossy"
                metal={isDark ? 'graphite' : 'silver'}
                anchor="center"
                gravity={1}
                damping={0.48}
                elasticity={0.55}
                breeze={0.45}
                interactive
                intro
                fallback={
                  <div className="pt-12">
                    <DigitalIdentityPlate
                      fullName={fullName}
                      location={location}
                      profileUrl={profileUrl}
                      profileAlt={settings?.profileImage?.alt}
                      roleLabel={plateRoleLabel}
                      availability={availability}
                    />
                  </div>
                }
              />
            </div>

            <div className="mt-1 flex items-center justify-between border-t border-[var(--border-hairline)] pt-2.5 font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
              <span>{fullName}</span>
              <span className="inline-flex items-center gap-1.5 text-[var(--accent)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                Drag · Click to flip
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
