/* global console, process */

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tsxCli = join(projectRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const contentDirectories = ['prompts', 'rules', 'skills', 'roles', 'collections'];

const validBase = `---
id: fixture-prompt
type: prompt
title: Fixture Prompt
summary: Fixture prompt with enough summary text.
roles:
  - software-engineer
tools:
  - Codex
domains:
  - software-engineering
businessAreas:
  - platform-engineering
tags:
  - fixture
maturity: draft
author: engineering-enablement
version: 1.0.0
createdAt: 2026-06-02T00:00:00.000Z
updatedAt: 2026-06-02T00:00:00.000Z
`;

const runCase = async (name, frontmatter, body, expected) => {
  const fixtureRoot = await mkdtemp(join(tmpdir(), `phase1-${name}-`));

  try {
    for (const directory of contentDirectories) {
      await mkdir(join(fixtureRoot, 'content', directory), { recursive: true });
    }

    await writeFile(join(fixtureRoot, 'content', 'prompts', 'fixture-prompt.md'), `${frontmatter}---\n\n${body}\n`, 'utf8');

    try {
      await execFileAsync(process.execPath, [tsxCli, 'scripts/validate-content.ts'], {
        cwd: projectRoot,
        env: { ...process.env, CONTENT_ROOT: fixtureRoot }
      });
      console.error(`${name}: expected validation to fail.`);
      return false;
    } catch (error) {
      const output = `${error.stdout ?? ''}${error.stderr ?? ''}${error.message ?? ''}`;

      if (!output.includes(expected)) {
        console.error(`${name}: expected output to include "${expected}".\n${output}`);
        return false;
      }
    }

    return true;
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
};

const cases = [
  [
    'undefined-placeholder',
    `${validBase}variables:\n  - name: defined_var\n    label: Defined var\n`,
    '{{missing_var}}',
    'placeholder "{{missing_var}}" does not match any variables.name'
  ],
  [
    'select-without-options',
    `${validBase}variables:\n  - name: language\n    label: Language\n    type: select\n`,
    '{{language}}',
    'select variables must define options'
  ],
  [
    'example-unknown-key',
    `${validBase}variables:\n  - name: language\n    label: Language\nexamples:\n  - label: Bad example\n    values:\n      unknown: value\n`,
    '{{language}}',
    'examples.0.values key "unknown" does not match any variables.name'
  ],
  [
    'external-without-url',
    `${validBase}source:\n  type: external\n`,
    '',
    'external source requires url'
  ]
];

const results = await Promise.all(cases.map(([name, frontmatter, body, expected]) => runCase(name, frontmatter, body, expected)));

if (results.every(Boolean)) {
  console.log('Phase 1 validator negative cases passed.');
} else {
  process.exitCode = 1;
}
