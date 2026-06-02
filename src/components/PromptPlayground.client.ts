import type { PromptExample, PromptVariable } from '../types/content';

interface PlaygroundData {
  itemId: string;
  body: string;
  variables: PromptVariable[];
  examples: PromptExample[];
}

type State = Record<string, string>;

const placeholderPattern = /\\?\{\{\s*([a-z][a-z0-9_]*)\s*\}\}/g;
const maxShareUrlLength = 4096;

const decodeState = (value: string): State | undefined => {
  try {
    const binary = window.atob(value);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as State) : undefined;
  } catch {
    return undefined;
  }
};

const encodeState = (state: State): string => {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return window.btoa(binary);
};

const getDefaultState = (variables: PromptVariable[]): State =>
  Object.fromEntries(variables.map((variable) => [variable.name, variable.default ?? '']));

const readStorage = (key: string): State | undefined => {
  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(key) ?? '');
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as State) : undefined;
  } catch {
    return undefined;
  }
};

const writeStorage = (key: string, state: State): void => {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(state));
  } catch {
    // Session persistence is optional.
  }
};

const showStatus = (root: HTMLElement, message: string): void => {
  const status = root.querySelector<HTMLElement>('[data-playground-status]');

  if (!status) {
    return;
  }

  status.textContent = message;
  window.setTimeout(() => {
    status.textContent = '';
  }, 1800);
};

const buildFilledOutput = (body: string, variables: PromptVariable[], state: State): string => {
  const variableByName = new Map(variables.map((variable) => [variable.name, variable]));

  return body.replace(placeholderPattern, (match: string, name: string) => {
    if (match.startsWith('\\')) {
      return match.slice(1);
    }

    const variable = variableByName.get(name);

    if (!variable) {
      return '';
    }

    return state[name] ?? '';
  });
};

const renderOutput = (root: HTMLElement, data: PlaygroundData, state: State): string => {
  const output = root.querySelector<HTMLElement>('[data-playground-output]');
  const variableByName = new Map(data.variables.map((variable) => [variable.name, variable]));
  let filled = '';
  let index = 0;

  if (!output) {
    return buildFilledOutput(data.body, data.variables, state);
  }

  output.textContent = '';

  for (const match of data.body.matchAll(placeholderPattern)) {
    const fullMatch = match[0];
    const name = match[1] ?? '';
    const start = match.index ?? 0;

    if (start > index) {
      const literal = data.body.slice(index, start);
      filled += literal;
      output.append(document.createTextNode(literal));
    }

    if (fullMatch.startsWith('\\')) {
      const literal = fullMatch.slice(1);
      filled += literal;
      output.append(document.createTextNode(literal));
      index = start + fullMatch.length;
      continue;
    }

    const variable = variableByName.get(name);
    const rawValue = variable ? (state[name] ?? '') : '';
    const shouldShowToken = Boolean(variable?.required && rawValue.trim() === '');
    const renderedValue = shouldShowToken ? `{{${name}}}` : rawValue;

    filled += rawValue;

    if (variable) {
      const token = document.createElement('span');
      token.className = `var-token${shouldShowToken ? ' is-empty' : ''}`;
      token.dataset.var = name;
      token.textContent = renderedValue;
      output.append(token);
    }

    index = start + fullMatch.length;
  }

  if (index < data.body.length) {
    const literal = data.body.slice(index);
    filled += literal;
    output.append(document.createTextNode(literal));
  }

  return filled;
};

const syncInputsFromState = (root: HTMLElement, data: PlaygroundData, state: State): void => {
  for (const variable of data.variables) {
    const input = root.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
      `[data-var-input="${variable.name}"]`
    );

    if (!input) {
      continue;
    }

    if (variable.type === 'select') {
      const allowedValues = new Set(variable.options ?? []);
      const currentValue = state[variable.name] ?? '';

      if (!allowedValues.has(currentValue)) {
        const fallback = variable.default && allowedValues.has(variable.default) ? variable.default : (variable.options?.[0] ?? '');
        console.warn(`Reset invalid select value for ${variable.name}.`);
        state[variable.name] = fallback;
      }
    }

    input.value = state[variable.name] ?? '';
  }
};

const getMissingRequired = (variables: PromptVariable[], state: State): PromptVariable[] =>
  variables.filter((variable) => variable.required && !state[variable.name]?.trim());

const syncValidation = (root: HTMLElement, data: PlaygroundData, state: State): void => {
  const missing = getMissingRequired(data.variables, state);
  const missingNames = new Set(missing.map((variable) => variable.name));
  const copyButton = root.querySelector<HTMLButtonElement>('[data-export-primary]');
  const copyMenuButton = root.querySelector<HTMLButtonElement>('[data-menu-trigger="copy"]');

  if (copyButton) {
    copyButton.disabled = missing.length > 0;
    copyButton.classList.toggle('opacity-50', missing.length > 0);
    copyButton.classList.toggle('cursor-not-allowed', missing.length > 0);
  }

  if (copyMenuButton) {
    copyMenuButton.disabled = missing.length > 0;
    copyMenuButton.classList.toggle('opacity-50', missing.length > 0);
    copyMenuButton.classList.toggle('cursor-not-allowed', missing.length > 0);
  }

  for (const group of root.querySelectorAll<HTMLElement>('[data-var-group]')) {
    group.classList.toggle('is-missing', missingNames.has(group.dataset.varGroup ?? ''));
  }
};

const setActiveVariable = (root: HTMLElement, name?: string): void => {
  for (const element of root.querySelectorAll<HTMLElement>('[data-var-group], .var-token')) {
    const elementName = element.dataset.varGroup ?? element.dataset.var;
    element.classList.toggle('is-active', Boolean(name && elementName === name));
  }
};

const initPlayground = (root: HTMLElement): void => {
  if (root.dataset.playgroundReady === 'true') {
    return;
  }

  root.dataset.playgroundReady = 'true';

  const dataElement = root.querySelector<HTMLScriptElement>('[data-playground-data]');

  if (!dataElement?.textContent) {
    return;
  }

  const data = JSON.parse(dataElement.textContent) as PlaygroundData;
  const storageKey = `promptHub:playground:${data.itemId}`;
  const url = new URL(window.location.href);
  const urlState = url.searchParams.get('vars');
  const fromUrl = urlState && window.location.href.length <= maxShareUrlLength ? decodeState(urlState) : undefined;
  const state: State = { ...getDefaultState(data.variables), ...(fromUrl ?? readStorage(storageKey) ?? {}) };
  let filledOutput = '';

  if (urlState && window.location.href.length > maxShareUrlLength) {
    showStatus(root, 'Shared URL is too long.');
  }

  const render = (): void => {
    syncInputsFromState(root, data, state);
    filledOutput = renderOutput(root, data, state);
    const exportPrompt = root.querySelector<HTMLTextAreaElement>('[data-export-prompt]');
    const filledOutputElement = root.querySelector<HTMLTextAreaElement>('[data-playground-filled-output]');
    if (exportPrompt) {
      exportPrompt.value = filledOutput;
    }
    if (filledOutputElement) {
      filledOutputElement.value = filledOutput;
    }
    syncValidation(root, data, state);
    writeStorage(storageKey, state);
  };

  for (const input of root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('[data-var-input]')) {
    input.addEventListener('input', () => {
      const name = input.dataset.varInput;
      if (!name) return;
      state[name] = input.value;
      render();
    });
    input.addEventListener('change', () => {
      const name = input.dataset.varInput;
      if (!name) return;
      state[name] = input.value;
      render();
    });
    input.addEventListener('mouseenter', () => setActiveVariable(root, input.dataset.varInput));
    input.addEventListener('mouseleave', () => setActiveVariable(root));
    input.addEventListener('focus', () => setActiveVariable(root, input.dataset.varInput));
    input.addEventListener('blur', () => setActiveVariable(root));
  }

  root.addEventListener('mouseover', (event) => {
    const target = event.target;
    if (target instanceof HTMLElement && target.classList.contains('var-token')) {
      setActiveVariable(root, target.dataset.var);
    }
  });
  root.addEventListener('mouseout', (event) => {
    const target = event.target;
    if (target instanceof HTMLElement && target.classList.contains('var-token')) {
      setActiveVariable(root);
    }
  });

  root.querySelector<HTMLButtonElement>('[data-playground-shuffle]')?.addEventListener('click', () => {
    if (data.examples.length === 0) {
      return;
    }

    const example = data.examples[Math.floor(Math.random() * data.examples.length)];

    if (!example) {
      return;
    }

    for (const [name, value] of Object.entries(example.values)) {
      state[name] = value;
    }

    render();
    showStatus(root, `Loaded example: ${example.label}`);
  });

  root.querySelector<HTMLButtonElement>('[data-playground-reset]')?.addEventListener('click', () => {
    const defaults = getDefaultState(data.variables);
    for (const key of Object.keys(state)) {
      delete state[key];
    }
    Object.assign(state, defaults);
    render();
    showStatus(root, 'Defaults restored.');
  });

  root.querySelector<HTMLButtonElement>('[data-playground-share]')?.addEventListener('click', async () => {
    const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.set('vars', encodeState(state));

    if (shareUrl.toString().length > maxShareUrlLength) {
      showStatus(root, 'Shared URL is too long.');
      return;
    }

    await navigator.clipboard.writeText(shareUrl.toString());
    showStatus(root, 'Share URL copied.');
  });

  render();
};

const init = (): void => {
  for (const root of document.querySelectorAll<HTMLElement>('[data-prompt-playground]')) {
    initPlayground(root);
  }
};

document.addEventListener('DOMContentLoaded', init);
document.addEventListener('astro:page-load', init);
