import { exporters, type CitationMeta, type ExportFormat } from '../lib/exporters';
import { externalTargets } from '../lib/external-targets';

type ExportMeta = CitationMeta;

const showStatus = (root: HTMLElement, message: string): void => {
  const status = root.querySelector<HTMLElement>('[data-export-status]');

  if (!status) return;

  status.textContent = message;
  window.setTimeout(() => {
    status.textContent = '';
  }, 2200);
};

const getPrompt = (root: HTMLElement): string => root.querySelector<HTMLTextAreaElement>('[data-export-prompt]')?.value ?? '';

const getMeta = (root: HTMLElement): ExportMeta => {
  const raw = root.querySelector<HTMLScriptElement>('[data-export-meta]')?.textContent ?? '{}';
  return JSON.parse(raw) as ExportMeta;
};

const closeMenus = (root: HTMLElement): void => {
  for (const menu of root.querySelectorAll<HTMLElement>('[data-menu]')) {
    menu.classList.add('hidden');
  }

  for (const trigger of root.querySelectorAll<HTMLButtonElement>('[data-menu-trigger]')) {
    trigger.setAttribute('aria-expanded', 'false');
  }
};

const toggleMenu = (root: HTMLElement, id: string, trigger: HTMLButtonElement): void => {
  const menu = root.querySelector<HTMLElement>(`[data-menu="${id}"]`);

  if (!menu) return;

  const willOpen = menu.classList.contains('hidden');
  closeMenus(root);
  menu.classList.toggle('hidden', !willOpen);
  trigger.setAttribute('aria-expanded', String(willOpen));
};

const copyText = async (text: string): Promise<void> => {
  await navigator.clipboard.writeText(text);
};

const openBlankTarget = (url: string): void => {
  const targetUrl = new URL(url);
  targetUrl.search = '';
  window.open(targetUrl.toString(), '_blank', 'noopener,noreferrer');
};

const buildExport = (format: ExportFormat, prompt: string, meta: ExportMeta): string => {
  if (format === 'citation') {
    return exporters.citation(prompt, meta);
  }

  return exporters[format](prompt);
};

const initExportActions = (root: HTMLElement): void => {
  if (root.dataset.exportReady === 'true') return;
  root.dataset.exportReady = 'true';

  root.querySelector<HTMLButtonElement>('[data-export-primary]')?.addEventListener('click', async () => {
    await copyText(getPrompt(root));
    showStatus(root, 'Copied.');
  });

  for (const trigger of root.querySelectorAll<HTMLButtonElement>('[data-menu-trigger]')) {
    trigger.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleMenu(root, trigger.dataset.menuTrigger ?? '', trigger);
    });
  }

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-copy-format]')) {
    button.addEventListener('click', async () => {
      const format = button.dataset.copyFormat as ExportFormat;
      const exporter = exporters[format];

      if (!exporter) return;

      const output = buildExport(format, getPrompt(root), getMeta(root));
      await copyText(output);
      closeMenus(root);
      showStatus(root, `Copied ${button.textContent?.trim() ?? 'format'}.`);
    });
  }

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-open-target]')) {
    button.addEventListener('click', async () => {
      const target = externalTargets.find((entry) => entry.id === button.dataset.openTarget);

      if (!target) return;

      const prompt = getPrompt(root);
      const targetUrl = target.buildUrl(prompt);
      closeMenus(root);

      if (target.maxPromptLength && prompt.length > target.maxPromptLength) {
        await copyText(prompt);
        openBlankTarget(targetUrl);
        showStatus(root, 'Prompt too long for URL; copied to clipboard. Paste it in the chat.');
        return;
      }

      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      showStatus(root, `Opened ${target.label}.`);
    });
  }
};

const init = (): void => {
  for (const root of document.querySelectorAll<HTMLElement>('[data-export-actions]')) {
    initExportActions(root);
  }
};

document.addEventListener('click', (event) => {
  for (const root of document.querySelectorAll<HTMLElement>('[data-export-actions]')) {
    if (!root.contains(event.target as Node)) {
      closeMenus(root);
    }
  }
});

document.addEventListener('DOMContentLoaded', init);
document.addEventListener('astro:page-load', init);
