import { strict as assert } from 'node:assert';
import { exporters } from '../src/lib/exporters';
import { externalTargets } from '../src/lib/external-targets';

const prompt = 'Review this diff:\n```diff\n+hello\n```';
const encoded = encodeURIComponent(prompt);

const expectedTargets = new Map([
  ['claude', `https://claude.ai/new?q=${encoded}`],
  ['chatgpt', `https://chatgpt.com/?q=${encoded}`],
  ['gemini', `https://gemini.google.com/app?q=${encoded}`],
  ['perplexity', `https://www.perplexity.ai/?q=${encoded}`],
  ['mistral', `https://chat.mistral.ai/chat?q=${encoded}`]
]);

for (const target of externalTargets) {
  assert.equal(target.buildUrl(prompt), expectedTargets.get(target.id));
}

assert.equal(exporters.markdown(prompt), prompt);
assert.equal(exporters.plain(prompt), 'Review this diff:\n+hello');
assert.deepEqual(JSON.parse(exporters.json(prompt)), { prompt });
assert.match(exporters.curlAnthropic(prompt), /https:\/\/api\.anthropic\.com\/v1\/messages/);
assert.match(exporters.curlOpenAI(prompt), /https:\/\/api\.openai\.com\/v1\/chat\/completions/);
assert.match(
  exporters.citation('', { title: 'Software Engineer Code Review', version: '1.1.0', url: 'https://example.test/items/x/' }),
  /^\[Software Engineer Code Review v1\.1\.0\]\(https:\/\/example\.test\/items\/x\/\) - PromptHUB, accessed \d{4}-\d{2}-\d{2}$/
);

console.log('Phase 4 export target and format tests passed.');
