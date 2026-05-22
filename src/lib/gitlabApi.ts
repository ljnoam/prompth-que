import { DEFAULT_TARGET_BRANCH, GITLAB_BASE_URL, GITLAB_PROJECT_ID, isGitLabProjectConfigured } from './config';
import { getAccessToken } from './gitlabAuth';

export interface GitLabProjectConfig {
  baseUrl: string;
  projectId: string;
  defaultTargetBranch: string;
}

export interface GitLabProjectInfo {
  id: number;
  name: string;
  path_with_namespace: string;
  web_url: string;
  default_branch: string;
}

export interface GitLabBranch {
  name: string;
  web_url?: string;
}

export interface GitLabFileCommitResult {
  file_path: string;
  branch: string;
}

export interface GitLabMergeRequest {
  id: number;
  iid: number;
  title: string;
  web_url: string;
  source_branch: string;
  target_branch: string;
}

const getGitLabProjectConfig = (): GitLabProjectConfig => {
  if (!isGitLabProjectConfigured()) {
    throw new Error('GitLab project is not configured.');
  }

  return {
    baseUrl: GITLAB_BASE_URL,
    projectId: GITLAB_PROJECT_ID,
    defaultTargetBranch: DEFAULT_TARGET_BRANCH
  };
};

const encodeProjectId = (projectId: string): string => encodeURIComponent(projectId);
const encodeFilePath = (filePath: string): string => encodeURIComponent(filePath);

const getAuthHeaders = (): HeadersInit => {
  const token = getAccessToken();

  if (!token) {
    throw new Error('You must sign in with GitLab before submitting.');
  }

  return {
    Authorization: `Bearer ${token}`
  };
};

const parseGitLabError = async (response: Response): Promise<string> => {
  const fallback = `GitLab API request failed with status ${response.status}.`;

  try {
    const body = (await response.json()) as { message?: unknown; error_description?: string; error?: string };

    if (typeof body.error_description === 'string') {
      return body.error_description;
    }

    if (typeof body.error === 'string') {
      return body.error;
    }

    if (typeof body.message === 'string') {
      return body.message;
    }

    if (body.message && typeof body.message === 'object') {
      return Object.entries(body.message)
        .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`)
        .join('; ');
    }
  } catch {
    return fallback;
  }

  return fallback;
};

const gitLabFetch = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const config = getGitLabProjectConfig();
  const response = await fetch(`${config.baseUrl}/api/v4${path}`, {
    ...init,
    headers: {
      ...getAuthHeaders(),
      ...init.headers
    }
  });

  if (!response.ok) {
    throw new Error(await parseGitLabError(response));
  }

  return (await response.json()) as T;
};

export const getProjectInfo = async (): Promise<GitLabProjectInfo> => {
  const config = getGitLabProjectConfig();
  return gitLabFetch<GitLabProjectInfo>(`/projects/${encodeProjectId(config.projectId)}`);
};

export const createBranch = async (branchName: string, sourceBranch = DEFAULT_TARGET_BRANCH): Promise<GitLabBranch> => {
  const config = getGitLabProjectConfig();
  const body = new URLSearchParams({
    branch: branchName,
    ref: sourceBranch
  });

  return gitLabFetch<GitLabBranch>(`/projects/${encodeProjectId(config.projectId)}/repository/branches`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body
  });
};

export const fileExists = async (path: string, branch = DEFAULT_TARGET_BRANCH): Promise<boolean> => {
  const config = getGitLabProjectConfig();
  const response = await fetch(
    `${config.baseUrl}/api/v4/projects/${encodeProjectId(config.projectId)}/repository/files/${encodeFilePath(path)}?ref=${encodeURIComponent(branch)}`,
    {
      method: 'HEAD',
      headers: getAuthHeaders()
    }
  );

  if (response.status === 404) {
    return false;
  }

  if (!response.ok) {
    throw new Error(await parseGitLabError(response));
  }

  return true;
};

export const createFile = async (
  path: string,
  content: string,
  branch: string,
  commitMessage: string
): Promise<GitLabFileCommitResult> => {
  const config = getGitLabProjectConfig();

  return gitLabFetch<GitLabFileCommitResult>(
    `/projects/${encodeProjectId(config.projectId)}/repository/files/${encodeFilePath(path)}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        branch,
        content,
        commit_message: commitMessage
      })
    }
  );
};

export const updateFile = async (
  path: string,
  content: string,
  branch: string,
  commitMessage: string
): Promise<GitLabFileCommitResult> => {
  const config = getGitLabProjectConfig();

  return gitLabFetch<GitLabFileCommitResult>(
    `/projects/${encodeProjectId(config.projectId)}/repository/files/${encodeFilePath(path)}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        branch,
        content,
        commit_message: commitMessage
      })
    }
  );
};

export const createMergeRequest = async (
  sourceBranch: string,
  targetBranch: string,
  title: string,
  description: string
): Promise<GitLabMergeRequest> => {
  const config = getGitLabProjectConfig();

  return gitLabFetch<GitLabMergeRequest>(`/projects/${encodeProjectId(config.projectId)}/merge_requests`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      source_branch: sourceBranch,
      target_branch: targetBranch,
      title,
      description,
      remove_source_branch: true
    })
  });
};
