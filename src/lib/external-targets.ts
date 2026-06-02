export interface ExternalTarget {
  id: string;
  label: string;
  icon: string;
  buildUrl: (prompt: string) => string;
  maxPromptLength?: number;
}

export const externalTargets: ExternalTarget[] = [
  {
    id: 'claude',
    label: 'Claude',
    icon: '/icons/claude.svg',
    buildUrl: (prompt) => `https://claude.ai/new?q=${encodeURIComponent(prompt)}`,
    maxPromptLength: 8000
  },
  {
    id: 'chatgpt',
    label: 'ChatGPT',
    icon: '/icons/chatgpt.svg',
    buildUrl: (prompt) => `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`,
    maxPromptLength: 8000
  },
  {
    id: 'gemini',
    label: 'Gemini',
    icon: '/icons/gemini.svg',
    buildUrl: (prompt) => `https://gemini.google.com/app?q=${encodeURIComponent(prompt)}`,
    maxPromptLength: 8000
  },
  {
    id: 'perplexity',
    label: 'Perplexity',
    icon: '/icons/perplexity.svg',
    buildUrl: (prompt) => `https://www.perplexity.ai/?q=${encodeURIComponent(prompt)}`,
    maxPromptLength: 8000
  },
  {
    id: 'mistral',
    label: 'Mistral Le Chat',
    icon: '/icons/mistral.svg',
    buildUrl: (prompt) => `https://chat.mistral.ai/chat?q=${encodeURIComponent(prompt)}`,
    maxPromptLength: 8000
  }
];
