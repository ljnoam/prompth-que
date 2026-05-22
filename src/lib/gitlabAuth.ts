import { GITLAB_BASE_URL, GITLAB_CLIENT_ID, GITLAB_REDIRECT_URI, isGitLabAuthConfigured } from './config';

const AUTH_STORAGE_KEY = 'ai-reuse-library.gitlab.auth';
const PKCE_STORAGE_KEY = 'ai-reuse-library.gitlab.pkce';
const DEFAULT_SCOPES = ['read_user', 'api'];

export interface GitLabUser {
  id: number;
  username: string;
  name: string;
  avatar_url?: string;
  web_url?: string;
  public_email?: string;
}

interface GitLabTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  created_at?: number;
  scope?: string;
}

interface StoredGitLabAuth {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  expiresAt: number;
  scope?: string;
}

interface StoredPkceState {
  state: string;
  codeVerifier: string;
  returnTo: string;
}

const base64UrlEncode = (bytes: ArrayBuffer | Uint8Array): string =>
  btoa(String.fromCharCode(...(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

const randomBase64Url = (byteLength = 32): string => {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
};

const createCodeChallenge = async (codeVerifier: string): Promise<string> => {
  const data = new TextEncoder().encode(codeVerifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return base64UrlEncode(digest);
};

const getStoredAuth = (): StoredGitLabAuth | null => {
  const raw = sessionStorage.getItem(AUTH_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as StoredGitLabAuth;
  } catch {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
};

const storeAuth = (tokenResponse: GitLabTokenResponse): StoredGitLabAuth => {
  const createdAtMs = (tokenResponse.created_at ?? Math.floor(Date.now() / 1000)) * 1000;
  const auth: StoredGitLabAuth = {
    accessToken: tokenResponse.access_token,
    refreshToken: tokenResponse.refresh_token,
    tokenType: tokenResponse.token_type,
    expiresAt: createdAtMs + tokenResponse.expires_in * 1000,
    scope: tokenResponse.scope
  };

  sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  return auth;
};

export const getGitLabOAuthConfig = () => {
  if (!isGitLabAuthConfigured()) {
    return null;
  }

  return {
    baseUrl: GITLAB_BASE_URL,
    clientId: GITLAB_CLIENT_ID,
    redirectUri: GITLAB_REDIRECT_URI
  };
};

export const loginWithGitLab = async (returnTo = window.location.pathname + window.location.search): Promise<void> => {
  const config = getGitLabOAuthConfig();

  if (!config) {
    throw new Error('GitLab OAuth is not configured.');
  }

  const state = randomBase64Url();
  const codeVerifier = randomBase64Url(64);
  const codeChallenge = await createCodeChallenge(codeVerifier);
  const pkceState: StoredPkceState = { state, codeVerifier, returnTo };

  sessionStorage.setItem(PKCE_STORAGE_KEY, JSON.stringify(pkceState));

  const authorizationUrl = new URL(`${config.baseUrl}/oauth/authorize`);
  authorizationUrl.searchParams.set('client_id', config.clientId);
  authorizationUrl.searchParams.set('redirect_uri', config.redirectUri);
  authorizationUrl.searchParams.set('response_type', 'code');
  authorizationUrl.searchParams.set('state', state);
  authorizationUrl.searchParams.set('scope', DEFAULT_SCOPES.join(' '));
  authorizationUrl.searchParams.set('code_challenge', codeChallenge);
  authorizationUrl.searchParams.set('code_challenge_method', 'S256');

  window.location.assign(authorizationUrl.toString());
};

export const handleGitLabCallback = async (): Promise<string> => {
  const config = getGitLabOAuthConfig();

  if (!config) {
    throw new Error('GitLab OAuth is not configured.');
  }

  const url = new URL(window.location.href);
  const code = url.searchParams.get('code');
  const returnedState = url.searchParams.get('state');
  const oauthError = url.searchParams.get('error');

  if (oauthError) {
    throw new Error(url.searchParams.get('error_description') ?? oauthError);
  }

  if (!code || !returnedState) {
    throw new Error('GitLab OAuth callback is missing code or state.');
  }

  const rawPkce = sessionStorage.getItem(PKCE_STORAGE_KEY);

  if (!rawPkce) {
    throw new Error('GitLab OAuth state was not found. Start login again.');
  }

  const pkceState = JSON.parse(rawPkce) as StoredPkceState;

  if (pkceState.state !== returnedState) {
    throw new Error('GitLab OAuth state mismatch.');
  }

  const body = new URLSearchParams({
    client_id: config.clientId,
    code,
    grant_type: 'authorization_code',
    redirect_uri: config.redirectUri,
    code_verifier: pkceState.codeVerifier
  });

  const response = await fetch(`${config.baseUrl}/oauth/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body
  });

  if (!response.ok) {
    throw new Error(`GitLab token exchange failed with status ${response.status}.`);
  }

  const tokenResponse = (await response.json()) as GitLabTokenResponse;
  storeAuth(tokenResponse);
  sessionStorage.removeItem(PKCE_STORAGE_KEY);

  return pkceState.returnTo || '/';
};

export const getAccessToken = (): string | null => {
  const auth = getStoredAuth();

  if (!auth) {
    return null;
  }

  if (Date.now() >= auth.expiresAt) {
    logout();
    return null;
  }

  return auth.accessToken;
};

export const getCurrentUser = async (): Promise<GitLabUser | null> => {
  const token = getAccessToken();

  if (!token || !GITLAB_BASE_URL) {
    return null;
  }

  const response = await fetch(`${GITLAB_BASE_URL}/api/v4/user`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (response.status === 401) {
    logout();
    return null;
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch GitLab user with status ${response.status}.`);
  }

  return (await response.json()) as GitLabUser;
};

export const logout = (): void => {
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
  sessionStorage.removeItem(PKCE_STORAGE_KEY);
};
