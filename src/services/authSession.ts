export interface AdminUser {
  login: string;
  role: string;
}

let memoryToken: string | null = null;
let memoryUser: AdminUser | null = null;
let unauthorizedCallback: (() => void) | null = null;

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

function isSameOriginUrl(input: RequestInfo | URL): { sameOrigin: boolean; path: string } {
  if (typeof input === 'string') {
    if (input.startsWith('/') && !input.startsWith('//')) {
      return { sameOrigin: true, path: input };
    }
    try {
      const parsed = new URL(input, window.location.origin);
      return {
        sameOrigin: parsed.origin === window.location.origin,
        path: parsed.pathname,
      };
    } catch {
      return { sameOrigin: false, path: '' };
    }
  }

  if (input instanceof URL) {
    return {
      sameOrigin: input.origin === window.location.origin,
      path: input.pathname,
    };
  }

  try {
    const parsed = new URL(input.url, window.location.origin);
    return {
      sameOrigin: parsed.origin === window.location.origin,
      path: parsed.pathname,
    };
  } catch {
    return { sameOrigin: false, path: '' };
  }
}

export async function authFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const { sameOrigin, path } = isSameOriginUrl(input);

  let nextInput = input;
  let nextInit = init;

  if (sameOrigin && memoryToken) {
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
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login, password }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.token || !data?.user) {
    throw new Error(data?.message || 'Identifiant ou mot de passe incorrect.');
  }

  setAuthSession(data.token, data.user);
  return data.user as AdminUser;
}

export async function logoutAdmin(): Promise<void> {
  try {
    await authFetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // Ignore network failures on logout cleanup
  } finally {
    clearAuthSession();
  }
}
