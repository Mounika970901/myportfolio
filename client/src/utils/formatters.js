export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getInitials(name = '') {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || '')
    .join('');
}

export function padIndex(idx) {
  return String(idx + 1).padStart(2, '0');
}

export function safeExternalUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  // Allow internal MongoDB GridFS media paths (/api/media/:id)
  if (/^\/api\/media\/[0-9a-fA-F]{24}$/.test(trimmed)) {
    const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
    return `${apiBase}${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

/**
 * Converts leftover LaTeX math and markdown rules/tags into clean readable text.
 */
export function humanizeDisplayText(input) {
  if (!input || typeof input !== 'string') return '';
  const convertExpr = (expr) =>
    expr
      .replace(/\\(?:text|mathrm|mathbf|textbf|textit|mathit|operatorname|emph)\{([^}]*)\}/g, '$1')
      .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1 / $2)')
      .replace(/\\(?:quad|qquad)/g, ' ')
      .replace(/\\times/g, '×')
      .replace(/\\div/g, '÷')
      .replace(/\\(?:rightarrow|to)/g, '→')
      .replace(/\\%/g, '%')
      .replace(/\\([,;:\s])/g, ' ')
      .replace(/\\\\/g, ' ')
      .replace(/\\([a-zA-Z]+)/g, '')
      .replace(/[{}]/g, '')
      .replace(/([^\s,])\s+([,.;:!?])/g, '$1$2')
      .replace(/\s{2,}/g, ' ')
      .trim();

  return input
    .replace(/^\s*(?:[-*_]\s*){3,}\s*$/gm, '')
    .replace(/\s+(?:---|\*\*\*|___)\s*$/g, '')
    .replace(/<kbd[^>]*>([^<]+)<\/kbd>/gi, '$1')
    .replace(/\$\$([\s\S]*?)\$\$/g, (_m, inner) => convertExpr(inner))
    .replace(/\$([^\n$]{1,200})\$/g, (full, inner) => {
      if (/[\\^_{}]|times|frac|text|mathbf/.test(inner) || /^[0-9]+\\?%$/.test(inner.trim())) {
        return convertExpr(inner);
      }
      return full;
    })
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function getShortSummary(project, maxLen = 220) {
  const source = humanizeDisplayText(project?.summary || project?.description || '');
  const flat = source.replace(/\s+/g, ' ').trim();
  if (!flat) return '';
  if (flat.length <= maxLen) return flat;
  const sentences = flat.match(/[^.!?]+[.!?]+(?:\s|$)/g) || [flat];
  let out = '';
  for (const s of sentences) {
    const next = (out + s).trim();
    if (next.length <= maxLen) out = next + ' ';
    else if (!out) {
      out = s.slice(0, maxLen - 1).replace(/\s+\S*$/, '').trim() + '…';
      break;
    } else break;
  }
  return out.trim();
}

/**
 * Splits "Label: description" feature strings into structured { label, detail } parts.
 */
export function splitFeatureLabel(feature) {
  const clean = humanizeDisplayText(feature || '');
  const colonIdx = clean.indexOf(':');
  if (colonIdx > 1 && colonIdx <= 42) {
    const label = clean.slice(0, colonIdx).trim();
    const detail = clean.slice(colonIdx + 1).trim();
    if (detail) return { label, detail };
    return { label, detail: '' };
  }
  return { label: '', detail: clean };
}

export const MEDIA_CATEGORY_LABELS = {
  project_thumbnail: 'Project Thumbnails',
  project_screenshot: 'Project Screenshots',
  education: 'Education Images',
  institution_logo: 'Institution Logos',
  certification: 'Certifications',
  profile: 'Profile Images',
  resume: 'Resume PDFs',
  other: 'Other Media',
};

