import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import type { ActivityEntry, Author, Commit, DiffFile, FileHistory, FileHistoryCommit } from '../src/types/git';

type ContentType = FileHistory['contentType'];

interface ContentMeta {
  path: string;
  contentId: string;
  contentType: ContentType;
  author?: string;
  deleted?: boolean;
}

interface CommitMeta {
  sha: string;
  shortSha: string;
  authorName: string;
  authorEmail: string;
  authorUsername: string;
  date: string;
  subject: string;
}

interface AvatarResponse {
  avatar_url?: string;
}

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const contentRoot = join(projectRoot, 'content');
const outputDirectory = join(projectRoot, 'src', 'generated');
const diffOutputDirectory = join(outputDirectory, 'diffs');
const emptyOutput = '[]\n';
const subjectLimit = 200;
const diffSizeLimit = 50 * 1024;

const outputFiles = {
  history: join(outputDirectory, 'git-history.json'),
  authors: join(outputDirectory, 'authors.json'),
  activity: join(outputDirectory, 'activity.json'),
  avatars: join(outputDirectory, 'avatars.json')
};

const runGit = (command: string): string => execSync(command, { cwd: projectRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const writeJson = (filePath: string, data: unknown): void => {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`);
};

const writeEmptyOutputs = (): void => {
  mkdirSync(outputDirectory, { recursive: true });
  rmSync(diffOutputDirectory, { recursive: true, force: true });
  mkdirSync(diffOutputDirectory, { recursive: true });
  writeFileSync(outputFiles.history, emptyOutput);
  writeFileSync(outputFiles.authors, emptyOutput);
  writeFileSync(outputFiles.activity, emptyOutput);
  writeFileSync(outputFiles.avatars, '{}\n');
};

const normalizePath = (path: string): string => path.replace(/\\/g, '/');

const sanitizeSubject = (subject: string): string => subject.replace(/\s+/g, ' ').trim().slice(0, subjectLimit);

const isBotEmail = (email: string): boolean => {
  const clean = email.toLowerCase();
  return clean.includes('noreply') || clean.includes('bot@') || clean.startsWith('ci-') || clean.includes('gitlab-ci');
};

const usernameFromIdentity = (name: string, email: string, knownAuthors: Set<string>): string => {
  if (isBotEmail(email)) {
    return 'bot';
  }

  const haystack = `${name} ${email}`.toLowerCase();
  const matchingAuthor = [...knownAuthors].find((author) => haystack.includes(author.toLowerCase()));

  if (matchingAuthor) {
    return matchingAuthor.toLowerCase();
  }

  const localPart = email.split('@')[0] || name;
  return localPart
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'unknown';
};

const contentTypeFromPath = (path: string, frontmatterType: unknown): ContentType | undefined => {
  if (path.startsWith('content/prompts/')) return 'prompt';
  if (path.startsWith('content/rules/')) return 'rule';
  if (path.startsWith('content/skills/')) return 'skill';
  if (path.startsWith('content/roles/')) return 'role';
  if (path.startsWith('content/collections/')) return 'collection';

  return typeof frontmatterType === 'string' ? (frontmatterType as ContentType) : undefined;
};

const readContentFiles = (directory: string): string[] => {
  const entries = readdirSync(directory, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const absolutePath = join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...readContentFiles(absolutePath));
      continue;
    }

    if (entry.isFile() && (entry.name.endsWith('.md') || entry.name.endsWith('.mdx'))) {
      files.push(normalizePath(relative(projectRoot, absolutePath)));
    }
  }

  return files.sort();
};

const readFrontmatter = (filePath: string): Record<string, unknown> | undefined => {
  const absolutePath = join(projectRoot, filePath);
  try {
    return matter(readFileSync(absolutePath, 'utf8')).data;
  } catch {
    return undefined;
  }
};

const readHistoricalFrontmatter = (sha: string, filePath: string): Record<string, unknown> | undefined => {
  try {
    return matter(runGit(`git show ${sha}^:"${filePath}"`)).data;
  } catch {
    return undefined;
  }
};

const collectContentMeta = (): Map<string, ContentMeta> => {
  const entries = new Map<string, ContentMeta>();

  for (const filePath of readContentFiles(contentRoot)) {
    const frontmatter = readFrontmatter(filePath);
    const contentId = frontmatter?.id;
    const contentType = contentTypeFromPath(filePath, frontmatter?.type);

    if (typeof contentId !== 'string' || !contentType) {
      console.warn(`Skipping ${filePath}: missing frontmatter id or content type.`);
      continue;
    }

    entries.set(filePath, {
      path: filePath,
      contentId,
      contentType,
      author: typeof frontmatter?.author === 'string' ? frontmatter.author : undefined
    });
  }

  try {
    const deletedOutput = runGit('git log --diff-filter=D --pretty=format:"COMMIT %H" --name-only -- content/');
    let currentSha = '';

    for (const rawLine of deletedOutput.split(/\r?\n/)) {
      const line = rawLine.trim();

      if (!line) {
        continue;
      }

      if (line.startsWith('COMMIT ')) {
        currentSha = line.slice('COMMIT '.length);
        continue;
      }

      const filePath = normalizePath(line);

      if (entries.has(filePath) || (!filePath.endsWith('.md') && !filePath.endsWith('.mdx'))) {
        continue;
      }

      const frontmatter = currentSha ? readHistoricalFrontmatter(currentSha, filePath) : undefined;
      const contentId = frontmatter?.id;
      const contentType = contentTypeFromPath(filePath, frontmatter?.type);

      if (typeof contentId !== 'string' || !contentType) {
        continue;
      }

      entries.set(filePath, {
        path: filePath,
        contentId,
        contentType,
        author: typeof frontmatter?.author === 'string' ? frontmatter.author : undefined,
        deleted: true
      });
    }
  } catch {
    // Deleted historical files are best-effort only.
  }

  return entries;
};

const parseCommitHeader = (line: string, knownAuthors: Set<string>): CommitMeta | undefined => {
  const [sha, authorName, authorEmail, date, ...subjectParts] = line.split('\t');

  if (!sha || !authorName || !authorEmail || !date) {
    return undefined;
  }

  return {
    sha,
    shortSha: sha.slice(0, 8),
    authorName,
    authorEmail,
    authorUsername: usernameFromIdentity(authorName, authorEmail, knownAuthors),
    date,
    subject: sanitizeSubject(subjectParts.join('\t'))
  };
};

const parseActivity = (knownAuthors: Set<string>, contentMetaByPath: Map<string, ContentMeta>): ActivityEntry[] => {
  const output = runGit('git log --reverse --pretty=format:"%H%x09%an%x09%ae%x09%aI%x09%s" --name-only -- content/');
  const entries: ActivityEntry[] = [];
  let current: Commit | undefined;

  const flush = (): void => {
    if (!current || current.files.length === 0) {
      return;
    }

    const contentIds = current.files.flatMap((filePath) => {
      const meta = contentMetaByPath.get(filePath);
      return meta ? [meta.contentId] : [];
    });

    entries.push({ ...current, contentIds: [...new Set(contentIds)] });
  };

  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line) {
      continue;
    }

    const header = parseCommitHeader(line, knownAuthors);

    if (header) {
      flush();
      current = { ...header, files: [] };
      continue;
    }

    if (current && line.startsWith('content/')) {
      current.files.push(normalizePath(line));
    }
  }

  flush();
  return entries.reverse();
};

const parseFileStats = (
  filePath: string,
  knownAuthors: Set<string>,
  contentMetaByPath: Map<string, ContentMeta>
): FileHistoryCommit[] => {
  const metaOutput = runGit(`git log --follow --pretty=format:"%H%x09%an%x09%ae%x09%aI%x09%s" -- "${filePath}"`);
  const statsOutput = runGit(`git log --follow --numstat --pretty=format:"COMMIT %H" -- "${filePath}"`);
  const commitMetaBySha = new Map<string, CommitMeta>();

  for (const line of metaOutput.split(/\r?\n/)) {
    const meta = parseCommitHeader(line.trim(), knownAuthors);

    if (meta) {
      commitMetaBySha.set(meta.sha, meta);
    }
  }

  const statsBySha = new Map<string, { insertions: number; deletions: number }>();
  let currentSha = '';

  for (const rawLine of statsOutput.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line) {
      continue;
    }

    if (line.startsWith('COMMIT ')) {
      currentSha = line.slice('COMMIT '.length);
      statsBySha.set(currentSha, { insertions: 0, deletions: 0 });
      continue;
    }

    const [insertionsRaw, deletionsRaw, changedPath] = line.split('\t');

    if (!currentSha || !changedPath?.startsWith('content/')) {
      continue;
    }

    const stats = statsBySha.get(currentSha) ?? { insertions: 0, deletions: 0 };
    stats.insertions += Number(insertionsRaw) || 0;
    stats.deletions += Number(deletionsRaw) || 0;
    statsBySha.set(currentSha, stats);
  }

  return [...commitMetaBySha.values()]
    .map((meta): FileHistoryCommit => {
      const stats = statsBySha.get(meta.sha) ?? { insertions: 0, deletions: 0 };
      const contentMeta = contentMetaByPath.get(filePath);
      const authorUsername =
        contentMeta?.author && `${meta.authorName} ${meta.authorEmail}`.toLowerCase().includes(contentMeta.author.toLowerCase())
          ? contentMeta.author.toLowerCase()
          : meta.authorUsername;

      return {
        sha: meta.sha,
        shortSha: meta.shortSha,
        authorUsername,
        authorName: meta.authorName,
        date: meta.date,
        subject: meta.subject,
        insertions: stats.insertions,
        deletions: stats.deletions
      };
    })
    .reverse();
};

const getHistoricalVersion = (sha: string, filePath: string): string | undefined => {
  try {
    const content = runGit(`git show ${sha}:"${filePath}"`);
    const version = matter(content).data.version;
    return typeof version === 'string' ? version : undefined;
  } catch {
    return undefined;
  }
};

const addVersionBadges = (filePath: string, commits: FileHistoryCommit[]): FileHistoryCommit[] => {
  let previousVersion: string | undefined;

  return commits.map((commit) => {
    const version = getHistoricalVersion(commit.sha, filePath);
    const shouldShowVersion = !!version && version !== previousVersion;
    previousVersion = version ?? previousVersion;

    return shouldShowVersion ? { ...commit, version } : commit;
  });
};

const buildFileHistories = (knownAuthors: Set<string>, contentMetaByPath: Map<string, ContentMeta>): FileHistory[] =>
  [...contentMetaByPath.values()].map((meta) => {
    const commits = parseFileStats(meta.path, knownAuthors, contentMetaByPath);
    const sorted = addVersionBadges(meta.path, [...commits].sort((first, second) => first.date.localeCompare(second.date)));

    return {
      path: meta.path,
      contentId: meta.contentId,
      contentType: meta.contentType,
      commits: sorted,
      createdAt: sorted[0]?.date ?? '',
      updatedAt: sorted.at(-1)?.date ?? '',
      ...(meta.deleted ? { deleted: true } : {})
    };
  });

const getParentSha = (sha: string, filePath: string): string | null => {
  try {
    const output = runGit(`git rev-list --parents -n 1 ${sha} -- "${filePath}"`).trim();
    const [, parent] = output.split(/\s+/);
    return parent ?? null;
  } catch {
    return null;
  }
};

const getUnifiedDiff = (sha: string, fromSha: string | null, filePath: string): string => {
  if (fromSha) {
    return runGit(`git diff --unified=3 ${fromSha} ${sha} -- "${filePath}"`);
  }

  return runGit(`git show --format= --unified=3 ${sha} -- "${filePath}"`);
};

const buildDiffFiles = (fileHistories: FileHistory[]): DiffFile[] =>
  fileHistories.map((history) => ({
    contentId: history.contentId,
    diffs: history.commits.map((commit) => {
      const fromSha = getParentSha(commit.sha, history.path);
      let unifiedDiff = '';
      let tooLarge = false;

      try {
        unifiedDiff = getUnifiedDiff(commit.sha, fromSha, history.path);
      } catch {
        unifiedDiff = 'Diff unavailable for this commit.';
      }

      if (Buffer.byteLength(unifiedDiff, 'utf8') > diffSizeLimit) {
        tooLarge = true;
        unifiedDiff = 'Diff too large, view on GitLab.';
      }

      return {
        sha: commit.sha,
        fromSha,
        unifiedDiff,
        insertions: commit.insertions,
        deletions: commit.deletions,
        ...(tooLarge ? { tooLarge } : {})
      };
    })
  }));

const avatarHash = (email: string): string => createHash('md5').update(email.trim().toLowerCase()).digest('hex');

const computeBadges = (author: Author): string[] => {
  const badges: string[] = [];

  if (author.commitCount >= 1) badges.push('first-contribution');
  if (author.contentIds.length >= 10) badges.push('ten-prompts');
  if (Object.keys(author.contentByType).length >= 3) badges.push('polymath');
  if ((author.contentByType.collection ?? 0) >= 1) badges.push('curator');

  const ageMs = Date.now() - new Date(author.firstCommit).getTime();
  if (ageMs > 1000 * 60 * 60 * 24 * 180) badges.push('veteran');

  return badges;
};

const buildAuthors = (
  activity: ActivityEntry[],
  fileHistories: FileHistory[],
  avatarUrlsByEmail: Record<string, string>
): Author[] => {
  const authors = new Map<string, Author>();
  const contentById = new Map(fileHistories.map((history) => [history.contentId, history]));

  for (const entry of [...activity].reverse()) {
    if (entry.authorUsername === 'bot') {
      continue;
    }

    const existing = authors.get(entry.authorUsername);
    const day = entry.date.slice(0, 10);
    const contentIds = [...new Set(entry.contentIds)];

    if (!existing) {
      authors.set(entry.authorUsername, {
        username: entry.authorUsername,
        displayName: entry.authorName,
        email: entry.authorEmail,
        avatarHash: avatarHash(entry.authorEmail),
        avatarUrl: avatarUrlsByEmail[entry.authorEmail],
        firstCommit: entry.date,
        lastCommit: entry.date,
        commitCount: 1,
        contributionsByDay: { [day]: 1 },
        contentIds,
        contentByType: contentIds.reduce<Record<string, number>>((accumulator, contentId) => {
          const type = contentById.get(contentId)?.contentType;
          if (type) accumulator[type] = (accumulator[type] ?? 0) + 1;
          return accumulator;
        }, {})
      });
      continue;
    }

    existing.firstCommit = existing.firstCommit < entry.date ? existing.firstCommit : entry.date;
    existing.lastCommit = existing.lastCommit > entry.date ? existing.lastCommit : entry.date;
    existing.commitCount += 1;
    existing.contributionsByDay[day] = (existing.contributionsByDay[day] ?? 0) + 1;
    existing.contentIds = [...new Set([...existing.contentIds, ...contentIds])];

    for (const contentId of contentIds) {
      const type = contentById.get(contentId)?.contentType;
      if (type) {
        existing.contentByType[type] = (existing.contentByType[type] ?? 0) + 1;
      }
    }
  }

  return [...authors.values()]
    .map((author) => ({ ...author, badges: computeBadges(author) }))
    .sort((first, second) => second.commitCount - first.commitCount);
};

const fetchAvatars = async (emails: string[]): Promise<Record<string, string>> => {
  const result: Record<string, string> = {};
  const baseUrl = (process.env.PUBLIC_GITLAB_BASE_URL || 'https://gitlab.com').replace(/\/$/, '');

  for (const email of emails) {
    if (!email || isBotEmail(email)) {
      continue;
    }

    try {
      const response = await fetch(`${baseUrl}/api/v4/avatar?email=${encodeURIComponent(email)}`, {
        signal: AbortSignal.timeout(2500)
      });

      if (!response.ok) {
        continue;
      }

      const data = (await response.json()) as AvatarResponse;

      if (data.avatar_url) {
        result[email] = data.avatar_url;
      }
    } catch {
      console.warn(`Avatar lookup skipped for ${email}.`);
    }
  }

  return result;
};

const main = async (): Promise<void> => {
  mkdirSync(outputDirectory, { recursive: true });
  rmSync(diffOutputDirectory, { recursive: true, force: true });
  mkdirSync(diffOutputDirectory, { recursive: true });

  try {
    runGit('git rev-parse --is-inside-work-tree');
  } catch {
    console.warn('Git is unavailable; writing empty generated git data.');
    writeEmptyOutputs();
    return;
  }

  try {
    const contentMetaByPath = collectContentMeta();
    const knownAuthors = new Set([...contentMetaByPath.values()].flatMap((meta) => (meta.author ? [meta.author] : [])));
    const activity = parseActivity(knownAuthors, contentMetaByPath);
    const fileHistories = buildFileHistories(knownAuthors, contentMetaByPath);
    const diffFiles = buildDiffFiles(fileHistories);
    const emails = [...new Set(activity.map((entry) => entry.authorEmail))];
    const avatarUrlsByEmail = await fetchAvatars(emails);
    const authors = buildAuthors(activity, fileHistories, avatarUrlsByEmail);

    writeJson(outputFiles.history, fileHistories);
    writeJson(outputFiles.activity, activity);
    writeJson(outputFiles.authors, authors);
    writeJson(outputFiles.avatars, avatarUrlsByEmail);
    for (const diffFile of diffFiles) {
      writeJson(join(diffOutputDirectory, `${diffFile.contentId}.json`), diffFile);
    }

    console.log(`Generated git data for ${fileHistories.length} content files and ${authors.length} author${authors.length === 1 ? '' : 's'}.`);
  } catch (error) {
    console.warn(`Git data generation failed; writing empty generated git data. ${error instanceof Error ? error.message : String(error)}`);
    writeEmptyOutputs();
  }
};

await main();
