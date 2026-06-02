export const GITLAB_BASE_URL = import.meta.env.PUBLIC_GITLAB_BASE_URL?.replace(/\/$/, '') ?? '';
export const GITLAB_PROJECT_ID = import.meta.env.PUBLIC_GITLAB_PROJECT_ID ?? '';
export const GITLAB_PROJECT_PATH = import.meta.env.PUBLIC_GITLAB_PROJECT_PATH?.replace(/^\/+|\/+$/g, '') ?? '';
export const GITLAB_CLIENT_ID = import.meta.env.PUBLIC_GITLAB_CLIENT_ID ?? '';
export const GITLAB_REDIRECT_URI = import.meta.env.PUBLIC_GITLAB_REDIRECT_URI ?? '';
export const DEFAULT_TARGET_BRANCH = 'main';

export interface GitLabPublicConfig {
  baseUrl: string;
  projectId: string;
  projectPath: string;
  clientId: string;
  redirectUri: string;
  defaultTargetBranch: string;
}

export const gitLabConfig: GitLabPublicConfig = {
  baseUrl: GITLAB_BASE_URL,
  projectId: GITLAB_PROJECT_ID,
  projectPath: GITLAB_PROJECT_PATH,
  clientId: GITLAB_CLIENT_ID,
  redirectUri: GITLAB_REDIRECT_URI,
  defaultTargetBranch: DEFAULT_TARGET_BRANCH
};

export const isGitLabAuthConfigured = (): boolean =>
  Boolean(GITLAB_BASE_URL && GITLAB_CLIENT_ID && GITLAB_REDIRECT_URI);

export const isGitLabProjectConfigured = (): boolean => Boolean(GITLAB_BASE_URL && GITLAB_PROJECT_ID);

export const isGitLabProjectPathConfigured = (): boolean => Boolean(GITLAB_BASE_URL && GITLAB_PROJECT_PATH);
