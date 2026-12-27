import axios from 'axios';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';
import { ALLOWED_GITHUB_IMAGE_HOSTS, assertSafeGitHubImageUrl } from './ssrfGuard.js';
import { parseReadme } from './readmeParser.js';
import { ALLOWED_IMAGE_MIMES, MAX_IMAGE_BYTES, detectFileSignature } from '../utils/fileSignature.js';

function githubHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Peethani-Mounika-Portfolio-CMS/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (env.githubToken) {
    headers.Authorization = `Bearer ${env.githubToken}`;
  }
  return headers;
}

function handleGitHubError(err, owner, repo) {
  const status = err.response?.status;
  const remaining = err.response?.headers?.['x-ratelimit-remaining'];
  if (status === 404) {
    return new ApiError(404, `Repository "${owner}/${repo}" was not found or requires a valid GITHUB_TOKEN for private access.`);
  }
  if (status === 403 && remaining === '0') {
    return new ApiError(429, 'GitHub API rate limit exceeded. Configure GITHUB_TOKEN in server/.env or try again later.');
  }
  if (status === 401) {
    return new ApiError(401, 'GitHub authentication failed. Verify your GITHUB_TOKEN in server/.env.');
  }
  if (err.code === 'ECONNABORTED') {
    return new ApiError(504, 'GitHub API request timed out.');
  }
  return new ApiError(502, `GitHub API error: ${err.response?.data?.message || err.message}`);
}

/**
 * Fetches repository metadata, languages, README.md, and candidate asset images from GitHub REST API.
 */
export async function fetchGitHubRepositoryData(owner, repo) {
  const baseUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const headers = githubHeaders();

  let repoData;
  try {
    const res = await axios.get(baseUrl, { headers, timeout: 10000 });
    repoData = res.data;
  } catch (err) {
    throw handleGitHubError(err, owner, repo);
  }

  const defaultBranch = repoData.default_branch || 'main';

  // Parallel optional metadata requests
  const [languagesRes, readmeRes] = await Promise.allSettled([
    axios.get(`${baseUrl}/languages`, { headers, timeout: 8000 }),
    axios.get(`${baseUrl}/readme`, {
      headers: { ...headers, Accept: 'application/vnd.github.raw+json' },
      timeout: 8000,
    }),
  ]);

  const languages =
    languagesRes.status === 'fulfilled' && languagesRes.value?.data
      ? Object.keys(languagesRes.value.data)
      : [];

  const readmeContent =
    readmeRes.status === 'fulfilled' && typeof readmeRes.value?.data === 'string'
      ? readmeRes.value.data.slice(0, 60000)
      : '';

  const parsedReadme = parseReadme(readmeContent, {
    owner: repoData.owner?.login || owner,
    repo: repoData.name || repo,
    defaultBranch,
  });

  // Also include repository OpenGraph social preview image as a candidate for public repos
  const candidateImages = [...parsedReadme.images];
  if (!repoData.private && repoData.id) {
    candidateImages.push({
      url: `https://opengraph.githubassets.com/1/${repoData.owner?.login || owner}/${repoData.name || repo}`,
      alt: `${repoData.name} GitHub preview`,
      source: 'social_preview',
    });
  }

  const combinedTech = [
    ...new Set([
      ...languages,
      ...parsedReadme.technologies,
      ...(repoData.primary_language ? [repoData.primary_language] : []),
    ]),
  ].slice(0, 24);

  const description =
    parsedReadme.overview ||
    repoData.description ||
    '';

  return {
    title: repoData.name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    rawName: repoData.name,
    summary: (repoData.description || parsedReadme.summary || '').slice(0, 380),
    description: description.slice(0, 8000),
    technologies: combinedTech,
    features: parsedReadme.features,
    languages,
    topics: Array.isArray(repoData.topics) ? repoData.topics : [],
    primaryLanguage: repoData.language || languages[0] || '',
    githubLink: repoData.html_url,
    githubRepositoryId: repoData.id,
    githubOwner: repoData.owner?.login || owner,
    githubRepositoryName: repoData.name || repo,
    githubStars: repoData.stargazers_count || 0,
    githubForks: repoData.forks_count || 0,
    githubLicense: repoData.license?.spdx_id || repoData.license?.name || '',
    githubDefaultBranch: defaultBranch,
    githubIsPrivate: Boolean(repoData.private),
    githubCreatedAt: repoData.created_at || null,
    githubUpdatedAt: repoData.updated_at || null,
    liveDemoLink: repoData.homepage || '',
    readmeContent,
    readmeSections: {
      overview: parsedReadme.overview,
      problemStatement: parsedReadme.problemStatement,
      objectives: parsedReadme.objectives,
      installation: parsedReadme.installation,
      usage: parsedReadme.usage,
      dependencies: parsedReadme.dependencies,
      architecture: parsedReadme.architecture,
    },
    candidateImages,
  };
}

/**
 * Safely downloads an image from an allowlisted GitHub HTTPS host with redirect re-validation,
 * DNS SSRF check, timeout, byte limit, and magic-byte verification.
 */
export async function downloadTrustedGitHubImage(rawUrl) {
  let currentUrl = await assertSafeGitHubImageUrl(rawUrl);

  for (let hop = 0; hop <= 3; hop += 1) {
    const response = await axios.get(currentUrl, {
      responseType: 'arraybuffer',
      timeout: 8000,
      maxContentLength: MAX_IMAGE_BYTES,
      maxBodyLength: MAX_IMAGE_BYTES,
      maxRedirects: 0,
      validateStatus: (status) => status >= 200 && status < 400,
      headers: {
        'User-Agent': 'Peethani-Mounika-Portfolio-CMS/1.0',
        ...(env.githubToken && currentUrl.includes('private-user-images.githubusercontent.com')
          ? { Authorization: `Bearer ${env.githubToken}` }
          : {}),
      },
    });

    if (response.status >= 300 && response.status < 400 && response.headers.location) {
      const nextUrl = new URL(response.headers.location, currentUrl).toString();
      const nextParsed = new URL(nextUrl);
      if (!ALLOWED_GITHUB_IMAGE_HOSTS.has(nextParsed.hostname.toLowerCase())) {
        throw new ApiError(400, 'Image redirect target is outside trusted GitHub hosts.');
      }
      currentUrl = await assertSafeGitHubImageUrl(nextUrl);
      continue;
    }

    const buffer = Buffer.from(response.data);
    if (buffer.length > MAX_IMAGE_BYTES) {
      throw new ApiError(400, 'Remote image exceeds 5 MB limit.');
    }

    const detected = detectFileSignature(buffer);
    if (!detected || !ALLOWED_IMAGE_MIMES.has(detected.mime)) {
      throw new ApiError(400, 'Downloaded asset is not a valid JPG, PNG, or WEBP image.');
    }

    const nameFromUrl = decodeURIComponent(
      new URL(currentUrl).pathname.split('/').pop() || `github_asset.${detected.ext}`
    ).slice(0, 180);

    return {
      buffer,
      detected,
      originalName: nameFromUrl.includes('.') ? nameFromUrl : `${nameFromUrl}.${detected.ext}`,
      sourceUrl: rawUrl,
    };
  }

  throw new ApiError(400, 'Too many redirects while fetching GitHub image.');
}

