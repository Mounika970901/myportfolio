import { getInitials } from './formatters.js';

/**
 * Generates a high-resolution data URL for the back face of the 3D Lanyard ID card
 * using only real portfolio settings and the active theme palette.
 */
export function buildLanyardBackImage({
  fullName = 'Peethani Mounika',
  roleLabel = 'Software Development',
  location = 'Hyderabad, Telangana, India',
  availability = 'Open to Software Roles',
  editionLabel = 'PORTFOLIO / EDITION 2026',
  email = '',
  palette = {},
}) {
  if (typeof document === 'undefined') return undefined;

  const W = 1024;
  const H = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;

  const bg = palette.surface || '#202520';
  const paper = palette.bg || '#171A18';
  const fg = palette.textPrimary || '#F1F2EB';
  const muted = palette.textSecondary || '#92998E';
  const accent = palette.accent || '#D7FF64';
  const border = palette.border || '#343B34';

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.38;
  for (let x = 0; x <= W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Inner frame
  const pad = 64;
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, 170, W - pad * 2, H - 234);

  // Top accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(pad, 170, W - pad * 2, 10);

  // Edition label
  ctx.fillStyle = accent;
  ctx.font = '600 22px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(editionLabel.toUpperCase().slice(0, 32), pad + 36, 240);

  ctx.fillStyle = muted;
  ctx.font = '500 20px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText('IDENTITY.SYS', W - pad - 36, 240);
  ctx.textAlign = 'left';

  // Divider
  ctx.fillStyle = border;
  ctx.fillRect(pad + 36, 272, W - (pad + 36) * 2, 2);

  // Monogram badge
  const initials = getInitials(fullName) || 'PM';
  ctx.fillStyle = fg;
  ctx.font = '700 180px "Space Grotesk", "Playfair Display", sans-serif';
  ctx.fillText(initials, pad + 34, 490);
  const wInit = ctx.measureText(initials).width;
  ctx.fillStyle = accent;
  ctx.fillText('.', pad + 34 + wInit - 6, 490);

  // Name & Role
  ctx.fillStyle = fg;
  ctx.font = '700 54px "Space Grotesk", "Playfair Display", sans-serif';
  ctx.fillText(fullName.toUpperCase(), pad + 36, 610, W - (pad + 36) * 2);

  ctx.fillStyle = accent;
  ctx.fillRect(pad + 36, 646, 120, 6);

  ctx.fillStyle = muted;
  ctx.font = '500 26px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(roleLabel.toUpperCase().slice(0, 32), pad + 36, 704);

  // Metadata rows
  const rows = [
    ['EDUCATION', 'B.Tech IT · MRITS · JNTUH'],
    ['CLASS / CGPA', '2026 · CGPA 8.3'],
    ['LOCATION', location.split(',').slice(0, 2).join(', ')],
    ['STATUS', availability],
    ...(email ? [['EMAIL', email]] : []),
  ];

  let ry = 810;
  for (const [label, value] of rows) {
    ctx.fillStyle = border;
    ctx.fillRect(pad + 36, ry - 44, W - (pad + 36) * 2, 1.5);

    ctx.fillStyle = muted;
    ctx.font = '500 20px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(label, pad + 36, ry);

    ctx.fillStyle = fg;
    ctx.font = '500 28px "Manrope", "Inter", sans-serif';
    ctx.fillText(String(value).slice(0, 38), pad + 36, ry + 42);
    ry += 108;
  }

  // Geometric barcode footer (decorative vector bars)
  const barY = H - 186;
  const barX0 = pad + 36;
  const barMaxW = W - (pad + 36) * 2;
  ctx.fillStyle = paper;
  ctx.fillRect(barX0, barY, barMaxW, 84);
  ctx.fillStyle = fg;
  let bx = barX0 + 24;
  const pattern = [4, 2, 8, 3, 2, 6, 3, 4, 2, 2, 7, 3, 5, 2, 3, 6, 2, 4, 8, 2, 3, 2, 6, 3, 4, 2, 5, 3, 2, 7, 4, 2, 3, 5, 2, 4, 6, 2, 3, 8, 2, 4, 3, 2, 6, 2, 5];
  let idx = 0;
  while (bx < barX0 + barMaxW - 36) {
    const w = pattern[idx % pattern.length] * 2.2;
    if (idx % 2 === 0) {
      ctx.fillRect(bx, barY + 18, w, 48);
    }
    bx += w + 4;
    idx += 1;
  }

  // Subtle corner dot
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(W - pad - 54, H - 144, 8, 0, Math.PI * 2);
  ctx.fill();

  return canvas.toDataURL('image/png');
}

/**
 * Generates a fallback front-face ID card if no profile photo has been uploaded yet.
 */
export function buildLanyardFrontFallback(props) {
  return buildLanyardBackImage(props);
}

/**
 * Generates a wide repeating woven strap ribbon texture data URL matching the active theme.
 */
export function buildLanyardStrapImage({ fullName = 'Peethani Mounika', palette = {} }) {
  if (typeof document === 'undefined') return undefined;

  const W = 768;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;

  const bg = palette.bg === '#F5F6F0' || palette.surface === '#FFFFFF' ? '#1E201D' : '#121412';
  const accent = palette.accent || '#D7FF64';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Edge stitch lines
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(0, 10, W, 3);
  ctx.fillRect(0, H - 13, W, 3);
  ctx.globalAlpha = 1;

  // Repeating wordmark
  ctx.fillStyle = '#F1F2EB';
  ctx.font = '600 38px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  const label = `${fullName.toUpperCase()}`;
  ctx.fillText(label, 36, H / 2 + 2);

  // Accent dot
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(36 + tw + 46, H / 2, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#92998E';
  ctx.font = '500 30px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText("IT'26", 36 + tw + 88, H / 2 + 2);

  return canvas.toDataURL('image/png');
}

