import type { DiffFile } from '../types/git';

const diffCache = new WeakMap<HTMLElement, Promise<DiffFile>>();

const loadDiffFile = (root: HTMLElement): Promise<DiffFile> => {
  const cached = diffCache.get(root);

  if (cached) {
    return cached;
  }

  const url = root.dataset.diffUrl ?? '';
  const request = fetch(url).then(async (response) => {
    if (!response.ok) {
      throw new Error(`Unable to load diff data from ${url}`);
    }

    return (await response.json()) as DiffFile;
  });

  diffCache.set(root, request);
  return request;
};

const classForLine = (line: string): string => {
  if (line.startsWith('+++') || line.startsWith('---')) {
    return 'text-ink-500';
  }

  if (line.startsWith('+')) {
    return 'bg-emerald-500/10 text-emerald-200';
  }

  if (line.startsWith('-')) {
    return 'bg-rose-500/10 text-rose-200';
  }

  if (line.startsWith('@@')) {
    return 'bg-brand-muted text-brand';
  }

  return 'text-ink-700';
};

const renderUnifiedDiff = (diff: string): HTMLElement => {
  const container = document.createElement('div');
  container.className = 'max-h-[32rem] overflow-auto p-3 font-mono text-xs leading-5';

  for (const line of diff.split('\n')) {
    const row = document.createElement('div');
    row.className = `whitespace-pre px-2 ${classForLine(line)}`;
    row.textContent = line || ' ';
    container.append(row);
  }

  return container;
};

const renderTooLarge = (commitUrl: string): HTMLElement => {
  const container = document.createElement('div');
  container.className = 'p-4 text-sm leading-6 text-ink-700';

  if (commitUrl) {
    const link = document.createElement('a');
    link.className = 'font-semibold text-brand underline-offset-4 hover:underline';
    link.href = commitUrl;
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.textContent = 'Diff too large, view on GitLab.';
    container.append(link);
  } else {
    container.textContent = 'Diff too large.';
  }

  return container;
};

const setPanelContent = async (root: HTMLElement, button: HTMLButtonElement, panel: HTMLElement): Promise<void> => {
  if (panel.dataset.loaded === 'true') {
    return;
  }

  panel.textContent = 'Loading diff...';
  panel.className = panel.className.replace('text-ink-700', '').trim();

  try {
    const diffFile = await loadDiffFile(root);
    const diff = diffFile.diffs.find((entry) => entry.sha === button.dataset.historyToggle);
    panel.textContent = '';

    if (!diff) {
      panel.append(renderUnifiedDiff('Diff unavailable for this commit.'));
    } else if (diff.tooLarge) {
      panel.append(renderTooLarge(button.dataset.commitUrl ?? ''));
    } else {
      panel.append(renderUnifiedDiff(diff.unifiedDiff));
    }

    panel.dataset.loaded = 'true';
  } catch {
    panel.textContent = '';
    panel.append(renderUnifiedDiff('Diff unavailable for this commit.'));
  }
};

const initHistory = (root: HTMLElement): void => {
  if (root.dataset.historyReady === 'true') {
    return;
  }

  root.dataset.historyReady = 'true';

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-history-toggle]')) {
    button.addEventListener('click', async () => {
      const sha = button.dataset.historyToggle;
      const panel = sha ? root.querySelector<HTMLElement>(`[data-history-panel="${sha}"]`) : null;

      if (!panel) {
        return;
      }

      const willOpen = panel.hidden;
      panel.hidden = !willOpen;
      panel.classList.toggle('hidden', !willOpen);
      button.setAttribute('aria-expanded', String(willOpen));
      button.textContent = willOpen ? 'Hide diff' : 'Show diff';

      if (willOpen) {
        await setPanelContent(root, button, panel);
      }
    });
  }
};

const init = (): void => {
  for (const root of document.querySelectorAll<HTMLElement>('[data-history-root]')) {
    initHistory(root);
  }
};

document.addEventListener('DOMContentLoaded', init);
document.addEventListener('astro:page-load', init);
