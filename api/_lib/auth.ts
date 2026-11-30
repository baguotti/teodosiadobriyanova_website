import crypto from 'node:crypto';

export const SESSION_COOKIE = 'tedi_edit_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export const DEFAULT_GITHUB_REPO = 'baguotti/teodosiadobriyanova_website';
export const DEFAULT_GITHUB_BRANCH = 'main';

export function getEnvConfig() {
  const password = process.env.EDIT_PASSWORD?.trim() || '';
  const githubToken = process.env.GITHUB_TOKEN?.trim() || '';
  const githubRepo = process.env.GITHUB_REPO?.trim() || DEFAULT_GITHUB_REPO;
  const githubBranch = process.env.GITHUB_BRANCH?.trim() || DEFAULT_GITHUB_BRANCH;

  return {
    password,
    githubToken,
    githubRepo,
    githubBranch,
    configured: Boolean(password && githubToken),
  };
}

function getSigningSecret(): string {
  const { password, githubToken } = getEnvConfig();
  return crypto
    .createHash('sha256')
    .update(`tedi-editor-v1:${password}:${githubToken}`)
    .digest('hex');
}

export function verifyPassword(input: string): boolean {
  const { password } = getEnvConfig();
  if (!password || !input) return false;

  const inputHash = crypto.createHash('sha256').update(input).digest();
  const expectedHash = crypto.createHash('sha256').update(password).digest();
  return crypto.timingSafeEqual(inputHash, expectedHash);
}

export function createSessionToken(): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;
  const payload = String(exp);
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionRequest(request: Request): boolean {
  const { configured } = getEnvConfig();
  if (!configured) return false;

  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));

  if (!match) return false;

  const token = decodeURIComponent(match.slice(SESSION_COOKIE.length + 1));
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;

  const exp = Number(payload);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');

  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function buildSessionCookie(token: string, request: Request): string {
  const isHttps = request.url.startsWith('https://') || request.headers.get('x-forwarded-proto') === 'https';
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearSessionCookie(request: Request): string {
  const isHttps = request.url.startsWith('https://') || request.headers.get('x-forwarded-proto') === 'https';
  const parts = [
    `${SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}
