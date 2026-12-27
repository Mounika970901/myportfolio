import {
  Github,
  Linkedin,
  Globe,
  Mail,
  Youtube,
  Instagram,
  Code2,
  Terminal,
  BookOpen,
} from 'lucide-react';
import { safeExternalUrl } from './formatters.js';

export const SOCIAL_PRESETS = [
  { label: 'GitHub', placeholder: 'https://github.com/username' },
  { label: 'LinkedIn', placeholder: 'https://linkedin.com/in/username' },
  { label: 'LeetCode', placeholder: 'https://leetcode.com/u/username' },
  { label: 'HackerRank', placeholder: 'https://www.hackerrank.com/profile/username' },
  { label: 'CodeChef', placeholder: 'https://www.codechef.com/users/username' },
  { label: 'GeeksforGeeks', placeholder: 'https://www.geeksforgeeks.org/user/username' },
  { label: 'X', placeholder: 'https://x.com/username' },
  { label: 'Instagram', placeholder: 'https://instagram.com/username' },
  { label: 'YouTube', placeholder: 'https://youtube.com/@username' },
  { label: 'Kaggle', placeholder: 'https://www.kaggle.com/username' },
  { label: 'Medium', placeholder: 'https://medium.com/@username' },
  { label: 'Website', placeholder: 'https://yourdomain.com' },
];

function LeetCodeIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
    </svg>
  );
}

function XIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

/**
 * Returns the icon component matching a social platform label or URL.
 */
export function renderSocialIcon(label = '', url = '', className = 'h-4 w-4') {
  const hay = `${label} ${url}`.toLowerCase();
  if (hay.includes('github')) return <Github className={className} />;
  if (hay.includes('linkedin')) return <Linkedin className={className} />;
  if (hay.includes('leetcode')) return <LeetCodeIcon className={className} />;
  if (hay.includes('twitter') || hay.includes('x.com') || label.trim().toLowerCase() === 'x') {
    return <XIcon className={className} />;
  }
  if (hay.includes('instagram')) return <Instagram className={className} />;
  if (hay.includes('youtube') || hay.includes('youtu.be')) return <Youtube className={className} />;
  if (hay.includes('hackerrank') || hay.includes('codechef') || hay.includes('codeforces') || hay.includes('geeksforgeeks') || hay.includes('gfg')) {
    return <Code2 className={className} />;
  }
  if (hay.includes('kaggle') || hay.includes('codepen') || hay.includes('replit')) {
    return <Terminal className={className} />;
  }
  if (hay.includes('medium') || hay.includes('hashnode') || hay.includes('dev.to') || hay.includes('blog')) {
    return <BookOpen className={className} />;
  }
  if (hay.includes('mailto:') || hay.includes('email')) return <Mail className={className} />;
  return <Globe className={className} />;
}

/**
 * Normalizes a user-entered social link URL, prepending https:// when omitted.
 */
export function normalizeSocialUrl(raw = '') {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) return trimmed;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return `mailto:${trimmed}`;
  return `https://${trimmed}`;
}

/**
 * Combines legacy githubUrl / linkedinUrl with dynamic socialLinks,
 * sanitizes every URL, and deduplicates by normalized URL.
 */
export function getAllSocialLinks(settings) {
  const seen = new Set();
  const out = [];

  const push = (label, rawUrl) => {
    const cleanLabel = String(label || '').trim();
    const safe = safeExternalUrl(rawUrl);
    if (!cleanLabel || !safe) return;
    const key = safe.replace(/\/+$/, '').toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ label: cleanLabel, url: safe });
  };

  push('GitHub', settings?.githubUrl);
  push('LinkedIn', settings?.linkedinUrl);

  if (Array.isArray(settings?.socialLinks)) {
    for (const item of settings.socialLinks) {
      push(item?.label, item?.url);
    }
  }

  return out;
}
