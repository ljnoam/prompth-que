import { GITLAB_BASE_URL, GITLAB_PROJECT_PATH } from './config';
import { withBase } from './url';

export interface PaletteDataItem {
  id: string;
  href: string;
  title: string;
  summary: string;
  type: string;
  sourcePath?: string;
}

export interface PaletteEntry {
  id: string;
  kind: 'item' | 'action' | 'navigation' | 'author';
  title: string;
  subtitle?: string;
  icon?: string;
  keywords?: string[];
  shortcut?: string;
  run: () => void | Promise<void>;
}

declare global {
  interface Window {
    __promptHubData?: {
      items: PaletteDataItem[];
    };
  }
}

const navigate = (href: string): void => {
  window.location.href = href;
};

const currentItem = (): PaletteDataItem | undefined => {
  const historyElement = document.querySelector<HTMLScriptElement>('#view-history-item');

  if (historyElement?.textContent) {
    try {
      const item = JSON.parse(historyElement.textContent) as PaletteDataItem;
      return item.id ? item : undefined;
    } catch {
      return undefined;
    }
  }

  return undefined;
};

const currentPromptText = (): string => {
  const exportPrompt = document.querySelector<HTMLTextAreaElement>('[data-export-prompt]');
  if (exportPrompt?.value) return exportPrompt.value;

  const playgroundOutput = document.querySelector<HTMLElement>('[data-playground-output]');
  if (playgroundOutput?.textContent) return playgroundOutput.textContent;

  const raw = document.querySelector<HTMLScriptElement>('#item-content');
  if (raw?.textContent) {
    try {
      return JSON.parse(raw.textContent) as string;
    } catch {
      return raw.textContent;
    }
  }

  return '';
};

export const globalActions = (): PaletteEntry[] => [
  {
    id: 'random-prompt',
    kind: 'action',
    title: 'Random prompt',
    icon: 'R',
    keywords: ['surprise', 'lucky'],
    shortcut: 'r',
    run: () => {
      const prompts = window.__promptHubData?.items.filter((item) => item.type === 'prompt') ?? [];
      const random = prompts[Math.floor(Math.random() * prompts.length)];
      if (random) navigate(random.href || withBase(`/items/${random.id}/`));
    }
  },
  {
    id: 'toggle-compact',
    kind: 'action',
    title: 'Toggle compact view',
    icon: '<>',
    keywords: ['density', 'layout'],
    run: () => {
      const compact = localStorage.getItem('promptHub:compact') === 'true';
      localStorage.setItem('promptHub:compact', String(!compact));
      window.dispatchEvent(new Event('compact-changed'));
    }
  },
  {
    id: 'show-shortcuts',
    kind: 'action',
    title: 'Show keyboard shortcuts',
    icon: '?',
    shortcut: '?',
    keywords: ['help', 'keyboard'],
    run: () => window.dispatchEvent(new Event('open-shortcuts'))
  }
];

export const itemPageActions = (): PaletteEntry[] => {
  const item = currentItem();

  if (!item) {
    return [];
  }

  const actions: PaletteEntry[] = [
    {
      id: 'copy-current-prompt',
      kind: 'action',
      title: 'Copy current prompt',
      icon: 'C',
      shortcut: 'c',
      keywords: ['clipboard', 'copy'],
      run: async () => {
        const text = currentPromptText();
        if (text) await navigator.clipboard.writeText(text);
      }
    }
  ];

  if (GITLAB_BASE_URL && GITLAB_PROJECT_PATH && item.sourcePath) {
    actions.push({
      id: 'open-in-gitlab',
      kind: 'action',
      title: 'Open in GitLab',
      icon: 'GL',
      keywords: ['source', 'repository'],
      run: () => {
        const url = `${GITLAB_BASE_URL}/${GITLAB_PROJECT_PATH}/-/blob/main/${item.sourcePath}`;
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    });
  }

  return actions;
};
