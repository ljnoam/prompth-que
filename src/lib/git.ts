import activityRaw from '../generated/activity.json';
import authorsRaw from '../generated/authors.json';
import gitHistoryRaw from '../generated/git-history.json';

import type { ActivityEntry, Author, FileHistory } from '../types/git';

const gitHistory = gitHistoryRaw as FileHistory[];
const authors = authorsRaw as Author[];
const activity = activityRaw as ActivityEntry[];

export const getFileHistory = (contentId: string): FileHistory | undefined =>
  gitHistory.find((file) => file.contentId === contentId);

export const getAllFileHistories = (): FileHistory[] => gitHistory;

export const getAllAuthors = (): Author[] => authors.filter((author) => author.username !== 'bot');

export const getAuthorByUsername = (username: string): Author | undefined =>
  authors.find((author) => author.username === username);

export const getActivity = (limit = 50): ActivityEntry[] => activity.slice(0, limit);

export const getActivityForAuthor = (username: string, limit = 50): ActivityEntry[] =>
  activity.filter((entry) => entry.authorUsername === username).slice(0, limit);
