/* global console, process */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const failures = [];

const walk = (directory, extensions, files = []) => {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      walk(path, extensions, files);
      continue;
    }

    if (extensions.some((extension) => path.endsWith(extension))) {
      files.push(path);
    }
  }

  return files;
};

const scan = (paths, pattern, label) => {
  const matches = [];

  for (const path of paths) {
    const lines = readFileSync(path, 'utf8').split(/\r?\n/);

    lines.forEach((line, index) => {
      if (pattern.test(line)) {
        matches.push(`${path}:${index + 1}: ${line.trim()}`);
      }
    });
  }

  if (matches.length > 0) {
    failures.push(`${label}\n${matches.join('\n')}`);
  }
};

const srcFiles = walk('src', ['.astro', '.ts']);
const contentFiles = walk('content', ['.md', '.mdx']);
const schemaFiles = walk('schemas', ['.ts']);

scan(srcFiles, /href\s*=\s*"\/(?!\/)/, 'Hardcoded root href found in src/. Use withBase().');
scan([...contentFiles, ...srcFiles, ...schemaFiles], /\bvisibility\b/, 'Removed visibility field still found.');
scan(srcFiles, /\b(Favoris|Connexion|Déconnexion|Rechercher|favoris|connexion|déconnexion|rechercher)\b/, 'French UI string found in src/.');
scan(srcFiles, /\/business-areas\//, 'Deleted /business-areas/ route still referenced in src/.');

if (failures.length > 0) {
  console.error(failures.join('\n\n'));
  process.exit(1);
}

console.log('Phase 0 checks passed.');
