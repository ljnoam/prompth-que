# PromptHUB V2 — Complete Implementation Plan

> **How to use this document.**
> This plan is structured as **15 phases**, each self-contained: goal, prerequisites, files to touch, schema changes, implementation steps, UI specs, edge cases, acceptance criteria, and a ready-to-paste **Claude Code prompt** at the end.
>
> **Recommended order**: do phases in numerical order. Phases 0, 1, 2, and 3 are foundational; the rest can be parallelized or re-ordered to taste. Phase 14 (MCP) is V2.5 and can wait.
>
> **Each phase is designed to be a single Claude Code session**. Aim for one phase = one MR.
>
> **Conventions in this doc**:
> - Paths are relative to the repo root.
> - File excerpts are illustrative, not literal — adapt to the existing code style.
> - "AC" = Acceptance Criteria. Don't merge a phase until all AC pass.
> - 🚦 = decision point you may want to revisit.

---

## Table of contents

- [Phase 0 — Foundation cleanup & repo prep](#phase-0--foundation-cleanup--repo-prep)
- [Phase 1 — Schema evolution (variables, examples, source, references)](#phase-1--schema-evolution-variables-examples-source-references)
- [Phase 2 — Git-powered build pipeline (history, authors, activity)](#phase-2--git-powered-build-pipeline-history-authors-activity)
- [Phase 3 — Variable templating playground (the killer feature)](#phase-3--variable-templating-playground-the-killer-feature)
- [Phase 4 — "Open in..." + Export formats](#phase-4--open-in--export-formats)
- [Phase 5 — Prompt history timeline + diff viewer](#phase-5--prompt-history-timeline--diff-viewer)
- [Phase 6 — Activity feed `/activity`](#phase-6--activity-feed-activity)
- [Phase 7 — Author profiles `/authors/[username]`](#phase-7--author-profiles-authorsusername)
- [Phase 8 — Contribution badges + leaderboard `/contributors`](#phase-8--contribution-badges--leaderboard-contributors)
- [Phase 9 — Command palette overhaul (Raycast-style)](#phase-9--command-palette-overhaul-raycast-style)
- [Phase 10 — Contribute UX: linter + autocomplete + confetti](#phase-10--contribute-ux-linter--autocomplete--confetti)
- [Phase 11 — Curated home page](#phase-11--curated-home-page)
- [Phase 12 — External references (NextGen CI use case)](#phase-12--external-references-nextgen-ci-use-case)
- [Phase 13 — Polish: mascot, 404, onboarding coachmarks, konami](#phase-13--polish-mascot-404-onboarding-coachmarks-konami)
- [Phase 14 — Feedback via GitLab issues](#phase-14--feedback-via-gitlab-issues)
- [Phase 15 — V2.5: MCP server + `mcp.json` export](#phase-15--v25-mcp-server--mcpjson-export)
- [Appendix A — Final content schema (full reference)](#appendix-a--final-content-schema-full-reference)
- [Appendix B — Design tokens & visual identity](#appendix-b--design-tokens--visual-identity)
- [Appendix C — File structure after V2](#appendix-c--file-structure-after-v2)
- [Appendix D — Suggested example content for new fields](#appendix-d--suggested-example-content-for-new-fields)

---

# Phase 0 — Foundation cleanup & repo prep

**Goal.** Get the codebase to a clean baseline before adding features. Fix the sub-path link issue (so prod-readiness is real), drop the dead `visibility: restricted` concept, kill the FR/EN mix, remove the stub redirect page, and lock the design tokens.

**Why first.** Every later phase will add new routes and links. Fixing the base-path helper now means we never accumulate broken-by-default links again.

**Prerequisites.** None.

## 0.1 — Introduce a `withBase()` helper and migrate all internal links

**Files to create**
- `src/lib/url.ts`

```ts
// src/lib/url.ts
const BASE = (import.meta.env.BASE_URL ?? '/').replace(/\/$/, '');

/** Build an internal URL respecting PUBLIC_SITE_BASE. Always returns a path with leading slash and trailing slash. */
export const withBase = (path: string): string => {
  if (!path) return `${BASE}/`;
  const clean = path.replace(/^\/+/, '').replace(/\/+$/, '');
  return clean ? `${BASE}/${clean}/` : `${BASE}/`;
};

/** For href attributes that already start with '/' in templates — convenience wrapper. */
export const href = (path: string): string => withBase(path);

export const BASE_PATH = BASE;
```

**Files to modify (search-and-replace)**
- Every `.astro` and `.ts` in `src/` that contains a hardcoded internal `href="/..."` or `Astro.url.pathname` comparison.
- `src/lib/navigation.ts` — every `href` in the array goes through `withBase`.
- `src/components/Breadcrumbs.astro` — strip `BASE_PATH` from `Astro.url.pathname` before computing segments.
- `src/components/SiteSidebar.astro` — `isActive()` must compare against `withBase`-normalized paths.
- `src/components/GlobalSearch.astro` — the generated `href` for each search record.
- `src/pages/items/[id].astro` — the "Back to Explore" link and any related links.
- `src/components/ItemCard.astro`, `CollectionCard.astro`, `TaxonomyCard.astro` — anchor hrefs.

**Pattern to apply everywhere**:
```astro
---
import { withBase } from '@lib/url';
---
<a href={withBase('/explore')}>Explore</a>
```

## 0.2 — Remove `visibility` field

The field is unenforced; the site is public; drop it.

**Schema changes**
- `schemas/content.ts` — remove `visibility` from `reuseAssetSchema`.

**Code changes**
- `src/types/content.ts` — remove `visibility?: AssetVisibility` from `ExploreItem`, remove `AssetVisibility` export.
- `src/pages/items/[id].astro` — remove the `Visibility` row from `metadataRows`.
- `src/pages/contribute/index.astro` — remove the visibility CustomSelect and all references.

**Content migration**
- Bulk-remove `visibility: internal` / `visibility: restricted` lines from every `.md` in `content/`. A one-liner suffices:
  ```bash
  find content -name '*.md' -exec sed -i '/^visibility:/d' {} \;
  ```

## 0.3 — Migrate "Mes Favoris" → "Favorites" + lock the language to EN

- `src/components/SiteSidebar.astro`: `Mes Favoris` → `Favorites`.
- Scan the codebase for any other French strings (`grep -rn -E "(Favoris|Connexion|Déconnexion|Rechercher)"` etc.) and translate.
- Add an `eslint-plugin-i18n` rule or simply a CI grep check that fails on a small French wordlist — optional safety net.

## 0.4 — Delete the stub redirect

- Delete `src/pages/business-areas/index.astro`. The canonical path is `/areas/`.
- Ensure no link in the codebase still points to `/business-areas/`.

## 0.5 — Centralize design tokens

Create a single source of truth for colors and spacing instead of `#65e4ad` scattered everywhere.

**Files to modify**
- `tailwind.config.mjs` — extend `theme.colors` with semantic tokens:

```js
// tailwind.config.mjs (extract)
theme: {
  extend: {
    colors: {
      brand: {
        DEFAULT: '#65e4ad',
        soft:    '#7ee7b7',
        muted:   'rgb(101 228 173 / 0.1)',
        ring:    'rgb(101 228 173 / 0.35)',
      },
      surface: {
        DEFAULT: '#111111',
        raised:  '#171717',
        card:    'rgb(255 255 255 / 0.035)',
        border:  'rgb(255 255 255 / 0.1)',
      },
      ink: {
        900: '#ededed',
        700: 'rgb(237 237 237 / 0.68)',
        500: 'rgb(237 237 237 / 0.5)',
        300: 'rgb(237 237 237 / 0.35)',
      },
    },
  },
},
```

Then **gradually** replace `#65e4ad` with `brand` in components — don't do it in this phase, just make the tokens available. Migration happens organically as you touch components.

## 0.6 — Add a sitemap + robots.txt

**Files to create**
- `astro.config.mjs` — add `@astrojs/sitemap` integration.
- `public/robots.txt`:
  ```
  User-agent: *
  Allow: /
  Sitemap: ${PUBLIC_SITE_URL}/sitemap-index.xml
  ```

## Acceptance criteria — Phase 0

- [ ] No hardcoded `href="/..."` remains in `src/` (CI grep check passes).
- [ ] `npm run build` succeeds with `PUBLIC_SITE_BASE=/test-subpath/` and all links 200 in `dist/`.
- [ ] `grep -rn visibility content/ src/ schemas/` returns no match.
- [ ] No French strings in `src/` (allowed exception: content files where French is intentional).
- [ ] `dist/sitemap-index.xml` exists after build.

## Claude Code prompt — Phase 0

> Implement Phase 0 of the V2 plan: introduce a `withBase()` helper in `src/lib/url.ts`, migrate every internal link in `src/` to use it, remove the `visibility` field from the schema and from every content file, rename "Mes Favoris" to "Favorites", delete `src/pages/business-areas/index.astro`, centralize colors as `brand` / `surface` / `ink` tokens in `tailwind.config.mjs`, and add `@astrojs/sitemap` + `robots.txt`. Verify with `npm run build && PUBLIC_SITE_BASE=/foo/ npm run build` that both root and sub-path deployments produce working links. Do not start any new feature work.

---

# Phase 1 — Schema evolution (variables, examples, source, references)

**Goal.** Extend the content schema to support everything later phases need: prompt variables for the playground, example values for "shuffle", external `source`, and a clean `author` model.

**Why early.** Every later phase reads from `frontmatter`. Define the contract once, migrate examples, lock it.

**Prerequisites.** Phase 0.

## 1.1 — Add new optional fields to `reuseAssetSchema`

**File**: `schemas/content.ts`

Add the following optional fields to the shared asset schema (prompt/rule/skill):

```ts
// schemas/content.ts (extract)

const variableSchema = z.object({
  name: z.string().regex(/^[a-z][a-z0-9_]*$/, 'variable name must be snake_case'),
  label: z.string().min(1),
  type: z.enum(['text', 'textarea', 'select', 'number']).default('text'),
  default: z.string().optional(),
  options: z.array(z.string()).optional(),     // required when type === 'select'
  description: z.string().optional(),
  required: z.boolean().default(false),
}).refine(
  (v) => v.type !== 'select' || (v.options && v.options.length > 0),
  { message: 'select variables must define options' }
);

const exampleSchema = z.object({
  label: z.string().min(1),
  values: z.record(z.string()),   // { variable_name: value }
});

const sourceSchema = z.object({
  type: z.enum(['internal', 'external']).default('internal'),
  url: z.string().url().optional(),
  fetchAtBuild: z.boolean().default(false),
  repo: z.string().optional(),
  maintainer: z.string().optional(),
}).refine(
  (s) => s.type === 'internal' || !!s.url,
  { message: 'external source requires url' }
);

export const reuseAssetSchema = z.object({
  // ... existing fields ...
  variables: z.array(variableSchema).optional(),
  examples: z.array(exampleSchema).optional(),
  source: sourceSchema.optional(),
  // `author` already exists as a string — keep it, but treat it as a GitLab username.
});
```

Validation logic to add:
- If `variables` is set, every `{{var_name}}` placeholder in the body **must** match a variable.name. Build-time check.
- If `examples` is set, every key in `values` must match a `variables.name`.
- If `source.type === 'external'` and `fetchAtBuild === false`, the body may be empty (it's a pure stub item).

## 1.2 — `author` becomes a structured concept

Today `author` is a free string. For Phase 7 (Author profiles) we need a stable identifier. **Decision**: keep `author` as a string in frontmatter (it's the GitLab username), but build a derived author registry from git history (see Phase 2).

Optionally allow a richer form for over-rides:
```yaml
author: jdupont                      # canonical case (GitLab username)
# OR (less common, manual override)
author:
  username: jdupont
  display_name: Jean Dupont
```

For Phase 1 just keep the string form; Phase 7 will build the registry.

## 1.3 — Update `src/types/content.ts`

Re-export the new types:
```ts
export type PromptVariable = z.infer<typeof variableSchema>;
export type PromptExample = z.infer<typeof exampleSchema>;
export type ContentSource = z.infer<typeof sourceSchema>;
```

Extend `ExploreItem` to optionally carry `variables`, `examples`, `source`.

## 1.4 — Update the validator script

**File**: `scripts/validate-content.ts`

Add two extra checks beyond Zod:

1. **Placeholder consistency.** Parse the body, extract `{{...}}` tokens with a regex `/\{\{\s*([a-z][a-z0-9_]*)\s*\}\}/g`. Compare to the set of `variables.name`. Report missing or unused variables.

2. **External source reachability** (optional, only in CI, gated on `--check-external`). For each item with `source.fetchAtBuild === true`, HEAD the URL and fail the build if 4xx/5xx. Skip in local dev.

## 1.5 — Author 1-2 example items using the new fields

So later phases have something to demo on. Pick 2 existing prompts and add variables.

**Example**: `content/prompts/software-engineer-code-review.md`

```yaml
---
id: software-engineer-code-review
type: prompt
title: Software Engineer Code Review
summary: Guides Codex through a focused code review for implementation risks and missing tests.
roles:
  - software-engineer
tools:
  - Codex
  - GitLab
domains:
  - software-engineering
businessAreas:
  - platform-engineering
tags:
  - code-review
  - testing
maturity: reviewed
author: engineering-enablement
version: 1.1.0
createdAt: 2026-05-22T00:00:00.000Z
updatedAt: 2026-06-02T00:00:00.000Z
variables:
  - name: language
    label: Programming language
    type: select
    options: [TypeScript, Python, Java, Go, Rust, C#]
    default: TypeScript
    required: true
  - name: focus_areas
    label: Review focus areas
    type: textarea
    default: "Implementation correctness, error handling, missing tests, performance hotspots"
    required: false
  - name: pr_diff
    label: Pull request diff
    type: textarea
    required: true
examples:
  - label: TypeScript backend refactor
    values:
      language: TypeScript
      focus_areas: "Null safety, async error handling, missing integration tests"
      pr_diff: "diff --git a/src/api/orders.ts ..."
  - label: Python data pipeline
    values:
      language: Python
      focus_areas: "Type hints, pandas memory usage, error recovery"
      pr_diff: "diff --git a/pipelines/etl.py ..."
relatedItems:
  - gitlab-mr-description-rule
---

# Code review prompt

You are a senior {{language}} engineer performing a focused code review.

## Focus areas
{{focus_areas}}

## Diff to review
```diff
{{pr_diff}}
```

## Output
Produce a markdown report with sections: Critical, Important, Nits, and Missing tests.
```

## Acceptance criteria — Phase 1

- [ ] Schema accepts `variables`, `examples`, `source` as optional, with all the constraints above.
- [ ] `npm run validate:content` fails when:
  - a `{{var}}` placeholder in the body references an undefined variable
  - a `variables[].type: 'select'` has no `options`
  - an `examples[].values` key doesn't match any variable
  - a `source.type: 'external'` is missing `url`
- [ ] At least 2 existing prompts have been migrated with `variables` + `examples`.
- [ ] Existing items without the new fields continue to validate (backward compatible).

## Claude Code prompt — Phase 1

> Implement Phase 1: extend `schemas/content.ts` to accept optional `variables`, `examples`, and `source` fields on the asset schema (prompt/rule/skill), with the exact Zod definitions and refinements in the V2 plan. Update `src/types/content.ts` accordingly. Extend `scripts/validate-content.ts` with two extra cross-checks: placeholder/variable consistency and (optional, flag-gated) external URL reachability. Migrate two existing prompts to include `variables` and `examples` for demo purposes. Make sure all existing content still validates.

---

# Phase 2 — Git-powered build pipeline (history, authors, activity)

**Goal.** Build the data layer that every later "git-powered" feature reads from: a precomputed JSON snapshot of all relevant git history, authors, and per-file timelines. **No runtime git** — everything is baked at build time.

**Why a separate phase.** Phases 5, 6, 7, 8 all need this data. Building it once cleanly avoids redoing it three times.

**Prerequisites.** Phase 0.

## 2.1 — Create the build-time git introspection script

**File to create**: `scripts/build-git-data.ts`

This script runs **before** `astro build`, walks the git history, and emits two JSON files into a directory consumed by Astro at build time.

**Output files**:
- `src/generated/git-history.json` — one entry per content file with its full commit history.
- `src/generated/authors.json` — aggregated registry of all authors with stats.
- `src/generated/activity.json` — flat chronological list of all commits touching `content/`.

**Implementation outline**:

```ts
// scripts/build-git-data.ts
import { execSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

interface Commit {
  sha: string;
  shortSha: string;
  authorName: string;
  authorEmail: string;
  authorUsername: string;   // derived
  date: string;             // ISO
  subject: string;
  files: string[];          // only files under content/ are kept
}

interface FileHistory {
  path: string;
  contentId: string;        // matches frontmatter id
  contentType: 'prompt' | 'rule' | 'skill' | 'role' | 'collection';
  commits: Array<{
    sha: string;
    shortSha: string;
    authorUsername: string;
    authorName: string;
    date: string;
    subject: string;
    insertions: number;
    deletions: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

interface Author {
  username: string;
  displayName: string;
  email: string;
  avatarHash: string;       // gravatar md5 of email
  firstCommit: string;      // ISO
  lastCommit: string;       // ISO
  commitCount: number;
  contributionsByDay: Record<string, number>;   // 'YYYY-MM-DD' -> count
  contentIds: string[];     // unique content IDs they've ever touched
  contentByType: Record<string, number>;
}

// Step 1: git log all commits touching content/, with stats
// Step 2: parse, normalize, derive author usernames (heuristics below)
// Step 3: per file, follow rename with --follow and emit FileHistory
// Step 4: aggregate Author records
// Step 5: write the three JSON files

// Author username heuristic:
//  - if frontmatter `author` in latest commit matches a substring of email/name, use that
//  - otherwise: email local-part (before '@'), lowercased, hyphen-cleaned
//  - special-case bot emails (gitlab-ci@..., noreply@...): bucket as 'bot' and skip from leaderboard
```

**Key git commands used** (run with `execSync`, never via the network):

```bash
# All commits touching content/, oldest first
git log --reverse --pretty=format:'%H%x09%an%x09%ae%x09%aI%x09%s' --name-only -- content/

# Per-file stats for diff sizes
git log --follow --numstat --pretty=format:'COMMIT %H' -- content/path/to/file.md

# First and last commit per file
git log --follow --diff-filter=A --pretty=format:'%aI' -- <path> | head -1   # createdAt
git log --follow -1 --pretty=format:'%aI' -- <path>                          # updatedAt
```

## 2.2 — Wire the script into CI and local dev

**File to modify**: `package.json`

```json
{
  "scripts": {
    "prebuild": "tsx scripts/build-git-data.ts",
    "predev":   "tsx scripts/build-git-data.ts",
    "build":    "astro check && astro build",
    "dev":      "astro dev"
  }
}
```

**File to modify**: `.gitlab-ci.yml`

The git script needs the full history. GitLab CI shallow-clones by default. Either:
- Set `GIT_DEPTH: 0` for the build job (recommended, simple), or
- Set a generous depth like `GIT_DEPTH: 500` if performance matters.

Add to the `install` job (or as a variable on the `build` job):
```yaml
variables:
  GIT_DEPTH: "0"
```

## 2.3 — Expose the data via a typed lib

**File to create**: `src/lib/git.ts`

```ts
// src/lib/git.ts
import gitHistoryRaw from '../generated/git-history.json';
import authorsRaw    from '../generated/authors.json';
import activityRaw   from '../generated/activity.json';

import type { FileHistory, Author, ActivityEntry } from '../types/git';

export const getFileHistory = (contentId: string): FileHistory | undefined =>
  (gitHistoryRaw as FileHistory[]).find((f) => f.contentId === contentId);

export const getAllAuthors = (): Author[] =>
  (authorsRaw as Author[]).filter((a) => a.username !== 'bot');

export const getAuthorByUsername = (u: string): Author | undefined =>
  (authorsRaw as Author[]).find((a) => a.username === u);

export const getActivity = (limit = 50): ActivityEntry[] =>
  (activityRaw as ActivityEntry[]).slice(0, limit);

export const getActivityForAuthor = (u: string, limit = 50): ActivityEntry[] =>
  (activityRaw as ActivityEntry[]).filter((e) => e.authorUsername === u).slice(0, limit);
```

**File to create**: `src/types/git.ts` — mirror the interfaces from the build script.

## 2.4 — Gitignore the generated directory

**File to modify**: `.gitignore`

```
src/generated/
```

The directory is rebuilt on every dev/build, never committed.

## 2.5 — Handle the "first build" case gracefully

The script must:
- Create empty JSON arrays if the directory doesn't exist yet.
- Skip files in `content/` that don't have a frontmatter `id` (parse YAML, but tolerantly — use `gray-matter`).
- Survive a corrupt commit subject (encoding, emoji, multiline).
- Cap subjects at 200 chars.

## 2.6 — GitLab avatars

GitLab's public API exposes user avatars: `GET /api/v4/avatar?email=<email>`. But this requires the email, which may not match what GitLab has on file. Strategy:

1. **Build-time best effort**: for each unique email, try fetching `https://gitlab.com/api/v4/avatar?email=<email>` (or your internal instance URL from `PUBLIC_GITLAB_BASE_URL`). Cache the resulting `avatar_url` in `src/generated/avatars.json` keyed by email.
2. **Fallback**: if the fetch fails or returns nothing, generate a colored monogram from the username (we'll do this client-side as a component in Phase 7).
3. **Gravatar last-resort**: store the md5 hash of the email as `avatarHash`; the client-side component can try `https://www.gravatar.com/avatar/<hash>?d=404` and fall back to the monogram.

Make the avatar fetch **non-fatal**: build never fails because GitLab is slow.

## Acceptance criteria — Phase 2

- [ ] `npm run prebuild` produces `src/generated/{git-history,authors,activity}.json`.
- [ ] Running `npm run build` cold from a fresh clone with `GIT_DEPTH=0` works.
- [ ] `src/lib/git.ts` is importable from any `.astro` file and returns typed data.
- [ ] If git is unavailable (e.g. someone unpacked a tarball), the script logs a warning and writes empty arrays — build still succeeds.
- [ ] Bot commits (CI users, `noreply@`) are filtered out of `authors.json`.
- [ ] `src/generated/` is gitignored.

## Claude Code prompt — Phase 2

> Implement Phase 2: create `scripts/build-git-data.ts` that walks the git history of the `content/` directory and emits three JSON files in `src/generated/`: `git-history.json` (per-file commit history with --follow), `authors.json` (aggregated author registry with contributionsByDay), and `activity.json` (flat chronological commit list). Use the exact interface shapes defined in the plan. Wire it as `prebuild` and `predev` in `package.json`, set `GIT_DEPTH: "0"` in `.gitlab-ci.yml`, gitignore `src/generated/`, and create `src/lib/git.ts` with typed accessor functions. Handle missing-git and shallow-clone cases gracefully. Bot commits (emails matching `noreply`, `ci-`, `bot@`) are excluded from authors. Also fetch GitLab avatars best-effort and cache to `avatars.json`.

---

# Phase 3 — Variable templating playground (the killer feature)

**Goal.** On any item detail page that has `variables`, replace the static "Preview / Raw code" tabs with a **3-tab interface**: **Use it** (playground) / **Preview** (rendered Markdown) / **Raw**. The "Use it" tab is the new default for prompts with variables.

**Prerequisites.** Phase 1 (schema) and Phase 0 (clean baseline).

## 3.1 — UI layout

**Wireframe**:

```
┌─────────────────────────────────────────────────────────────────┐
│  [Use it] [Preview] [Raw code]                  [Copy ▾] [...]  │
├─────────────────────────────────────────────────────────────────┤
│  Inputs  (left, 40%)        │  Filled prompt  (right, 60%)      │
│  ┌──────────────────────┐   │   ┌─────────────────────────────┐ │
│  │ Programming language │   │   │ You are a senior            │ │
│  │ [TypeScript      ▾]  │   │   │ TypeScript engineer ...     │ │
│  │                      │   │   │                             │ │
│  │ Focus areas          │   │   │ ## Focus areas              │ │
│  │ [────────────────]   │   │   │ Null safety, async errors   │ │
│  │ [                ]   │   │   │                             │ │
│  │                      │   │   │ ## Diff to review           │ │
│  │ Pull request diff*   │   │   │ ```diff                     │ │
│  │ [                ]   │   │   │ <highlighted in mint>       │ │
│  │ [                ]   │   │   │ ```                         │ │
│  │                      │   │   │                             │ │
│  │ [🎲 Shuffle examples]│   │   │                             │ │
│  │ [↺  Reset to default]│   │   │                             │ │
│  └──────────────────────┘   │   └─────────────────────────────┘ │
│                              │                                   │
│                              │   [📋 Copy filled prompt]         │
│                              │   [Open in ▾]                     │
└──────────────────────────────────────────────────────────────────┘
```

- Unfilled `{{var}}` placeholders appear in mint with a dotted underline.
- Filled values are syntax-highlighted within the markdown but slightly bolder.
- `*` denotes required vars; the Copy button is disabled until all required are non-empty.
- Empty optional vars are replaced by an empty string (NOT left as `{{var}}`).

## 3.2 — Component structure

**Files to create**:
- `src/components/PromptPlayground.astro` — wrapper, server-rendered shell.
- `src/components/PromptPlayground.client.ts` — the interactive logic, imported as `<script>` in the Astro file.

**Server-side** (`PromptPlayground.astro`):
- Receives `variables`, `examples`, `body`, `itemId` as props.
- Renders the static skeleton: inputs grid (one per variable), output `<pre>`, action buttons.
- Inlines the raw body in a `<script type="application/json">` tag for the client.

**Client-side** logic:
```ts
// Pseudo-implementation
const state: Record<string, string> = {};

// init from variable.default
variables.forEach(v => state[v.name] = v.default ?? '');

// on input change, update state[v.name], re-render output
function render() {
  const filled = body.replace(/\{\{\s*([a-z][a-z0-9_]*)\s*\}\}/g, (match, name) => {
    return state[name] ?? '';
  });
  output.textContent = filled;
  highlightVariablesUI();
  syncCopyButtonState();
}

// shuffle: pick a random example, set state from values, re-render
function shuffle() {
  if (!examples?.length) return;
  const ex = examples[Math.floor(Math.random() * examples.length)];
  Object.entries(ex.values).forEach(([name, value]) => state[name] = value);
  syncInputsFromState();
  render();
  toast(`Loaded example: ${ex.label}`);
}

// copy: validate required first
function copy() {
  const missing = variables.filter(v => v.required && !state[v.name]?.trim());
  if (missing.length) {
    flashRequiredInputs(missing);
    return;
  }
  navigator.clipboard.writeText(filledOutput).then(() => toast('Copied!'));
}
```

## 3.3 — Highlighting unfilled placeholders

Visual highlight is done via DOM nodes, not text replacement. Approach:

1. Split the filled output into segments alternating between "literal" and "variable token".
2. Render each variable token as a `<span class="var-token" data-var="name">value</span>`.
3. CSS: `.var-token { color: theme(colors.brand.DEFAULT); border-bottom: 1px dashed currentColor; }`
4. When the value is empty, show `{{name}}` in the same span with `font-style: italic`.
5. Hovering an input field highlights the corresponding span in the output (and vice versa) via `data-var` attribute.

## 3.4 — Integration into the item page

**File to modify**: `src/pages/items/[id].astro`

- Add a third tab "Use it" **before** "Preview" and "Raw code".
- The "Use it" tab is the default if `item.variables?.length > 0` AND `item.type === 'prompt'`.
- For rules/skills with variables, "Use it" is still available but Preview is default.
- For items without variables, keep the current 2-tab UI.

## 3.5 — State persistence (optional but very nice)

- Persist the current variable values in `sessionStorage` under `promptHub:playground:<itemId>`.
- On page load, hydrate from sessionStorage if present, else from `variables[].default`.
- Add a "Reset to default" button.

## 3.6 — URL state sharing

Add a "Share filled prompt" button that copies a URL like:
```
/items/<id>/?vars=<base64-encoded-JSON-of-values>
```
On load, decode `?vars=` and use it as the initial state. **Cap the URL** at 4KB to avoid abuse — show a warning if exceeded.

## 3.7 — Accessibility

- Each variable input has a proper `<label for>` linkage.
- Required asterisks have `aria-label="required"`.
- The output `<pre>` has `role="region" aria-label="Filled prompt"`.
- Keyboard nav: `Tab` cycles inputs, then Shuffle, Reset, Copy.

## 3.8 — Edge cases

- `variables: []` (empty array) → treat as no variables.
- `{{undefined_var}}` in body → already caught at build time (Phase 1.4), but at runtime just render as empty string.
- A `select` variable with a current value not in `options` → reset to default, log to console.
- Body contains literal `{{` not intended as a variable (e.g. inside a code fence about templating) → escape: `\{\{var\}\}` in the body stays literal. Update the regex accordingly.

## Acceptance criteria — Phase 3

- [ ] On a prompt with `variables`, "Use it" is the default tab.
- [ ] Typing in any input updates the right panel within 16ms (no lag for prompts <10KB).
- [ ] Required-field validation blocks the Copy button when any required is empty.
- [ ] Shuffle button picks a random example and updates all inputs visibly.
- [ ] Reset restores defaults.
- [ ] Empty optional vars produce empty strings in output, not `{{var}}`.
- [ ] Sessionstorage persists state across reloads.
- [ ] Share URL works round-trip.
- [ ] Items without variables are visually unchanged.

## Claude Code prompt — Phase 3

> Implement Phase 3 — the prompt variable playground. Create `src/components/PromptPlayground.astro` with a 3-tab UI ("Use it" / "Preview" / "Raw") that renders for any item with non-empty `variables`. Build the playground exactly as wireframed in the plan: variable inputs on the left, filled output on the right with variable values highlighted in mint and unfilled placeholders styled italic. Implement shuffle from `examples`, reset to defaults, sessionStorage persistence keyed by item id, URL `?vars=` round-trip with 4KB cap, required-field validation gating the copy button, and bidirectional input↔output highlight on hover. Modify `src/pages/items/[id].astro` to make "Use it" the default tab for prompts with variables. Items without variables keep the current 2-tab UI.

---

# Phase 4 — "Open in..." + Export formats

**Goal.** Make the copy button a dropdown that exports the filled prompt to multiple targets and formats. This is high-impact, low-effort, plugs straight into Phase 3.

**Prerequisites.** Phase 3.

## 4.1 — The "Open in..." dropdown

Below the "Copy filled prompt" button, add a button **"Open in ▾"** that opens a menu with:

| Target          | URL pattern                                              |
| --------------- | -------------------------------------------------------- |
| Claude          | `https://claude.ai/new?q=<encoded>`                      |
| ChatGPT         | `https://chatgpt.com/?q=<encoded>`                       |
| Gemini          | `https://gemini.google.com/app?q=<encoded>` *(check)*    |
| Perplexity      | `https://www.perplexity.ai/?q=<encoded>`                 |
| Mistral Le Chat | `https://chat.mistral.ai/chat?q=<encoded>`               |

🚦 **Verify each deeplink** — they change occasionally. Put the mapping in a single file `src/lib/external-targets.ts` and unit-test that each one's URL builds correctly.

**File to create**: `src/lib/external-targets.ts`

```ts
export interface ExternalTarget {
  id: string;
  label: string;
  icon: string;     // path to /public/icons/<name>.svg
  buildUrl: (prompt: string) => string;
  maxPromptLength?: number;   // some have URL length limits
}

export const externalTargets: ExternalTarget[] = [
  {
    id: 'claude',
    label: 'Claude',
    icon: '/icons/claude.svg',
    buildUrl: (p) => `https://claude.ai/new?q=${encodeURIComponent(p)}`,
    maxPromptLength: 8000,
  },
  // ... others
];
```

If the prompt exceeds `maxPromptLength`, fall back to copy-to-clipboard + open blank chat URL with a toast: "Prompt too long for URL; copied to clipboard. Paste it in the chat."

## 4.2 — The "Copy as..." dropdown

Replace the single Copy button by a split-button: primary action is "Copy filled prompt" (the default, current behavior). The arrow opens:

| Format               | Output                                                       |
| -------------------- | ------------------------------------------------------------ |
| Markdown             | The filled body, including frontmatter? **No** — body only.  |
| Plain text           | The filled body with code fences stripped.                   |
| JSON                 | `{ "prompt": "..." }` — useful for piping into scripts.      |
| `curl` Anthropic     | A complete `curl` call with the prompt as user message.      |
| `curl` OpenAI        | Same for OpenAI Chat Completions.                            |
| Citation             | `[Title v1.2.0](url) — PromptHUB, accessed YYYY-MM-DD`       |

**File to create**: `src/lib/exporters.ts`

```ts
export const exporters = {
  markdown:  (p: string) => p,
  plain:     (p: string) => p.replace(/```[\s\S]*?```/g, (m) => m.split('\n').slice(1, -1).join('\n')),
  json:      (p: string) => JSON.stringify({ prompt: p }, null, 2),
  curlAnthropic: (p: string) => `curl https://api.anthropic.com/v1/messages \\
  -H "x-api-key: $ANTHROPIC_API_KEY" \\
  -H "anthropic-version: 2023-06-01" \\
  -H "content-type: application/json" \\
  -d '${JSON.stringify({
    model: 'claude-sonnet-4-5',
    max_tokens: 4096,
    messages: [{ role: 'user', content: p }],
  })}'`,
  curlOpenAI: (p: string) => `curl https://api.openai.com/v1/chat/completions \\
  -H "Authorization: Bearer $OPENAI_API_KEY" \\
  -H "content-type: application/json" \\
  -d '${JSON.stringify({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: p }],
  })}'`,
  citation: (p: string, meta: { title: string; version: string; url: string }) =>
    `[${meta.title} v${meta.version}](${meta.url}) — PromptHUB, accessed ${new Date().toISOString().slice(0, 10)}`,
};
```

## 4.3 — Behavior for items WITHOUT variables

Even if there are no variables, the dropdown still works — it just exports the raw body. Same UI, same dropdowns, just no playground tab.

## Acceptance criteria — Phase 4

- [ ] "Open in ▾" appears on every item page.
- [ ] Each target opens the right URL with the prompt URL-encoded.
- [ ] When prompt exceeds `maxPromptLength`, fallback to copy + open blank is triggered with a toast.
- [ ] "Copy as ▾" menu has all 6 formats listed and each copies a correct, valid payload.
- [ ] Citation includes the canonical absolute URL (uses `PUBLIC_SITE_URL`).
- [ ] All deeplinks work in a real browser (manual verification noted in the MR).

## Claude Code prompt — Phase 4

> Implement Phase 4. Create `src/lib/external-targets.ts` and `src/lib/exporters.ts` with the exact target list and exporter functions from the V2 plan. On the item detail page, add an "Open in ▾" dropdown next to "Copy filled prompt", and convert the Copy button into a split-button with a "Copy as ▾" menu offering Markdown, Plain, JSON, curl Anthropic, curl OpenAI, Citation. Handle URL-length fallback gracefully. Verify each deeplink target in a real browser and document the verification in the MR description.

---

# Phase 5 — Prompt history timeline + diff viewer

**Goal.** On every item page, show a "History" tab/section that lists every commit that touched this file, with author, date, subject, and an inline diff viewer.

**Prerequisites.** Phase 2 (git data baked).

## 5.1 — UI placement

Add a 4th tab to the item page: **"Use it" / "Preview" / "Raw" / "History (N)"**, where N is the commit count.

Layout inside History tab:
```
┌───────────────────────────────────────────────────────────────┐
│  ●  feat: tighten focus areas for backend reviews             │
│  │  by @jdupont · 3 days ago · v1.1.0 · +12 -4                │
│  │  ▸ Show diff                                                │
│  │                                                              │
│  ●  feat: add diff variable                                    │
│  │  by @aleboeuf · 2 weeks ago · v1.0.1 · +28 -2              │
│  │  ▸ Show diff                                                │
│  │                                                              │
│  ●  Initial version                                            │
│     by @engineering-enablement · 2 months ago · v1.0.0         │
└───────────────────────────────────────────────────────────────┘
```

- Timeline dots connected by a vertical mint line.
- Each row is clickable to expand the diff inline.
- "Show diff" lazy-loads the diff text from a per-item JSON.

## 5.2 — Generate per-item diff blobs at build time

**File to modify**: `scripts/build-git-data.ts` (extend Phase 2)

For each content file, in addition to the commit list, generate a `src/generated/diffs/<contentId>.json` containing:

```ts
interface DiffFile {
  contentId: string;
  diffs: Array<{
    sha: string;
    fromSha: string | null;     // parent
    unifiedDiff: string;        // output of `git diff <parent> <sha> -- <path>`
    insertions: number;
    deletions: number;
  }>;
}
```

Be mindful of size — diffs can be large. Cap any single diff at 50KB; longer diffs replaced by a "Diff too large, view on GitLab" link.

## 5.3 — Render diffs with `diff2html` or a tiny custom renderer

Option A: `diff2html` (npm) — heavy but pretty.
Option B: a 100-line custom renderer with Tailwind classes `bg-green-500/10` for `+` lines, `bg-red-500/10` for `-` lines.

Go with **B** — lighter, matches our aesthetic.

```ts
// pseudo
function renderUnifiedDiff(diff: string): HTMLElement {
  const container = document.createElement('div');
  container.className = 'font-mono text-xs leading-5';
  for (const line of diff.split('\n')) {
    const row = document.createElement('div');
    if (line.startsWith('+++') || line.startsWith('---')) {
      row.className = 'text-ink-500';
    } else if (line.startsWith('+')) {
      row.className = 'bg-emerald-500/10 text-emerald-200';
    } else if (line.startsWith('-')) {
      row.className = 'bg-rose-500/10 text-rose-200';
    } else if (line.startsWith('@@')) {
      row.className = 'text-brand mt-1 mb-1';
    } else {
      row.className = 'text-ink-700';
    }
    row.textContent = line;
    container.appendChild(row);
  }
  return container;
}
```

## 5.4 — Link each commit to GitLab

Each row should link to the commit on the GitLab project:
```
${PUBLIC_GITLAB_BASE_URL}/${projectPathFromConfig}/-/commit/${sha}
```

Add a new env var if needed: `PUBLIC_GITLAB_PROJECT_PATH` (e.g. `thales/prompthub`). Document in README.

## 5.5 — Version tag inference

If a commit's subject contains a semver bump (heuristic: file's frontmatter `version` differs from the previous commit's version), show that version as a colored badge on the row.

This needs reading the historical version of the file at each commit — easy with `git show <sha>:<path>`.

## Acceptance criteria — Phase 5

- [ ] History tab present on every item with at least 1 commit.
- [ ] Commits listed newest-first.
- [ ] Diff expands inline with proper +/− coloring.
- [ ] Each commit links out to GitLab.
- [ ] Diffs > 50KB show "Too large, view on GitLab" instead.
- [ ] Version bumps are detected and shown as badges.

## Claude Code prompt — Phase 5

> Implement Phase 5. Extend `scripts/build-git-data.ts` to also produce `src/generated/diffs/<contentId>.json` containing capped per-commit unified diffs (max 50KB per diff). Add a "History (N)" tab to `src/pages/items/[id].astro` rendering a vertical timeline with author, relative date, subject, version badge if detected, and lazy-expandable inline diffs styled with custom Tailwind classes (no diff2html dependency). Add `PUBLIC_GITLAB_PROJECT_PATH` env var. Each commit row links to the GitLab commit page.

---

# Phase 6 — Activity feed `/activity`

**Goal.** A single page showing recent activity across the entire catalog: who contributed what, when. GitHub-style feed.

**Prerequisites.** Phase 2.

## 6.1 — Route

**File to create**: `src/pages/activity/index.astro`

## 6.2 — Layout

```
┌─────────────────────────────────────────────────┐
│  Activity                                        │
│  Recent contributions across the catalog.        │
│                                                  │
│  Filter:  [All ▾]  [All authors ▾]  [Last 30d ▾] │
│                                                  │
│  Today                                           │
│  ─────────────                                   │
│  [avatar] @jdupont  2h ago                       │
│  ✏  edited  Software Engineer Code Review        │
│            +12 −4 · v1.1.0                       │
│                                                  │
│  [avatar] @aleboeuf  5h ago                      │
│  ➕  added  GitLab Pipeline Skill                 │
│            +84 −0                                │
│                                                  │
│  Yesterday                                       │
│  ─────────────                                   │
│  ...                                             │
└─────────────────────────────────────────────────┘
```

Events grouped by day with sticky day headers.

## 6.3 — Event types

Derive from git data:
- `added` — file's first commit (`A` filter).
- `edited` — subsequent commits with insertions > 0 or deletions > 0.
- `renamed` — detected via `--follow` rename info.
- `deleted` — file no longer in HEAD but appeared in history.

Each event has an icon, color, and the title links to the item (if it still exists).

## 6.4 — Filters

- **Type filter**: All / Prompts / Rules / Skills / Roles / Collections.
- **Author filter**: All / specific @username.
- **Time range**: Last 7 days / 30 days / 90 days / All time.

All client-side, no server.

## 6.5 — Sidebar entry

Add **"Activity"** to the sidebar **Browse** section (between Roles/Tools/Business Areas and the Library section).

## 6.6 — Empty state

"No activity yet. Be the first to [contribute](/contribute)."

## Acceptance criteria — Phase 6

- [ ] `/activity` route present and linked from sidebar.
- [ ] Events grouped by relative day labels (Today / Yesterday / explicit date).
- [ ] Three filters work, client-side.
- [ ] Each event links to the item if still exists, otherwise greyed out with tooltip "Item deleted".
- [ ] Performance: 1000 events render in under 200ms.

## Claude Code prompt — Phase 6

> Implement Phase 6. Create `src/pages/activity/index.astro` rendering all events from `src/generated/activity.json`, grouped by day with sticky headers, with three client-side filters (event type, author, time range). Use the layout from the plan. Add an "Activity" entry to the sidebar Browse section. Each row shows avatar (from `authors.json`), username, relative date, action verb with icon, item title (linked), and insertion/deletion stats. Handle deleted items gracefully.

---

# Phase 7 — Author profiles `/authors/[username]`

**Goal.** A profile page per contributor with a GitHub-style contribution graph and their full catalog of contributions.

**Prerequisites.** Phase 2, Phase 6.

## 7.1 — Route

**File to create**: `src/pages/authors/[username]/index.astro`

**Static paths**: one per author from `getAllAuthors()`.

## 7.2 — Layout

```
┌────────────────────────────────────────────────────────────┐
│  [avatar]   Jean Dupont                                    │
│             @jdupont                                       │
│             Member since May 2026 · 47 contributions       │
│                                                            │
│  ──────────────────────────────────────────────────────    │
│  Contributions in the last year                            │
│                                                            │
│  [Contribution graph: 53 weeks × 7 days, mint intensity]   │
│                                                            │
│  Jan  Feb  Mar  Apr  May  Jun  Jul  Aug  Sep  Oct  Nov Dec │
│  ░ Less   ▒ ▓ ▒ █  More                                    │
│  ──────────────────────────────────────────────────────    │
│                                                            │
│  Badges                                                    │
│  [10 Prompts] [Polymath] [Curator] [Veteran]               │
│  ──────────────────────────────────────────────────────    │
│                                                            │
│  Contributions                                             │
│  [Prompts (32)] [Rules (8)] [Skills (5)] [Collections (2)] │
│                                                            │
│  • Software Engineer Code Review     edited 2 days ago     │
│  • GitLab MR Description Rule        added 2 months ago    │
│  • ...                                                     │
└────────────────────────────────────────────────────────────┘
```

## 7.3 — Contribution graph component

**File to create**: `src/components/ContributionGraph.astro`

- 53 columns × 7 rows of 11px squares with 2px gaps.
- Color scale: 0 commits → `surface.card`, 1 → `brand/15`, 2-3 → `brand/35`, 4-6 → `brand/65`, 7+ → `brand`.
- Hover shows tooltip with date + commit count.
- Built from `author.contributionsByDay`.

Implementation in pure SVG for crispness:
```astro
---
const days = generate53WeeksOfDates(); // helper
const intensity = (count: number): string => {
  if (count === 0) return 'rgb(255 255 255 / 0.035)';
  if (count <= 1) return 'rgb(101 228 173 / 0.2)';
  if (count <= 3) return 'rgb(101 228 173 / 0.4)';
  if (count <= 6) return 'rgb(101 228 173 / 0.7)';
  return 'rgb(101 228 173 / 1)';
};
---
<svg viewBox="0 0 700 100" class="w-full">
  {days.map((day, i) => (
    <rect
      x={Math.floor(i / 7) * 13}
      y={(i % 7) * 13}
      width="11"
      height="11"
      rx="2"
      fill={intensity(commitsByDay[day] ?? 0)}
      data-date={day}
      data-count={commitsByDay[day] ?? 0}
    />
  ))}
</svg>
```

Tooltip via a lightweight script listening to `mouseover` on rects.

## 7.4 — Badge logic

Computed at build time, stored in `authors.json` (extend Phase 2's script).

```ts
function computeBadges(author: Author): string[] {
  const badges: string[] = [];
  if (author.commitCount >= 1) badges.push('first-contribution');
  if (author.contentIds.length >= 10) badges.push('ten-prompts');
  if (Object.keys(author.contentByType).length >= 3) badges.push('polymath');
  if ((author.contentByType['collection'] ?? 0) >= 1) badges.push('curator');
  const ageMs = Date.now() - new Date(author.firstCommit).getTime();
  if (ageMs > 1000 * 60 * 60 * 24 * 180) badges.push('veteran');   // 6 months
  return badges;
}
```

**File to create**: `src/lib/badges.ts` with the badge registry:

```ts
export const badgeRegistry = {
  'first-contribution': {
    label: 'First Contribution',
    description: 'Made their first commit to the catalog.',
    icon: '🎉',
    tone: 'mint',
  },
  'ten-prompts': {
    label: '10 Prompts',
    description: 'Authored or edited 10+ catalog items.',
    icon: '📚',
    tone: 'mint',
  },
  'polymath': {
    label: 'Polymath',
    description: 'Contributed across 3+ content types.',
    icon: '🧠',
    tone: 'violet',
  },
  'curator': {
    label: 'Curator',
    description: 'Built at least one collection.',
    icon: '✨',
    tone: 'amber',
  },
  'veteran': {
    label: 'Veteran',
    description: '6+ months of activity.',
    icon: '🏛️',
    tone: 'slate',
  },
};
```

## 7.5 — "Mentioned by" reverse lookup

Link from each item page to the author profile: turn the existing `Author` row in the sidebar metadata into a link `<a href={withBase(\`/authors/${author}\`)}>`.

## Acceptance criteria — Phase 7

- [ ] `/authors/<username>/` builds for every non-bot author.
- [ ] Contribution graph renders correctly, with hover tooltips.
- [ ] Badges appear conditionally based on the rules above.
- [ ] Contributions list paginates after 50 items (or virtualizes).
- [ ] Item page Author field links to the profile.

## Claude Code prompt — Phase 7

> Implement Phase 7. Create `src/pages/authors/[username]/index.astro` generating one page per author from `getAllAuthors()`. Build `src/components/ContributionGraph.astro` as a pure SVG 53×7 heatmap with mint intensity scale and hover tooltips. Extend the Phase 2 build script to compute badges (`first-contribution`, `ten-prompts`, `polymath`, `curator`, `veteran`) per author. Create `src/lib/badges.ts` with the registry from the plan. Show badges, contributions grouped by type with tabs, and link the Author field on item pages to the profile.

---

# Phase 8 — Contribution badges + leaderboard `/contributors`

**Goal.** A discreet but visible community page. Shows top contributors of the month + all-time, with badges visible everywhere a user is mentioned.

**Prerequisites.** Phase 7.

## 8.1 — Route

**File to create**: `src/pages/contributors/index.astro`

## 8.2 — Layout

```
┌──────────────────────────────────────────────────────┐
│  Contributors                                         │
│  Recognizing the people building this catalog.        │
│                                                       │
│  [This month] [Last 6 months] [All time]              │
│                                                       │
│  🥇  @jdupont           14 contributions  [badges]    │
│  🥈  @aleboeuf          11                [badges]    │
│  🥉  @mlebreton         8                 [badges]    │
│      @cfontaine         5                 [badges]    │
│      ...                                              │
│                                                       │
│  Total contributors: 17                               │
└──────────────────────────────────────────────────────┘
```

The medal icons appear only for the top 3. Below that, plain rank.

## 8.3 — Badges component (shared across the app)

**File to create**: `src/components/BadgeList.astro`

Reusable component that takes a list of badge IDs and renders them as small pill icons with hover-tooltips. Used:
- On the author profile (Phase 7).
- On the contributors leaderboard (Phase 8).
- Next to the author name in the activity feed (Phase 6).
- Next to the author name in item history (Phase 5).

## 8.4 — Sidebar entry

Add "Contributors" to the sidebar Browse section.

## 8.5 — Soft, not aggressive

- No "points", no XP bar, no comparison shaming.
- Anyone with at least 1 commit is included.
- Bots filtered.
- Counts reflect commits, not lines (so a small typo fix counts the same as a 200-line skill).

## Acceptance criteria — Phase 8

- [ ] `/contributors/` route present and linked from sidebar.
- [ ] Three time-window tabs work client-side.
- [ ] Badges shown next to names everywhere applicable.
- [ ] Empty catalog → "No contributors yet" empty state.

## Claude Code prompt — Phase 8

> Implement Phase 8. Create `src/pages/contributors/index.astro` showing a ranked list of contributors with three time-window tabs (month / 6 months / all time). Top 3 get medal icons. Build `src/components/BadgeList.astro` as a reusable badge pill list with hover tooltips, and use it on author profile, leaderboard, activity feed, and item history wherever an author name is shown. Keep the design discreet and inclusive — every contributor with ≥1 commit appears.

---

# Phase 9 — Command palette overhaul (Raycast-style)

**Goal.** Cmd+K stops being just a search box. It becomes an action launcher: search items, but also navigate, copy, open, toggle.

**Prerequisites.** Phase 3 (for "Copy current prompt"), Phase 4 (for "Open in...").

## 9.1 — Architecture

**File to refactor**: `src/components/GlobalSearch.astro`

Move from a single Fuse instance over items to a **multi-source** palette:

```ts
interface PaletteEntry {
  id: string;
  kind: 'item' | 'action' | 'navigation' | 'author';
  title: string;
  subtitle?: string;
  icon?: string;
  keywords?: string[];     // additional search tokens
  shortcut?: string;       // e.g. 'g e'
  run: () => void | Promise<void>;
}
```

Build sources:
- **Items** — all `getAllExploreItems()`, each maps to `{ kind: 'item', run: () => navigate(item) }`.
- **Authors** — all `getAllAuthors()`.
- **Navigation** — fixed entries: Explore, Collections, Contribute, Roles, Tools, Areas, Activity, Contributors, Home.
- **Actions** — dynamic actions, contextual to the current page.

## 9.2 — Action registry

**File to create**: `src/lib/palette-actions.ts`

```ts
export const globalActions: PaletteEntry[] = [
  {
    id: 'random-prompt',
    kind: 'action',
    title: 'Random prompt',
    icon: '🎲',
    keywords: ['surprise', 'lucky'],
    shortcut: 'r',
    run: () => {
      const prompts = window.__promptHubData?.items.filter(i => i.type === 'prompt') ?? [];
      const random = prompts[Math.floor(Math.random() * prompts.length)];
      if (random) window.location.href = `/items/${random.id}/`;
    },
  },
  {
    id: 'toggle-compact',
    kind: 'action',
    title: 'Toggle compact view',
    icon: '↕',
    run: () => {
      const compact = localStorage.getItem('promptHub:compact') === 'true';
      localStorage.setItem('promptHub:compact', String(!compact));
      window.dispatchEvent(new Event('compact-changed'));
    },
  },
  {
    id: 'show-shortcuts',
    kind: 'action',
    title: 'Show keyboard shortcuts',
    icon: '⌨',
    shortcut: '?',
    run: () => window.dispatchEvent(new Event('open-shortcuts')),
  },
  // ... contextual actions added at runtime
];

export const itemPageActions = (itemId: string): PaletteEntry[] => [
  {
    id: 'copy-current-prompt',
    kind: 'action',
    title: 'Copy current prompt',
    icon: '📋',
    run: () => {
      const text = document.querySelector<HTMLElement>('[data-filled-output]')?.textContent ?? '';
      navigator.clipboard.writeText(text);
    },
  },
  {
    id: 'open-in-gitlab',
    kind: 'action',
    title: 'Open in GitLab',
    icon: '🦊',
    run: () => {
      const url = `${import.meta.env.PUBLIC_GITLAB_BASE_URL}/${import.meta.env.PUBLIC_GITLAB_PROJECT_PATH}/-/blob/main/content/.../${itemId}.md`;
      window.open(url, '_blank');
    },
  },
];
```

## 9.3 — UI changes

The palette now has sections:
```
┌─────────────────────────────────────────┐
│  🔍  [type to search...]            Esc │
├─────────────────────────────────────────┤
│  ACTIONS                                │
│  🎲  Random prompt              r       │
│  ↕   Toggle compact view                │
│  ⌨   Show keyboard shortcuts    ?       │
│                                          │
│  NAVIGATION                              │
│  →   Explore                    g e     │
│  →   Activity                   g a     │
│  →   Contributors               g c     │
│                                          │
│  ITEMS · 4                               │
│  📄  Software Engineer Code Review       │
│  📄  GitLab Pipeline Skill               │
│                                          │
│  AUTHORS                                 │
│  👤  @jdupont                            │
└─────────────────────────────────────────┘
```

Each section labeled, results from all sources merged via Fuse, but bucketed for display.

## 9.4 — Keyboard shortcuts cheatsheet

**File to create**: `src/components/ShortcutsModal.astro`

Triggered by `?` key (when no input focused) or by the palette action. Lists every shortcut:

| Shortcut       | Action                          |
| -------------- | ------------------------------- |
| Cmd/Ctrl + K   | Open command palette            |
| Esc            | Close palette/modal             |
| g h            | Go home                         |
| g e            | Go to Explore                   |
| g c            | Go to Collections               |
| g a            | Go to Activity                  |
| g r            | Go to Roles                     |
| g t            | Go to Tools                     |
| g k            | Go to Contributors              |
| g +            | Go to Contribute                |
| j / k          | Next / previous result          |
| Enter          | Open selected result            |
| r              | Random prompt                   |
| ?              | Show this cheatsheet            |
| c              | Copy current prompt             |

## 9.5 — Implementing `g x` shortcuts

A small state machine:
- On `keydown 'g'` (when no input focused), set `lastG = Date.now()`.
- On the next keypress within 1500ms, look up `g <key>` in the shortcut map.
- Reset after 1500ms.

Be careful to ignore when an `<input>`, `<textarea>` is focused.

## Acceptance criteria — Phase 9

- [ ] Cmd+K opens the palette with the three sections visible (Actions, Navigation, Items).
- [ ] Typing filters across all sources.
- [ ] All listed shortcuts work.
- [ ] `?` opens the cheatsheet modal.
- [ ] No shortcut fires while an input is focused.
- [ ] Mobile users (if any) can still use the palette via tap (no shortcuts shown there).

## Claude Code prompt — Phase 9

> Implement Phase 9. Refactor `src/components/GlobalSearch.astro` into a Raycast-style command palette with sectioned results: Actions, Navigation, Items, Authors. Build `src/lib/palette-actions.ts` with the global and contextual actions from the plan. Implement `g x` chord shortcuts via a 1500ms state machine, ignoring inputs. Create `src/components/ShortcutsModal.astro` triggered by `?` listing every shortcut. Add `Random prompt`, `Toggle compact view`, `Copy current prompt`, `Open in GitLab`, `Show shortcuts` as actions. Search across all sources via a single Fuse instance per source, bucketed for display.

---

# Phase 10 — Contribute UX: linter + autocomplete + confetti

**Goal.** Make `/contribute` feel like a tool that *helps you* write a good prompt, not a form to fill. Add a static linter, taxonomy autocomplete, and a celebration on successful submit.

**Prerequisites.** Phase 0, Phase 1.

## 10.1 — Static prompt linter

**File to create**: `src/lib/contribute-linter.ts`

A pure-function linter taking `{ frontmatter, body, type, existingTaxonomies }` and returning a list of issues:

```ts
interface LintIssue {
  level: 'error' | 'warning' | 'suggestion';
  field: string;
  message: string;
  fixHint?: string;
}

export function lintContribution(input: LintInput): LintIssue[] {
  const issues: LintIssue[] = [];

  // Summary length
  if (input.frontmatter.summary && input.frontmatter.summary.length < 40) {
    issues.push({
      level: 'suggestion',
      field: 'summary',
      message: `Summary is short (${input.frontmatter.summary.length} chars). Aim for 40–120 to give context.`,
    });
  }
  if (input.frontmatter.summary && input.frontmatter.summary.length > 200) {
    issues.push({
      level: 'warning',
      field: 'summary',
      message: 'Summary is over 200 chars; trim it for catalog scannability.',
    });
  }

  // Body: instruction verb detection
  if (input.type === 'prompt') {
    const verbs = ['review', 'generate', 'analyze', 'summarize', 'explain', 'write', 'translate', 'extract', 'classify', 'compare', 'evaluate', 'design', 'plan'];
    const hasVerb = verbs.some(v => new RegExp(`\\b${v}\\b`, 'i').test(input.body));
    if (!hasVerb) {
      issues.push({
        level: 'warning',
        field: 'body',
        message: 'No clear instruction verb detected. Prompts usually start with review/generate/analyze/...',
      });
    }
  }

  // Output section
  if (input.type === 'prompt' && !/^##\s+Output\b/m.test(input.body)) {
    issues.push({
      level: 'suggestion',
      field: 'body',
      message: 'Consider adding an `## Output` section describing the expected response format.',
    });
  }

  // Tags
  if (Array.isArray(input.frontmatter.tags) && input.frontmatter.tags.length > 8) {
    issues.push({
      level: 'warning',
      field: 'tags',
      message: `You have ${input.frontmatter.tags.length} tags. Aim for 3–6 — more dilutes navigation.`,
    });
  }

  // Unknown taxonomies
  for (const field of ['roles', 'tools', 'domains', 'businessAreas', 'tags'] as const) {
    const values = input.frontmatter[field];
    if (!Array.isArray(values)) continue;
    for (const v of values) {
      if (!input.existingTaxonomies[field].includes(v)) {
        issues.push({
          level: 'suggestion',
          field,
          message: `"${v}" is a new ${field.slice(0, -1)} value. Make sure it's intentional and not a near-duplicate.`,
        });
      }
    }
  }

  // Body length
  if (input.body.trim().length < 100) {
    issues.push({
      level: 'warning',
      field: 'body',
      message: 'Body is very short. Reusable assets benefit from context, examples, and edge cases.',
    });
  }

  // Variable consistency (in case user is writing variables by hand)
  if (Array.isArray(input.frontmatter.variables)) {
    const declared = new Set(input.frontmatter.variables.map((v: any) => v.name));
    const used = new Set([...input.body.matchAll(/\{\{\s*([a-z][a-z0-9_]*)\s*\}\}/g)].map(m => m[1]));
    for (const u of used) if (!declared.has(u)) {
      issues.push({ level: 'error', field: 'variables', message: `Body uses {{${u}}} but it's not declared in variables.` });
    }
    for (const d of declared) if (!used.has(d)) {
      issues.push({ level: 'warning', field: 'variables', message: `Variable "${d}" is declared but never used in the body.` });
    }
  }

  return issues;
}
```

## 10.2 — UI for the linter

Right sidebar of `/contribute`, below the existing validation panel:

```
┌─────────────────────────────────┐
│  ⚠  Suggestions                  │
│  ─────────────────────────────── │
│  ℹ Summary is short              │
│    Aim for 40–120 chars.         │
│                                  │
│  ⚠ No instruction verb           │
│    Body should start with        │
│    review / generate / analyze.  │
│                                  │
│  ℹ Add an `## Output` section    │
│                                  │
│  ─────────────────────────────── │
│  All looks good? Submit anyway.  │
└─────────────────────────────────┘
```

Color levels:
- error: rose, blocks submit.
- warning: amber, allows submit with a confirmation.
- suggestion: ink-500, advisory only.

Linter runs on every input change, debounced 300ms.

## 10.3 — Taxonomy autocomplete

Replace the comma-separated `<input type="text">` for `roles`, `tools`, `domains`, `businessAreas`, `tags`, `relatedItems`, `relatedTools`, `relatedBusinessAreas` with a **combobox** component.

**File to create**: `src/components/MultiCombobox.astro`

Behavior:
- Type to filter existing values.
- Enter or comma to commit the value as a pill.
- Backspace on empty input deletes the last pill.
- If the typed value doesn't exist, allow creating it (Enter still works) but flag it visually with a `(new)` mini-badge inside the pill.
- Source: pass in `options: TaxonomyEntry[]` from the page.

This single change alone will dramatically reduce taxonomy drift.

## 10.4 — Confetti on success

When the GitLab MR is created successfully (the `setSubmitState('success', ...)` branch), trigger:

1. Confetti — use a tiny vanilla lib like `canvas-confetti` (3KB gz).
2. Toast: "Welcome to the catalog 🎉" if this is the user's first contribution, else "Merge request created."
3. The "first contribution" detection: check `localStorage.getItem('promptHub:hasContributed')` — set it to `true` on success.

```ts
import confetti from 'canvas-confetti';

function celebrateSuccess(isFirst: boolean) {
  confetti({
    particleCount: isFirst ? 150 : 60,
    spread: 70,
    origin: { y: 0.6 },
    colors: ['#65e4ad', '#7ee7b7', '#ffffff'],
  });
  toast(isFirst ? 'Welcome to the catalog 🎉' : 'Merge request created.');
}
```

## 10.5 — Wizard mode (optional, recommended)

Convert the single long form into a 3-step wizard:

1. **Type & identity** — type cards + title + id + summary.
2. **Routing & metadata** — taxonomies + maturity + author + version + dates.
3. **Content** — body editor + variables + examples + linter + final preview.

A progress bar at the top. Back/Next buttons at the bottom. Form state persists across steps (it's the same form, just CSS-hidden sections).

🚦 Decide if you want this in V2 or V2.5. The linter and combobox have higher ROI; the wizard is nice but bigger work.

## Acceptance criteria — Phase 10

- [ ] Linter runs on every keystroke (debounced) and surfaces issues in real time.
- [ ] Errors block submit; warnings require a confirm; suggestions are advisory.
- [ ] Taxonomy fields are combobox-based, with autocomplete from existing values.
- [ ] New taxonomy values are visually marked as such.
- [ ] Successful submit triggers confetti.
- [ ] First-time contributors see a special toast.

## Claude Code prompt — Phase 10

> Implement Phase 10. Create `src/lib/contribute-linter.ts` with the linter rules from the plan and integrate it into `src/pages/contribute/index.astro` with a right-side issues panel updated on every change (300ms debounce). Build `src/components/MultiCombobox.astro` and replace every comma-separated text input on the contribute page with it (roles, tools, domains, businessAreas, tags, relatedItems, relatedTools, relatedBusinessAreas). On successful MR creation, trigger `canvas-confetti` and show a "Welcome to the catalog 🎉" toast if `localStorage.promptHub:hasContributed` is unset (then set it). Keep the form as a single page for now; the wizard refactor is optional.

---

# Phase 11 — Curated home page

**Goal.** Replace the current home with a hub that orients new visitors and surfaces value to returning users.

**Prerequisites.** Phase 2 (for "Recently added" and "Trending"), Phase 8 (for "Top contributors"), Phase 1 (for "Prompt of the day" picking from prompts).

## 11.1 — Layout

```
┌────────────────────────────────────────────────────────────────────┐
│                                                                    │
│   [Mascot illustration]                                            │
│                                                                    │
│   The Thales catalog for                                           │
│   reusable AI prompts, rules, and skills.                          │
│                                                                    │
│   [Browse the catalog]  [+ Contribute]                             │
│                                                                    │
│   123 items · 17 contributors · updated 2h ago                     │
│                                                                    │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  🎯 Prompt of the day                                              │
│  ┌──────────────────────────────────────┐                          │
│  │ Software Engineer Code Review        │                          │
│  │ Guides Codex through a focused...    │                          │
│  │ [Use it →]                           │                          │
│  └──────────────────────────────────────┘                          │
│                                                                    │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  🆕 Recently added                              See all →          │
│  [card] [card] [card] [card]                                       │
│                                                                    │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  🔥 Trending this month                          See activity →    │
│  [card] [card] [card] [card]                                       │
│  (items with the most commits in the last 30 days)                 │
│                                                                    │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  📦 Browse by collection                          See all →        │
│  [collection card] [collection card] [collection card]             │
│                                                                    │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  👥 Top contributors this month                  See all →         │
│  [@jdupont] [@aleboeuf] [@mlebreton]                              │
│                                                                    │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  📚 Browse by                                                      │
│  [Roles] [Tools] [Business Areas] [Domains]                        │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

## 11.2 — Implementation notes

**"Prompt of the day"** logic:
```ts
const today = new Date().toISOString().slice(0, 10);
const seed = [...today].reduce((s, c) => s + c.charCodeAt(0), 0);
const candidates = allPrompts.filter(p => p.maturity === 'validated' || p.maturity === 'reviewed');
const potd = candidates[seed % candidates.length];
```

**"Trending"** logic: count commits per item in the last 30 days from `activity.json`, sort desc, take top 4-6.

**"Recently added"**: items sorted by `createdAt` (from git, not frontmatter) desc, top 4-6.

## 11.3 — The mascot

Phase 13 introduces the mascot more formally. For now, leave a placeholder `/public/mascot/hero.svg` that can be a flat green logo variant. The mascot will replace it in Phase 13.

## 11.4 — Stats counter

Above the fold: live count animations using `IntersectionObserver` + a count-up function for the 3 numbers. Small touch, big "alive" feel.

## Acceptance criteria — Phase 11

- [ ] Home renders all six sections (Hero, POTD, Recent, Trending, Collections, Contributors, Browse-by).
- [ ] POTD is deterministic per-day.
- [ ] Trending uses 30-day commit count.
- [ ] Each "See all →" link goes to the right page.
- [ ] Counters animate on first scroll-into-view.
- [ ] Sub-1s load time (all data baked at build).

## Claude Code prompt — Phase 11

> Implement Phase 11. Rewrite `src/pages/index.astro` as the curated hub described in the plan: hero with mascot placeholder, stats counters with intersection-observer count-up, Prompt of the Day (deterministic per-day from validated/reviewed prompts), Recently Added (top 6 by git createdAt), Trending (top 6 by commit count in last 30 days, from `activity.json`), Browse Collections grid, Top Contributors of the month (from `authors.json`), Browse-by-taxonomy entry cards. Every section has a "See all →" link to the relevant page.

---

# Phase 12 — External references (NextGen CI use case)

**Goal.** Allow items to point at content maintained elsewhere (another GitLab repo, an external docs site) without duplicating it.

**Prerequisites.** Phase 1 (schema has `source` already defined).

## 12.1 — Build-time fetch

**File to create**: `scripts/fetch-external-sources.ts`

Walks all content files, looks for `source.type === 'external'` and `source.fetchAtBuild === true`, fetches the URL, and **overwrites the local body in memory** during the Astro content load.

**Approach**:
- Run as `prebuild` (after `build-git-data.ts`).
- Cache results in `src/generated/external-cache/<itemId>.md` keyed by URL+ETag.
- Re-fetch every build; if 4xx/5xx, fall back to the cached version with a warning. Build never fails because an external source is down.
- HTTP HEAD first for `If-None-Match`/`Last-Modified` to be polite.

For GitLab URLs, transform `https://gitlab.com/<group>/<repo>/-/blob/<branch>/<path>` → `https://gitlab.com/<group>/<repo>/-/raw/<branch>/<path>` automatically.

## 12.2 — UI on item pages

When `source.type === 'external'`, render a banner at the top of the item page:

```
┌───────────────────────────────────────────────────────────────┐
│  🔗  Maintained externally                                     │
│      This content is sourced from nextgen-ci, maintained by   │
│      @nextgen-ci-team. Last fetched 2h ago.                   │
│      [View canonical source →]  [Last 5 changes ↓]            │
└───────────────────────────────────────────────────────────────┘
```

- The banner uses a different accent (amber or sky) to distinguish from internal items.
- The "Edit" button on item header changes label to "Suggest edit at source" and links to the upstream repo's web editor.

## 12.3 — Search index

External content is included in Fuse.js exactly like internal content (the body is mirrored). Phase 3's variable playground works only if the external file declares variables in its frontmatter — otherwise the playground is hidden as for any non-variable item.

## 12.4 — History tab behavior

External items can't show git history of this repo (the file doesn't exist here, or is auto-generated). Two options:
- Hide the History tab.
- Or fetch the external file's git history from GitLab API at build (`/projects/<id>/repository/commits?path=...`) and bake it.

For V2: **hide the History tab for external items**. Show instead a small "View history on canonical source" link in the metadata sidebar. The full external history can come in V2.5.

## 12.5 — Example external item

`content/rules/nextgen-ci-api-rules.md`:

```yaml
---
id: nextgen-ci-api-rules
type: rule
title: NextGen CI — API Spec Rules
summary: Rules for defining REST APIs in NextGen CI projects. Maintained by the NextGen CI team.
roles:
  - software-engineer
tools:
  - Cursor
  - GitLab
domains:
  - software-engineering
businessAreas:
  - platform-engineering
tags:
  - api
  - rest
  - rules
maturity: validated
author: nextgen-ci-team
version: 2.3.0
createdAt: 2026-01-15T00:00:00.000Z
updatedAt: 2026-06-01T00:00:00.000Z
source:
  type: external
  url: https://gitlab.thales/nextgen-ci/-/blob/main/.cursor/rules/api-spec.md
  fetchAtBuild: true
  repo: nextgen-ci
  maintainer: nextgen-ci-team
---

<!-- Body is auto-fetched at build time. This stub is overwritten. -->
Loading from external source...
```

## 12.6 — Failure modes

- URL 404 → mark item as `degraded`, show warning banner "This item's source returned 404. Showing last cached version from <date>." Fall back to cache.
- URL > 1MB → refuse, log build warning, item displays an "Source too large; view canonical link" stub.
- Cache file missing AND fetch fails → render a clear error stub. Don't fail the build.

## Acceptance criteria — Phase 12

- [ ] Items with `source.type: external` are visible everywhere internal items are.
- [ ] Banner clearly distinguishes them.
- [ ] Edit button redirects to upstream.
- [ ] History tab hidden, replaced by canonical-source link.
- [ ] Cache works (offline build still produces site).
- [ ] At least one demo external item is in the catalog.

## Claude Code prompt — Phase 12

> Implement Phase 12. Create `scripts/fetch-external-sources.ts` running as a prebuild step, fetching content for any item with `source.type: external` + `fetchAtBuild: true`, caching to `src/generated/external-cache/`, with GitLab URL transformation (`/-/blob/` → `/-/raw/`), 1MB cap, and graceful failure (fall back to cache, never fail the build). On item pages, render an "Maintained externally" banner showing the repo, maintainer, last-fetched timestamp, with a "View canonical source" link. Replace the Edit button on external items with "Suggest edit at source". Hide the History tab for external items, replace with a canonical-source link. Add one example external rule (`content/rules/nextgen-ci-api-rules.md`) using a real public URL for the demo.

---

# Phase 13 — Polish: mascot, 404, onboarding coachmarks, konami

**Goal.** Add character to the product. None of these is essential; together they make the catalog feel cared-for.

**Prerequisites.** Phase 11 (home needs the mascot).

## 13.1 — The mascot

🚦 **Decision needed**: who designs it?
- Option A: commission a single SVG illustration externally and place it in `/public/mascot/`.
- Option B: ask an internal designer.
- Option C: use a generic placeholder (a friendly geometric shape with eyes) and iterate.

For the V2 ship, **C** is fine. Spec:

- Style: flat geometric, mint primary, off-white accents, dark background.
- Form: something hexagonal/diamond, matching the existing PromptHUB logo, given personality with eyes.
- Variants:
  - `hero.svg` — default greeting pose, used on the home.
  - `shrug.svg` — used on the 404.
  - `wave.svg` — used after a successful first contribution.
  - `wink.svg` — used in the Konami easter egg.
  - `loading.svg` — animated, used in skeletons.

Place under `/public/mascot/`. The component:

```astro
<!-- src/components/Mascot.astro -->
---
interface Props {
  variant?: 'hero' | 'shrug' | 'wave' | 'wink' | 'loading';
  size?: number;
}
const { variant = 'hero', size = 96 } = Astro.props;
---
<img src={`/mascot/${variant}.svg`} width={size} height={size} alt="" aria-hidden="true" />
```

## 13.2 — 404 page

**File to modify**: `src/pages/404.astro`

```
┌─────────────────────────────────────────┐
│                                         │
│         [Mascot shrugging]              │
│                                         │
│        404 — Nothing here.              │
│                                         │
│   This page doesn't exist (yet).        │
│                                         │
│   [🎲 Random prompt instead]            │
│   [→ Back to Explore]                   │
│                                         │
└─────────────────────────────────────────┘
```

The Random button uses the same logic as Phase 9's action.

## 13.3 — Onboarding coachmarks

First-time visitor only. Detection: `localStorage.getItem('promptHub:onboarded') !== 'true'`.

Three sequential tooltips:

1. **Sidebar search button** — "Press Cmd+K (or click here) to search anything fast."
2. **Filter panel on /explore** — "Filter by role, tool, domain, and more. Combine freely."
3. **Contribute link** — "Got a prompt that works? Share it with the team in a few clicks."

Each tooltip has a "Got it" button. After the third, set the localStorage flag. Provide a "Skip tour" link visible on the first tooltip.

**File to create**: `src/components/Coachmarks.astro` + matching client script.

Use a tiny library or hand-roll: position absolute, anchored to the target element, with a small arrow.

🚦 Don't trigger on the contribute page itself (would conflict). Trigger on `/explore` first visit.

## 13.4 — Konami code

Sequence: `↑ ↑ ↓ ↓ ← → ← → b a` (case-insensitive).

When detected, two flavors to pick from:
- **Flavor 1 — Retro terminal theme**: swap CSS variables to green-on-black phosphor look for the rest of the session. Add a tiny terminal-blink cursor on titles. Reversible by `Esc Esc`.
- **Flavor 2 — Mascot rave**: a fullscreen overlay where the mascot (in wink variant) bounces around with a few mint hearts. Dismissible by clicking anywhere.

Go with **2** — less disruptive, more memorable.

```ts
const sequence = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let index = 0;
document.addEventListener('keydown', (e) => {
  const expected = sequence[index];
  if (e.key === expected || e.key.toLowerCase() === expected) {
    index++;
    if (index === sequence.length) {
      triggerMascotRave();
      index = 0;
    }
  } else {
    index = 0;
  }
});
```

## 13.5 — Toast system (shared)

Several phases mention toasts (Phase 4 copy, Phase 10 confetti, Phase 13 mascot). Build one shared component now if not already:

**File to create**: `src/components/Toast.astro` + `src/lib/toast.ts`.

API: `toast('Copied!')` shows a 2s pill bottom-right.

## Acceptance criteria — Phase 13

- [ ] Mascot present in all 5 variants under `/public/mascot/`.
- [ ] 404 page redesigned and links work.
- [ ] First-visit coachmarks fire once and are skippable.
- [ ] Konami sequence triggers the rave overlay.
- [ ] Shared toast system in use across all phases.

## Claude Code prompt — Phase 13

> Implement Phase 13. Add 5 mascot SVG variants under `/public/mascot/` (hero, shrug, wave, wink, loading) — use simple flat-geometric placeholders if no design asset is provided, matching the mint brand color. Create `src/components/Mascot.astro`. Redesign `src/pages/404.astro` with the mascot, "Random prompt" and "Back to Explore" CTAs. Implement first-visit onboarding coachmarks on `/explore` (3 sequential tooltips, skippable, localStorage-gated). Add a Konami code easter egg triggering a "mascot rave" overlay. Build a shared toast system at `src/lib/toast.ts` and `src/components/Toast.astro`, used across the app (replace existing ad-hoc toasts).

---

# Phase 14 — Feedback via GitLab issues

**Goal.** Let users report problems with a prompt without infrastructure. Each item page gets a "Report an issue" button that opens a pre-filled GitLab issue.

**Prerequisites.** None (just env vars).

## 14.1 — The button

On every item page header, next to the existing Edit button:

```
[★ Favorite]  [✎ Edit]  [⚠ Report issue]
```

Clicking opens a new tab pointing at:

```
${PUBLIC_GITLAB_BASE_URL}/${PUBLIC_GITLAB_PROJECT_PATH}/-/issues/new?
  issue[title]=${encodeURIComponent('[Feedback] Software Engineer Code Review')}
  &issue[description]=${encodeURIComponent(template)}
  &issue[label_ids]=...        (optional, requires label IDs)
```

Issue templates in GitLab support `?issuable_template=feedback`, which we'll set up.

## 14.2 — Issue template file

**File to create**: `.gitlab/issue_templates/Feedback.md`

```markdown
<!-- Filled by the catalog. Do not remove the metadata block. -->

### Item

<!-- ITEM_METADATA_START -->
- **Item ID**: 
- **Item URL**: 
- **Version**: 
- **Maturity**: 
<!-- ITEM_METADATA_END -->

### What happened?

<!-- Describe what went wrong, what was confusing, or what you'd improve. -->

### Suggested fix (optional)

<!-- If you have a concrete suggestion, write it here. -->

### Environment

- Browser: 
- Date: 
- I was using the prompt in: <!-- e.g. Claude, Codex, etc. -->

/label ~"feedback"
```

The button fills the metadata block by passing `description=...` URL-encoded.

## 14.3 — Implementation

**File to create**: `src/components/ReportIssueButton.astro`

```astro
---
import { GITLAB_BASE_URL } from '@lib/config';
const PROJECT_PATH = import.meta.env.PUBLIC_GITLAB_PROJECT_PATH;

interface Props {
  itemId: string;
  itemTitle: string;
  itemVersion?: string;
  itemMaturity?: string;
}
const { itemId, itemTitle, itemVersion, itemMaturity } = Astro.props;

const itemUrl = `${import.meta.env.PUBLIC_SITE_URL}/items/${itemId}/`;
const description = `<!-- ITEM_METADATA_START -->
- **Item ID**: \`${itemId}\`
- **Item URL**: ${itemUrl}
- **Version**: ${itemVersion ?? 'n/a'}
- **Maturity**: ${itemMaturity ?? 'n/a'}
<!-- ITEM_METADATA_END -->

### What happened?

<!-- Describe what went wrong, what was confusing, or what you'd improve. -->`;

const url = `${GITLAB_BASE_URL}/${PROJECT_PATH}/-/issues/new?` +
  `issue[title]=${encodeURIComponent(`[Feedback] ${itemTitle}`)}&` +
  `issue[description]=${encodeURIComponent(description)}&` +
  `issuable_template=Feedback`;
---
<a class="ghost-action" href={url} target="_blank" rel="noopener noreferrer">
  <svg>...</svg>
  Report issue
</a>
```

## 14.4 — Soft handling when GitLab is not configured

If `PUBLIC_GITLAB_PROJECT_PATH` is not set, render the button as disabled with tooltip "GitLab project is not configured."

## 14.5 — Stretch: feedback counter

Build-time only: a job that queries the GitLab API for open issues labeled `feedback` and groups them by `Item ID` (parsed from issue body). Bake into `src/generated/feedback-counts.json`. Display a small badge `feedback · 2` next to the Report Issue button if the item has open feedback.

🚦 Stretch — do in V2.1 if needed.

## Acceptance criteria — Phase 14

- [ ] "Report issue" button on every item page.
- [ ] Opens GitLab new-issue page with title + description pre-filled.
- [ ] Issue template `.gitlab/issue_templates/Feedback.md` exists.
- [ ] Disabled with tooltip when GitLab is not configured.

## Claude Code prompt — Phase 14

> Implement Phase 14. Create `.gitlab/issue_templates/Feedback.md` with the structured template from the plan, and a reusable `src/components/ReportIssueButton.astro` that opens a pre-filled GitLab new-issue URL with `issuable_template=Feedback`, the item id/url/version/maturity baked into the description. Place the button on every item page next to Edit. Disable gracefully when `PUBLIC_GITLAB_PROJECT_PATH` is missing.

---

# Phase 15 — V2.5: MCP server + `mcp.json` export

**Goal.** Expose the catalog as a Model Context Protocol server so Thales developers can query their prompts from Claude Code, Cursor, or any MCP client.

**Prerequisites.** Everything else.

## 15.1 — `mcp.json` manifest at build time

The site already builds all the data needed. Just dump a single JSON describing the catalog:

**File to add** (output): `public/mcp/manifest.json`

Generated by `scripts/build-mcp-manifest.ts`:

```json
{
  "name": "prompthub",
  "version": "2.0.0",
  "description": "Thales reusable AI prompts, rules, skills.",
  "url": "${PUBLIC_SITE_URL}",
  "tools": [
    {
      "name": "search_prompts",
      "description": "Search the catalog by free text.",
      "inputSchema": {
        "type": "object",
        "properties": { "query": { "type": "string" } },
        "required": ["query"]
      }
    },
    {
      "name": "get_prompt",
      "description": "Retrieve a specific item by ID.",
      "inputSchema": {
        "type": "object",
        "properties": { "id": { "type": "string" } },
        "required": ["id"]
      }
    },
    {
      "name": "list_by_role",
      "description": "List items relevant to a role.",
      "inputSchema": {
        "type": "object",
        "properties": { "role": { "type": "string" } },
        "required": ["role"]
      }
    }
  ],
  "items": [/* same shape as ExploreItem, public fields only */]
}
```

## 15.2 — The MCP server package

**Directory to create**: `packages/mcp-server/`

A standalone Node package `@thales/prompthub-mcp` that:
- On startup, fetches `${PUBLIC_SITE_URL}/mcp/manifest.json` (or a configurable URL).
- Caches locally with TTL 1h.
- Implements the MCP tools above by querying the cached manifest with Fuse.js (same dependency as the site).
- Returns results as MCP `content` blocks.

`package.json`:
```json
{
  "name": "@thales/prompthub-mcp",
  "version": "0.1.0",
  "bin": "./dist/index.js",
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.0.0",
    "fuse.js": "^7.0.0"
  }
}
```

## 15.3 — Installation docs

Add to README:

```bash
# In Claude Code:
claude mcp add prompthub npx @thales/prompthub-mcp

# In Cursor / others: per their MCP config syntax.
```

## 15.4 — Publishing

🚦 **Decision**: publish to npm public, or to a Thales internal registry?

For inner-source: internal registry is cleaner. The CI job publishes the package on every tagged release of the main repo.

## Acceptance criteria — Phase 15

- [ ] `public/mcp/manifest.json` is built and contains all items.
- [ ] The MCP server package exists and passes its own tests.
- [ ] Documentation in README explains how to install in Claude Code.

## Claude Code prompt — Phase 15

> Implement Phase 15. Create `scripts/build-mcp-manifest.ts` producing `public/mcp/manifest.json` per the plan spec. Scaffold `packages/mcp-server/` as a standalone Node package `@thales/prompthub-mcp` using `@modelcontextprotocol/sdk`, with three tools (`search_prompts`, `get_prompt`, `list_by_role`) backed by Fuse.js over the fetched manifest. Add a publish step to `.gitlab-ci.yml` on tagged releases. Document installation in the main README.

---

# Appendix A — Final content schema (full reference)

```ts
// schemas/content.ts — full V2 shape

import { z } from 'zod';

const maturity = z.enum(['draft', 'reviewed', 'validated', 'deprecated']);

const variableSchema = z.object({
  name: z.string().regex(/^[a-z][a-z0-9_]*$/),
  label: z.string().min(1),
  type: z.enum(['text', 'textarea', 'select', 'number']).default('text'),
  default: z.string().optional(),
  options: z.array(z.string()).optional(),
  description: z.string().optional(),
  required: z.boolean().default(false),
}).refine(v => v.type !== 'select' || (v.options && v.options.length > 0), {
  message: 'select variables must define options',
});

const exampleSchema = z.object({
  label: z.string().min(1),
  values: z.record(z.string()),
});

const sourceSchema = z.object({
  type: z.enum(['internal', 'external']).default('internal'),
  url: z.string().url().optional(),
  fetchAtBuild: z.boolean().default(false),
  repo: z.string().optional(),
  maintainer: z.string().optional(),
}).refine(s => s.type === 'internal' || !!s.url, {
  message: 'external source requires url',
});

export const reuseAssetSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  type: z.enum(['prompt', 'rule', 'skill']),
  title: z.string().min(1),
  summary: z.string().min(1),
  roles: z.array(z.string()).default([]),
  tools: z.array(z.string()).default([]),
  domains: z.array(z.string()).default([]),
  businessAreas: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  maturity: maturity,
  author: z.string(),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  relatedItems: z.array(z.string()).optional(),
  variables: z.array(variableSchema).optional(),
  examples: z.array(exampleSchema).optional(),
  source: sourceSchema.optional(),
  // visibility is REMOVED in V2.
});

export const roleSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  summary: z.string().min(1),
  tags: z.array(z.string()).default([]),
  relatedTools: z.array(z.string()).default([]),
  relatedBusinessAreas: z.array(z.string()).default([]),
});

export const collectionSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  summary: z.string().min(1),
  roles: z.array(z.string()).default([]),
  tools: z.array(z.string()).default([]),
  domains: z.array(z.string()).default([]),
  businessAreas: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  items: z.array(z.string()).min(1),
  maturity: maturity,
});

export type ReuseAssetInput = z.infer<typeof reuseAssetSchema>;
export type RoleInput = z.infer<typeof roleSchema>;
export type CollectionInput = z.infer<typeof collectionSchema>;
```

---

# Appendix B — Design tokens & visual identity

**Palette**:
- Brand primary `#65e4ad`, soft hover `#7ee7b7`, muted `rgb(101 228 173 / 0.1)`.
- Surface base `#111111`, raised `#171717`, card `rgb(255 255 255 / 0.035)`, border `rgb(255 255 255 / 0.1)`.
- Ink 900 `#ededed`, 700 `rgb(237 237 237 / 0.68)`, 500 `rgb(237 237 237 / 0.5)`, 300 `rgb(237 237 237 / 0.35)`.
- Type accents (badges): prompt sky, rule amber, skill mint, collection violet, role slate.
- Status: success mint, warning amber, error rose.

**Typography**: Inter, three sizes — `text-sm` 0.875rem / 1.5 lh for body, `text-base` 1rem / 1.6 for prose, `text-3xl` 1.875rem for page titles.

**Spacing**: Tailwind defaults, but `gap-3 / gap-4 / gap-6` is the standard cadence.

**Cards**: `rounded-lg border border-white/10 bg-white/[0.035] shadow-sm` + hover `bg-white/[0.065]`.

**Eyebrows**: 11px, uppercase, `tracking-[0.2em]`, white/50.

**Mascot**: see Phase 13.

**Iconography**: bring in Lucide for consistency. Replace ad-hoc inline SVGs with `lucide-astro` (or copy individual SVGs to avoid a runtime dependency).

---

# Appendix C — File structure after V2

```
prompthub/
├── .gitlab/
│   └── issue_templates/
│       └── Feedback.md                     [Phase 14]
├── .gitlab-ci.yml                          [Phase 0, 2]
├── astro.config.mjs                        [Phase 0]
├── tailwind.config.mjs                     [Phase 0]
├── content/                                (markdown — unchanged tree)
├── docs/                                   (existing)
├── packages/
│   └── mcp-server/                         [Phase 15]
├── public/
│   ├── favicon.png
│   ├── logo.png
│   ├── icons/                              [Phase 4]
│   │   ├── claude.svg
│   │   ├── chatgpt.svg
│   │   └── ...
│   ├── mascot/                             [Phase 13]
│   │   ├── hero.svg
│   │   ├── shrug.svg
│   │   ├── wave.svg
│   │   ├── wink.svg
│   │   └── loading.svg
│   ├── mcp/
│   │   └── manifest.json                   [Phase 15]
│   ├── robots.txt                          [Phase 0]
│   └── sitemap-index.xml                   (generated)
├── schemas/
│   └── content.ts                          [Phase 1]
├── scripts/
│   ├── validate-content.ts                 [Phase 1]
│   ├── build-git-data.ts                   [Phase 2]
│   ├── fetch-external-sources.ts           [Phase 12]
│   └── build-mcp-manifest.ts               [Phase 15]
└── src/
    ├── components/
    │   ├── Badge.astro
    │   ├── BadgeList.astro                 [Phase 8]
    │   ├── Breadcrumbs.astro               [Phase 0]
    │   ├── CollectionCard.astro
    │   ├── ContributionGraph.astro         [Phase 7]
    │   ├── Coachmarks.astro                [Phase 13]
    │   ├── CustomSelect.astro
    │   ├── EmptyState.astro
    │   ├── FavoriteButton.astro
    │   ├── FilterPanel.astro
    │   ├── GitLabAuthStatus.astro
    │   ├── GlobalSearch.astro              [Phase 9, big rewrite]
    │   ├── GroupedItems.astro
    │   ├── ItemCard.astro
    │   ├── ItemGrid.astro
    │   ├── LoginButton.astro
    │   ├── LogoutButton.astro
    │   ├── Mascot.astro                    [Phase 13]
    │   ├── MultiCombobox.astro             [Phase 10]
    │   ├── PromptPlayground.astro          [Phase 3]
    │   ├── ReportIssueButton.astro         [Phase 14]
    │   ├── SearchBar.astro
    │   ├── SectionHeader.astro
    │   ├── ShortcutsModal.astro            [Phase 9]
    │   ├── SiteFooter.astro
    │   ├── SiteSidebar.astro               [Phase 0, 6, 8]
    │   ├── TaxonomyCard.astro
    │   └── Toast.astro                     [Phase 13]
    ├── generated/                          (gitignored)
    │   ├── git-history.json                [Phase 2]
    │   ├── authors.json                    [Phase 2]
    │   ├── activity.json                   [Phase 2]
    │   ├── avatars.json                    [Phase 2]
    │   ├── diffs/<id>.json                 [Phase 5]
    │   └── external-cache/<id>.md          [Phase 12]
    ├── layouts/
    │   └── BaseLayout.astro
    ├── lib/
    │   ├── badges.ts                       [Phase 7]
    │   ├── config.ts
    │   ├── content.ts
    │   ├── contribute-linter.ts            [Phase 10]
    │   ├── exporters.ts                    [Phase 4]
    │   ├── external-targets.ts             [Phase 4]
    │   ├── git.ts                          [Phase 2]
    │   ├── gitlabApi.ts
    │   ├── gitlabAuth.ts
    │   ├── navigation.ts
    │   ├── palette-actions.ts              [Phase 9]
    │   ├── search.ts
    │   ├── toast.ts                        [Phase 13]
    │   └── url.ts                          [Phase 0]
    ├── pages/
    │   ├── 404.astro                       [Phase 13]
    │   ├── index.astro                     [Phase 11]
    │   ├── activity/index.astro            [Phase 6]
    │   ├── authors/[username]/index.astro  [Phase 7]
    │   ├── areas/[businessArea].astro
    │   ├── areas/index.astro
    │   ├── auth/callback.astro
    │   ├── collections/[id].astro
    │   ├── collections/index.astro
    │   ├── contribute/index.astro          [Phase 10]
    │   ├── contributors/index.astro        [Phase 8]
    │   ├── docs/[slug].astro
    │   ├── explore/index.astro
    │   ├── items/[id].astro                [Phases 3, 4, 5, 12, 14]
    │   ├── roles/[role].astro
    │   ├── roles/index.astro
    │   ├── tools/[tool].astro
    │   └── tools/index.astro
    ├── styles/
    │   └── global.css
    └── types/
        ├── content.ts                      [Phase 1]
        └── git.ts                          [Phase 2]
```

---

# Appendix D — Suggested example content for new fields

Beyond the migrated `software-engineer-code-review.md` in Phase 1, seed the catalog with:

1. **A second prompt with variables**: `product-owner-story-refinement.md` → variables `audience`, `raw_need`, `acceptance_format`.
2. **A skill with variables**: `codex-implementation-skill.md` → variables `target_file`, `language`, `style_guide`.
3. **An external rule** (Phase 12 demo): `nextgen-ci-api-rules.md` with `source.type: external` pointing to a real public file.
4. **A collection mixing internal and external**: `delivery-readiness-kit.md` referencing both.

These give every later phase real content to demonstrate.

---

# Suggested execution order & rough effort

| Phase | Title                                         | Effort | Depends on   |
| ----- | --------------------------------------------- | ------ | ------------ |
| 0     | Foundation cleanup                            | S      | —            |
| 1     | Schema evolution                              | S      | 0            |
| 2     | Git-powered build pipeline                    | M      | 0            |
| 3     | Variable templating playground                | L      | 1            |
| 4     | "Open in..." + Export formats                 | S      | 3            |
| 5     | Prompt history timeline + diff viewer         | M      | 2            |
| 6     | Activity feed                                 | S      | 2            |
| 7     | Author profiles                               | M      | 2            |
| 8     | Contribution badges + leaderboard             | S      | 7            |
| 9     | Command palette overhaul                      | M      | 3, 4         |
| 10    | Contribute UX: linter + autocomplete + confetti | M    | 1            |
| 11    | Curated home page                             | M      | 2, 8         |
| 12    | External references                           | M      | 1, 2         |
| 13    | Polish: mascot, 404, coachmarks, konami       | M      | 11           |
| 14    | Feedback via GitLab issues                    | S      | —            |
| 15    | V2.5: MCP server                              | M      | All          |

Total V2 (phases 0-14): roughly **3–5 weeks** for a single dev at a reasonable pace using Claude Code.

---

# Final notes for working with Claude Code

1. **Paste one phase at a time.** Each "Claude Code prompt" at the end of a phase is intentionally self-contained.
2. **Commit per phase.** A clean MR per phase makes review and rollback trivial.
3. **Run AC before merging.** Don't take Claude's word for it — run the build, click around, copy a prompt, fire a Konami.
4. **Keep this doc in `docs/V2_PLAN.md`** of the repo so it's versioned and accessible.
5. **Use the schemas as the contract.** When in doubt about a field's meaning, look at Appendix A.
6. **The 🚦 markers are decision points** you may want to revisit before kicking off the corresponding phase.
