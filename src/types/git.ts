export interface Commit {
  sha: string;
  shortSha: string;
  authorName: string;
  authorEmail: string;
  authorUsername: string;
  date: string;
  subject: string;
  files: string[];
}

export interface FileHistoryCommit {
  sha: string;
  shortSha: string;
  authorUsername: string;
  authorName: string;
  date: string;
  subject: string;
  insertions: number;
  deletions: number;
  version?: string;
}

export interface FileHistory {
  path: string;
  contentId: string;
  contentType: 'prompt' | 'rule' | 'skill' | 'role' | 'collection';
  commits: FileHistoryCommit[];
  createdAt: string;
  updatedAt: string;
  deleted?: boolean;
}

export interface Author {
  username: string;
  displayName: string;
  email: string;
  avatarHash: string;
  avatarUrl?: string;
  firstCommit: string;
  lastCommit: string;
  commitCount: number;
  contributionsByDay: Record<string, number>;
  contentIds: string[];
  contentByType: Record<string, number>;
  badges?: string[];
}

export interface ActivityEntry extends Commit {
  contentIds: string[];
}

export interface DiffEntry {
  sha: string;
  fromSha: string | null;
  unifiedDiff: string;
  insertions: number;
  deletions: number;
  tooLarge?: boolean;
}

export interface DiffFile {
  contentId: string;
  diffs: DiffEntry[];
}
