import dns from 'node:dns/promises';
import net from 'node:net';
import { ApiError } from '../utils/apiError.js';

export const ALLOWED_GITHUB_IMAGE_HOSTS = new Set([
  'raw.githubusercontent.com',
  'user-images.githubusercontent.com',
  'private-user-images.githubusercontent.com',
  'github.com',
  'camo.githubusercontent.com',
  'avatars.githubusercontent.com',
  'repository-images.githubusercontent.com',
  'opengraph.githubassets.com',
]);

function isPrivateIpv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateIpv6(ip) {
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower === '::') return true;
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA
  if (lower.startsWith('fe80')) return true; // link-local
  if (lower.startsWith('::ffff:')) {
    return isPrivateIpv4(lower.slice(7));
  }
  return false;
}

export function isPrivateIp(ip) {
  const family = net.isIP(ip);
  if (family === 4) return isPrivateIpv4(ip);
  if (family === 6) return isPrivateIpv6(ip);
  return true;
}

/**
 * Validates that an image URL points to an allowlisted GitHub HTTPS host and resolves only to public IPs.
 */
export async function assertSafeGitHubImageUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new ApiError(400, 'Invalid image URL.');
  }

  if (parsed.protocol !== 'https:') {
    throw new ApiError(400, 'Only HTTPS GitHub image URLs are allowed.');
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_GITHUB_IMAGE_HOSTS.has(host)) {
    throw new ApiError(400, `Image host "${host}" is not in the trusted GitHub allowlist.`);
  }

  if (parsed.port && parsed.port !== '443') {
    throw new ApiError(400, 'Non-standard ports are not allowed.');
  }

  const records = await dns.lookup(host, { all: true });
  if (!records || records.length === 0) {
    throw new ApiError(400, 'Unable to resolve image host.');
  }
  for (const record of records) {
    if (isPrivateIp(record.address)) {
      throw new ApiError(403, 'Image host resolved to a restricted network address.');
    }
  }

  return parsed.toString();
}

/**
 * Strictly parses a github.com repository URL and extracts validated owner & repo.
 */
export function parseGitHubRepoUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    throw new ApiError(400, 'Please provide a GitHub repository URL.');
  }

  let cleaned = rawUrl.trim();
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }

  let parsed;
  try {
    parsed = new URL(cleaned);
  } catch {
    throw new ApiError(400, 'Invalid URL format. Example: https://github.com/owner/repository');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new ApiError(400, 'Only HTTP/HTTPS GitHub URLs are allowed.');
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'github.com' && host !== 'www.github.com') {
    throw new ApiError(400, 'Only legitimate github.com repository URLs are accepted.');
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length < 2) {
    throw new ApiError(400, 'URL must include both repository owner and name (e.g. github.com/owner/repo).');
  }

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, '');

  const ownerRegex = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
  const repoRegex = /^[a-zA-Z0-9._-]{1,100}$/;

  if (!ownerRegex.test(owner) || !repoRegex.test(repo) || repo === '.' || repo === '..') {
    throw new ApiError(400, 'Invalid GitHub owner or repository name.');
  }

  return {
    owner,
    repo,
    canonicalUrl: `https://github.com/${owner}/${repo}`,
  };
}

