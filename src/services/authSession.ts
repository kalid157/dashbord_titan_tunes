export const DEFINITIVE_BACKEND_URL = 'https://titan-tune-backend-kd.onrender.com';

export interface AdminUser {
  login: string;
  role: string;
}

let memoryToken: string | null = null;
let memoryUser: AdminUser | null = null;
let unauthorizedCallback: (() => void) | null = null;
let staticHostMode = false;

const STATIC_LOGIN_SALT = 'titan_static_login_salt_2026';
const STATIC_LOGIN_DIGEST =
  '3b1f6ce5d7466ebea97a0441b7f0fe45fbd20bdd47fe685e5e8c7600490482db';
const STATIC_PASS_SALT = 'titan_static_pass_salt_2026';
const STATIC_PASS_DIGEST =
  '6ec8ef200111ae279ab91d5db131a2369705b7aa140f70f3ffcb31ba80a9b1b5';

const BACKEND_PREFIXES = [
  '/song',
  '/songEcouter',
  '/playlist',
  '/album',
  '/albums',
  '/notification',
  '/user',
  '/categorie',
  '/categories',
  '/category',
  '/stats',
  '/favoris',
  '/home',
  '/v3/api-docs',
  '/health',
];

export function isStaticDeployment(): boolean {
  return staticHostMode;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export function getAuthUser(): AdminUser | null {
  return memoryUser;
}

export function setAuthSession(token: string, user: AdminUser): void {
  memoryToken = token;
  memoryUser = user;
}

export function clearAuthSession(): void {
  memoryToken = null;
  memoryUser = null;
}

export function setUnauthorizedHandler(onUnauthorized: () => void): void {
  unauthorizedCallback = onUnauthorized;
}

function getConfiguredBackendBase(): string {
  try {
    const saved = localStorage.getItem('backend_target_url');
    if (saved && saved.trim().startsWith('http')) {
      return saved.trim().replace(/\/$/, '');
    }
  } catch {
    // ignore storage errors
  }
  return DEFINITIVE_BACKEND_URL;
}

function rewriteBackendPath(pathAndQuery: string): string {
  const qIndex = pathAndQuery.indexOf('?');
  const path = qIndex >= 0 ? pathAndQuery.slice(0, qIndex) : pathAndQuery;
  const query = qIndex >= 0 ? pathAndQuery.slice(qIndex) : '';

  let nextPath = path;
  if (nextPath === '/user/all' || nextPath === '/user/artists') {
    nextPath = '/user/allArtist';
  } else if (nextPath === '/categorie/getAll' || nextPath === '/categorie/all') {
    nextPath = '/categories/all';
  } else if (nextPath === '/categorie/create') {
    nextPath = '/categories/create';
  } else if (nextPath.startsWith('/categorie/delete/')) {
    nextPath = nextPath.replace('/categorie/delete/', '/categories/delete/');
  } else if (nextPath.startsWith('/album/')) {
    nextPath = nextPath.replace('/album/', '/albums/');
  }
  return `${nextPath}${query}`;
}

function isBackendApiPath(path: string): boolean {
  return BACKEND_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );
}

function isSameOriginUrl(input: RequestInfo | URL): {
  sameOrigin: boolean;
  path: string;
  pathWithSearch: string;
} {
  if (typeof input === 'string') {
    if (input.startsWith('/') && !input.startsWith('//')) {
      const qIdx = input.indexOf('?');
      return {
        sameOrigin: true,
        path: qIdx >= 0 ? input.slice(0, qIdx) : input,
        pathWithSearch: input,
      };
    }
    try {
      const parsed = new URL(input, window.location.origin);
      return {
        sameOrigin: parsed.origin === window.location.origin,
        path: parsed.pathname,
        pathWithSearch: `${parsed.pathname}${parsed.search}`,
      };
    } catch {
      return { sameOrigin: false, path: '', pathWithSearch: '' };
    }
  }

  if (input instanceof URL) {
    return {
      sameOrigin: input.origin === window.location.origin,
      path: input.pathname,
      pathWithSearch: `${input.pathname}${input.search}`,
    };
  }

  try {
    const parsed = new URL(input.url, window.location.origin);
    return {
      sameOrigin: parsed.origin === window.location.origin,
      path: parsed.pathname,
      pathWithSearch: `${parsed.pathname}${parsed.search}`,
    };
  } catch {
    return { sameOrigin: false, path: '', pathWithSearch: '' };
  }
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeStringMatch(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyStaticCredentials(login: string, password: string): Promise<boolean> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return false;
  }
  const [loginHash, passHash] = await Promise.all([
    sha256Hex(`${STATIC_LOGIN_SALT}:${login}`),
    sha256Hex(`${STATIC_PASS_SALT}:${password}`),
  ]);
  return (
    timingSafeStringMatch(loginHash, STATIC_LOGIN_DIGEST) &&
    timingSafeStringMatch(passHash, STATIC_PASS_DIGEST)
  );
}

export async function authFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const { sameOrigin, path, pathWithSearch } = isSameOriginUrl(input);

  // On static deployments (e.g., Netlify), forward backend endpoints directly to Render
  if (staticHostMode && sameOrigin && isBackendApiPath(path)) {
    const targetBase = getConfiguredBackendBase();
    const rewritten = rewriteBackendPath(pathWithSearch);
    const headers = new Headers(
      init?.headers ?? (input instanceof Request ? input.headers : undefined)
    );
    headers.delete('Authorization');
    return fetch(`${targetBase}${rewritten}`, {
      ...init,
      headers,
    });
  }

  let nextInput = input;
  let nextInit = init;

  if (sameOrigin && memoryToken && !staticHostMode) {
    const headers = new Headers(
      init?.headers ?? (input instanceof Request ? input.headers : undefined)
    );
    if (!headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${memoryToken}`);
    }
    if (input instanceof Request) {
      nextInput = new Request(input, { headers });
    } else {
      nextInit = { ...init, headers };
    }
  }

  const response = await fetch(nextInput, nextInit);

  const isPortalAuthFailure =
    response.headers.get('X-Auth-Status') === 'portal-unauthorized';

  if (
    sameOrigin &&
    !staticHostMode &&
    response.status === 401 &&
    isPortalAuthFailure &&
    !path.startsWith('/api/auth/login') &&
    !path.startsWith('/api/auth/logout')
  ) {
    const hadToken = Boolean(memoryToken);
    clearAuthSession();
    if (hadToken && unauthorizedCallback) {
      unauthorizedCallback();
    }
  }

  return response;
}

export async function loginAdmin(login: string, password: string): Promise<AdminUser> {
  const trimmedLogin = login.trim();

  let res: Response | null = null;
  try {
    res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: trimmedLogin, password }),
    });
  } catch {
    res = null;
  }

  const contentType = res?.headers.get('content-type') || '';
  const isJsonResponse = contentType.includes('application/json');

  // If Node/Express server responded with JSON, use strictly server-side auth
  if (res && isJsonResponse && res.status !== 404 && res.status !== 405) {
    staticHostMode = false;
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.token || !data?.user) {
      throw new Error(data?.message || 'Identifiant ou mot de passe incorrect.');
    }
    setAuthSession(data.token, data.user);
    return data.user as AdminUser;
  }

  // Static CDN fallback (e.g. Netlify without Express server.ts)
  staticHostMode = true;
  const ok = await verifyStaticCredentials(trimmedLogin, password);
  if (!ok) {
    throw new Error('Identifiant ou mot de passe incorrect.');
  }

  const staticUser: AdminUser = { login: trimmedLogin, role: 'ADMIN' };
  const randomBytes = new Uint8Array(16);
  crypto.getRandomValues(randomBytes);
  const staticSessionToken = Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  setAuthSession(staticSessionToken, staticUser);
  return staticUser;
}

export async function logoutAdmin(): Promise<void> {
  try {
    if (!staticHostMode) {
      await authFetch('/api/auth/logout', { method: 'POST' });
    }
  } catch {
    // Ignore network failures on logout cleanup
  } finally {
    clearAuthSession();
  }
}
