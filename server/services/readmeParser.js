import { ALLOWED_GITHUB_IMAGE_HOSTS } from './ssrfGuard.js';

const HEADING_MAP = [
  { key: 'overview', patterns: [/^overview$/, /^about$/, /^introduction$/, /^summary$/, /^project overview$/, /^description$/] },
  { key: 'problemStatement', patterns: [/^problem( statement)?$/, /^motivation$/, /^background$/, /^challenge$/] },
  { key: 'objectives', patterns: [/^objectives?$/, /^goals?$/] },
  { key: 'features', patterns: [/^features?$/, /^key features?$/, /^highlights?$/, /^capabilities$/] },
  { key: 'technologies', patterns: [/^tech(nolog(y|ies))?( stack)?$/, /^built with$/, /^stack$/, /^tools?( & technologies)?$/] },
  { key: 'dependencies', patterns: [/^dependencies$/, /^requirements?$/, /^prerequisites?$/] },
  { key: 'installation', patterns: [/^install(ation)?$/, /^setup$/, /^getting started$/, /^quick start$/] },
  { key: 'usage', patterns: [/^usage$/, /^how to use$/, /^running/, /^examples?$/] },
  { key: 'architecture', patterns: [/^architecture$/, /^system design$/, /^workflow$/, /^how it works$/] },
];

function normalizeHeading(text) {
  return String(text || '')
    .replace(/[`*_#\[\]]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '')
    .replace(/[^\w\s&]/g, '')
    .trim()
    .toLowerCase();
}

function classifyHeading(heading) {
  const norm = normalizeHeading(heading);
  for (const entry of HEADING_MAP) {
    if (entry.patterns.some((re) => re.test(norm))) {
      return entry.key;
    }
  }
  return null;
}

/**
 * Converts inline or display LaTeX math (e.g. $$\mathbf{A},\ \mathbf{S}$$, $0\%$)
 * into clean, readable plain text so raw backslashes never leak into portfolio copy.
 */
export function humanizeLatex(input) {
  if (!input || typeof input !== 'string') return '';

  const convertExpr = (expr) =>
    expr
      .replace(/\\(?:text|mathrm|mathbf|textbf|textit|mathit|operatorname|emph|mathsf|mathtt)\{([^}]*)\}/g, '$1')
      .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1 / $2)')
      .replace(/\\(?:quad|qquad)/g, ' ')
      .replace(/\\times/g, '×')
      .replace(/\\div/g, '÷')
      .replace(/\\(?:rightarrow|to)/g, '→')
      .replace(/\\(?:leftarrow)/g, '←')
      .replace(/\\(?:leq|le)/g, '≤')
      .replace(/\\(?:geq|ge)/g, '≥')
      .replace(/\\neq/g, '≠')
      .replace(/\\approx/g, '≈')
      .replace(/\\%/g, '%')
      .replace(/\\([,;:\s])/g, ' ')
      .replace(/\\\\/g, ' ')
      .replace(/\\([a-zA-Z]+)/g, '')
      .replace(/[{}]/g, '')
      .replace(/([^\s,])\s+([,.;:!?])/g, '$1$2')
      .replace(/\s{2,}/g, ' ')
      .trim();

  return input
    // Block math: $$ ... $$
    .replace(/\$\$([\s\S]*?)\$\$/g, (_m, inner) => convertExpr(inner))
    // Inline math: $ ... $ (avoid matching currency like "$5 and $10")
    .replace(/\$([^\n$]{1,200})\$/g, (full, inner) => {
      if (/[\\^_{}]|times|frac|text|mathbf/.test(inner) || /^[0-9]+\\?%$/.test(inner.trim())) {
        return convertExpr(inner);
      }
      return full;
    });
}

function stripHorizontalRules(text) {
  return String(text || '')
    .replace(/^\s*(?:[-*_]\s*){3,}\s*$/gm, '')
    .replace(/\s+(?:---|\*\*\*|___)\s*$/g, '')
    .trim();
}

function stripInlineMarkup(text) {
  return humanizeLatex(String(text || ''))
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<kbd[^>]*>([^<]+)<\/kbd>/gi, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function stripMarkdownLight(text) {
  const cleaned = stripHorizontalRules(
    humanizeLatex(String(text || ''))
      .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/<kbd[^>]*>([^<]+)<\/kbd>/gi, '$1')
      .replace(/<[^>]+>/g, '')
      .replace(/^>\s?/gm, '')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
  );

  // Clean whitespace per line while preserving intentional paragraph breaks
  return cleaned
    .split('\n')
    .map((line) => line.replace(/[ \t]{2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Generates a concise 1–2 sentence editorial summary from cleaned overview prose.
 */
export function buildConciseSummary(text, maxLen = 280) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  if (!flat) return '';
  if (flat.length <= maxLen) return flat;

  // Prefer breaking cleanly at a sentence boundary
  const sentences = flat.match(/[^.!?]+[.!?]+(?:\s|$)/g) || [flat];
  let out = '';
  for (const s of sentences) {
    const candidate = (out + s).trim();
    if (candidate.length <= maxLen) {
      out = candidate + ' ';
    } else if (!out) {
      // Single long sentence — trim on word boundary
      out = s.slice(0, maxLen - 1).replace(/\s+\S*$/, '').trim() + '…';
      break;
    } else {
      break;
    }
  }
  return out.trim();
}

/**
 * Parses feature bullets while folding indented sub-bullets under their parent heading
 * so we never emit dangling labels like "Virtual Keyboard Visualization:".
 */
function extractStructuredFeatures(text) {
  if (!text) return [];
  const lines = stripHorizontalRules(text).split('\n');
  const groups = [];
  let current = null;

  for (const rawLine of lines) {
    if (!rawLine.trim()) continue;
    const match = rawLine.match(/^(\s*)(?:[-*+]|\d+\.)\s+(.+)/);
    if (!match) continue;

    const indent = match[1].replace(/\t/g, '  ').length;
    const cleaned = stripInlineMarkup(match[2]).replace(/\s+/g, ' ').trim();
    if (!cleaned || cleaned.length < 2) continue;

    if (indent >= 2 && current) {
      current.sub.push(cleaned.replace(/\.$/, ''));
    } else {
      if (current) groups.push(current);
      current = { main: cleaned, sub: [] };
    }
  }
  if (current) groups.push(current);

  const features = [];
  for (const g of groups) {
    const hasTrailingColon = /:\s*$/.test(g.main);
    const label = g.main.replace(/:\s*$/, '').trim();
    if (g.sub.length > 0) {
      // Combine concise sub-items cleanly (up to 4 items to stay scannable)
      const joined = g.sub.slice(0, 4).join('; ');
      const suffix = g.sub.length > 4 ? `; and more` : '';
      const combined = `${label}: ${joined}${suffix}.`;
      features.push(combined.length > 260 ? `${combined.slice(0, 257).replace(/\s+\S*$/, '')}…` : combined);
    } else if (!hasTrailingColon) {
      features.push(g.main.length > 240 ? `${g.main.slice(0, 237).replace(/\s+\S*$/, '')}…` : g.main);
    }
  }

  return features.slice(0, 12);
}

function extractBulletItems(text, max = 20) {
  if (!text) return [];
  const items = [];
  for (const line of stripHorizontalRules(text).split('\n')) {
    const match = line.match(/^\s*(?:[-*+]|\d+\.)\s+(.+)/);
    if (match) {
      const cleaned = stripInlineMarkup(match[1]).replace(/:\s*$/, '').trim();
      if (cleaned && cleaned.length > 1 && cleaned.length < 220) {
        items.push(cleaned);
      }
    }
  }
  return items.slice(0, max);
}

function resolveImageUrl(rawSrc, owner, repo, defaultBranch) {
  if (!rawSrc) return null;
  const trimmed = rawSrc.trim().replace(/^<|>$/g, '');
  if (!trimmed || trimmed.startsWith('data:')) return null;

  // Skip badges/shields that aren't real screenshots
  if (/shields\.io|badgen\.net|badge\.svg|travis-ci|codecov|sonarcloud|github\.com\/.*\/workflows\/.*badge/i.test(trimmed)) {
    return null;
  }

  let resolved;
  if (/^https?:\/\//i.test(trimmed)) {
    resolved = trimmed;
    const blobMatch = resolved.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/i);
    if (blobMatch) {
      resolved = `https://raw.githubusercontent.com/${blobMatch[1]}/${blobMatch[2]}/${blobMatch[3]}/${blobMatch[4]}`;
    }
  } else {
    const rel = trimmed.replace(/^\.?\//, '').replace(/\?raw=true$/i, '');
    resolved = `https://raw.githubusercontent.com/${owner}/${repo}/${defaultBranch}/${rel}`;
  }

  try {
    const parsed = new URL(resolved);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_GITHUB_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Extracts structured metadata and images strictly from actual README.md content.
 * Never fabricates missing fields.
 */
export function parseReadme(markdown, { owner, repo, defaultBranch = 'main' }) {
  const empty = {
    summary: '',
    overview: '',
    problemStatement: '',
    objectives: '',
    features: [],
    technologies: [],
    installation: '',
    usage: '',
    dependencies: '',
    architecture: '',
    images: [],
  };

  if (!markdown || typeof markdown !== 'string') return empty;

  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const sections = {};
  let currentKey = '_intro';
  sections._intro = [];

  for (const line of lines) {
    const hMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (hMatch) {
      const key = classifyHeading(hMatch[1]);
      currentKey = key || '_other';
      if (!sections[currentKey]) sections[currentKey] = [];
      continue;
    }
    if (!sections[currentKey]) sections[currentKey] = [];
    sections[currentKey].push(line);
  }

  const getText = (key, max = 3500) => (sections[key] ? sections[key].join('\n').trim().slice(0, max) : '');

  const introClean = stripMarkdownLight(getText('_intro', 1500));
  const overviewClean = stripMarkdownLight(getText('overview', 2500));
  const overview = overviewClean || introClean || '';
  const summary = buildConciseSummary(overview, 280);

  const features = extractStructuredFeatures(getText('features', 5000));

  const techRaw = extractBulletItems(getText('technologies', 2000), 18);
  const technologies = techRaw
    .map((item) => item.split(/[:–—-]/)[0].trim())
    .filter((t) => t.length > 0 && t.length <= 40)
    .slice(0, 18);

  // Extract markdown & HTML images from README
  const seenUrls = new Set();
  const images = [];

  const mdImgRegex = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let m;
  while ((m = mdImgRegex.exec(markdown)) !== null) {
    const url = resolveImageUrl(m[2], owner, repo, defaultBranch);
    if (url && !seenUrls.has(url)) {
      seenUrls.add(url);
      images.push({ url, alt: (m[1] || '').trim().slice(0, 160), source: 'readme' });
    }
  }

  const htmlImgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  while ((m = htmlImgRegex.exec(markdown)) !== null) {
    const altMatch = m[0].match(/alt=["']([^"']*)["']/i);
    const url = resolveImageUrl(m[1], owner, repo, defaultBranch);
    if (url && !seenUrls.has(url)) {
      seenUrls.add(url);
      images.push({ url, alt: (altMatch?.[1] || '').trim().slice(0, 160), source: 'readme' });
    }
  }

  return {
    summary,
    overview,
    problemStatement: stripMarkdownLight(getText('problemStatement', 2000)),
    objectives: stripMarkdownLight(getText('objectives', 2000)),
    features,
    technologies,
    installation: stripHorizontalRules(getText('installation', 3000)),
    usage: stripHorizontalRules(getText('usage', 3000)),
    dependencies: stripMarkdownLight(getText('dependencies', 2000)),
    architecture: stripMarkdownLight(getText('architecture', 2500)),
    images: images.slice(0, 15),
  };
}
