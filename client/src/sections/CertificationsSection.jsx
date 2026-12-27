import { useMemo, useState } from 'react';
import { ExternalLink, Maximize2 } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { Hairline, Reveal, SectionIndex } from '../components/MotionPrimitives.jsx';
import { Lightbox } from '../components/Lightbox.jsx';
import FlexCarousel from '../components/FlexCarousel.jsx';
import { safeExternalUrl } from '../utils/formatters.js';

function buildCertificatePlateDataUrl(cert, palette) {
  const width = 960;
  const height = 680;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = palette.surface || '#202520';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = palette.border || '#343B34';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, width - 56, height - 56);
  ctx.strokeStyle = palette.accent || '#D7FF64';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, 48, 4);

  ctx.fillStyle = palette.accent || '#D7FF64';
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  const badge = cert.certificateFile?.resourceType === 'raw' ? 'PDF CERTIFICATE' : 'CREDENTIAL';
  ctx.fillText(badge, width / 2, 130);

  ctx.fillStyle = palette.accent || '#D7FF64';
  ctx.fillRect(width / 2 - 44, 152, 88, 2);

  ctx.fillStyle = palette.textPrimary || '#F1F2EB';
  ctx.font = '600 48px "Space Grotesk", sans-serif';
  const words = String(cert.title || 'Certification').split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > width - 170 && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  const startY = 270 - (Math.min(lines.length, 3) - 1) * 30;
  lines.slice(0, 3).forEach((l, i) => {
    ctx.fillText(l, width / 2, startY + i * 60);
  });

  ctx.fillStyle = palette.textSecondary || '#92998E';
  ctx.font = '500 24px "Manrope", sans-serif';
  ctx.fillText(String(cert.issuingOrganization || ''), width / 2, 440);

  const metaParts = [];
  if (cert.issueDate) metaParts.push(`Issued: ${cert.issueDate}`);
  if (cert.credentialId) metaParts.push(`ID: ${cert.credentialId}`);
  if (metaParts.length > 0) {
    ctx.fillStyle = palette.textSecondary || '#92998E';
    ctx.font = '400 18px "IBM Plex Mono", monospace';
    ctx.fillText(metaParts.join('  ·  '), width / 2, 560);
  }

  return canvas.toDataURL('image/png');
}

export function CertificationsSection() {
  const { certifications, settings } = usePortfolio();
  const { activePalette } = useTheme();
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const copy = settings?.copy || {};

  const carouselItems = useMemo(() => {
    if (!certifications || certifications.length === 0) return [];
    return certifications.map((cert) => {
      const fileUrl = safeExternalUrl(cert.certificateFile?.url);
      const isImage = fileUrl && cert.certificateFile?.resourceType !== 'raw';
      const src = isImage ? fileUrl : buildCertificatePlateDataUrl(cert, activePalette);
      const subtitleParts = [cert.issuingOrganization, cert.issueDate].filter(Boolean);
      return {
        src,
        alt: cert.certificateFile?.alt || `${cert.title} — ${cert.issuingOrganization}`,
        title: cert.title,
        subtitle: subtitleParts.join(' · '),
        cert,
      };
    });
  }, [certifications, activePalette]);

  if (!certifications || certifications.length === 0) return null;

  const activeCert = certifications[activeIndex] || certifications[0];
  const verifyUrl = safeExternalUrl(activeCert?.credentialUrl);
  const activeFileUrl = safeExternalUrl(activeCert?.certificateFile?.url);

  const lightboxItems = certifications
    .map((c, idx) => {
      const url = safeExternalUrl(c.certificateFile?.url);
      return url
        ? {
            url,
            title: `${c.title} — ${c.issuingOrganization}`,
            alt: c.certificateFile?.alt || c.title,
            resourceType: c.certificateFile?.resourceType || 'image',
            certIndex: idx,
          }
        : null;
    })
    .filter(Boolean);

  const openLightboxForIndex = (idx) => {
    const pos = lightboxItems.findIndex((item) => item.certIndex === idx);
    if (pos >= 0) setLightboxIndex(pos);
  };

  return (
    <section
      id="certifications"
      className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-20 lg:py-28"
      aria-label="Certifications"
    >
      <div className="mx-auto max-w-[1380px] scroll-mt-20 px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal>
            <SectionIndex number="06" label={copy.certificationsLabel || 'Credentials'} />
            <h2 className="mt-5 font-heading text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
              {copy.certificationsHeading || 'Certifications'}
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
              Drag, scroll, or click to inspect
            </p>
          </Reveal>
        </div>

        <Hairline className="mt-10" />
      </div>

      <div className="mt-8 w-full">
        <div className="relative h-[480px] w-full sm:h-[560px]">
          <FlexCarousel
            items={carouselItems}
            preset="liquid"
            intro="rise"
            cardHeight={0.5}
            gap={12}
            squeeze={0.2}
            focusOnClick
            captions
            onChange={(idx) => setActiveIndex(idx)}
            onSelect={(idx) => openLightboxForIndex(idx)}
          />
        </div>

        {activeCert && (activeFileUrl || verifyUrl || activeCert.credentialId) && (
          <div className="mx-auto mt-2 flex max-w-[1380px] flex-wrap items-center justify-center gap-6 px-5 text-xs">
            {activeCert.credentialId && (
              <span className="font-mono-meta text-[11px] text-[var(--text-secondary)]">
                Credential ID: {activeCert.credentialId}
              </span>
            )}
            {activeFileUrl && (
              <button
                type="button"
                onClick={() => openLightboxForIndex(activeIndex)}
                className="editorial-link inline-flex items-center gap-1.5 font-mono-meta uppercase tracking-[0.16em] text-[var(--text-primary)]"
              >
                <Maximize2 className="h-3.5 w-3.5 text-[var(--accent)]" /> Full Preview
              </button>
            )}
            {verifyUrl && (
              <a
                href={verifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="editorial-link inline-flex items-center gap-1.5 font-mono-meta uppercase tracking-[0.16em] text-[var(--accent)]"
              >
                Verify Credential <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}
      </div>

      <Lightbox
        isOpen={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        items={lightboxItems}
        activeIndex={lightboxIndex ?? 0}
        onChangeIndex={setLightboxIndex}
      />
    </section>
  );
}
