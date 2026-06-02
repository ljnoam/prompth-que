export interface CitationMeta {
  title: string;
  version: string;
  url: string;
}

export const exporters = {
  markdown: (prompt: string): string => prompt,
  plain: (prompt: string): string =>
    prompt.replace(/```[\s\S]*?```/g, (match) => match.split('\n').slice(1, -1).join('\n')),
  json: (prompt: string): string => JSON.stringify({ prompt }, null, 2),
  curlAnthropic: (prompt: string): string => `curl https://api.anthropic.com/v1/messages \\
  -H "x-api-key: $ANTHROPIC_API_KEY" \\
  -H "anthropic-version: 2023-06-01" \\
  -H "content-type: application/json" \\
  -d '${JSON.stringify({
    model: 'claude-sonnet-4-5',
    max_tokens: 4096,
    messages: [{ role: 'user', content: prompt }]
  })}'`,
  curlOpenAI: (prompt: string): string => `curl https://api.openai.com/v1/chat/completions \\
  -H "Authorization: Bearer $OPENAI_API_KEY" \\
  -H "content-type: application/json" \\
  -d '${JSON.stringify({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }]
  })}'`,
  citation: (_prompt: string, meta: CitationMeta): string =>
    `[${meta.title} v${meta.version}](${meta.url}) - PromptHUB, accessed ${new Date().toISOString().slice(0, 10)}`
};

export type ExportFormat = keyof typeof exporters;

export const exportFormats: Array<{ id: ExportFormat; label: string }> = [
  { id: 'markdown', label: 'Markdown' },
  { id: 'plain', label: 'Plain text' },
  { id: 'json', label: 'JSON' },
  { id: 'curlAnthropic', label: 'curl Anthropic' },
  { id: 'curlOpenAI', label: 'curl OpenAI' },
  { id: 'citation', label: 'Citation' }
];
