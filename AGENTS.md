# CLAUDE.md — PromptHUB V2

## Project context

PromptHUB is an internal Thales catalog of reusable AI assets: prompts, rules, skills, roles, collections.

Developed locally → pushed to a public GitHub repo for portability → mirrored into an internal GitLab instance → deployed to GitLab Pages.

**Hard constraints (do not break)**:

- Fully static. No backend, no database, no server-side runtime.
- All persistent state lives in Git (Markdown files + frontmatter).
- Build must work without network access except for explicitly opted-in external source fetching.
- The site must still build and run without any GitLab configuration.
- GitHub→GitLab portability must be preserved at all times.

## Authoritative documents

- **`docs/V2_PLAN.md`** is the spec for all current work. When unsure about a feature's behavior, consult it.
- **Appendix A of the plan** is the canonical content schema.
- **Appendix B** holds design tokens.
- This `CLAUDE.md` is the everyday operating rules.

If this file and `docs/V2_PLAN.md` ever disagree, the plan wins. Flag the inconsistency in the MR.

## Tech stack

Use:

- Astro (static site generation)
- TypeScript strict mode
- Tailwind CSS with the `brand` / `surface` / `ink` token aliases
- Zod for content validation
- Markdown/MDX for content
- Fuse.js for client-side search
- `canvas-confetti` (the only celebration dependency)
- Lucide for icons (prefer over inline SVG)

Avoid:

- Backend code of any kind
- Heavy UI frameworks (React/Vue/etc.) — Astro components + plain TS only
- State management libraries (use signals / event bus / sessionStorage / localStorage)
- New runtime dependencies without justification
- Vendor lock-in
- Secrets in the repo

## Repository structure

```txt
src/
  components/     reusable UI
  layouts/        page shells
  lib/            pure logic, helpers, data access
  pages/          routes
  types/          TS-only type declarations
  generated/      GIT-IGNORED, rebuilt every prebuild
  styles/
content/
  prompts/  rules/  skills/  roles/  collections/
schemas/          Zod schemas (single source of truth)
scripts/          build-time Node scripts (prebuild jobs)
docs/             user-facing docs, including V2_PLAN.md
public/           static assets, icons, mascot
packages/         standalone packages (e.g. MCP server)
.gitlab/          issue templates, CI helpers
```

## Content model

One Markdown file per item. **Never** a JSON registry.

Frontmatter is validated by Zod schemas in `schemas/content.ts`. The canonical shape is in **Appendix A of `docs/V2_PLAN.md`**. Key facts:

- `id`: unique, kebab-case, regex `^[a-z0-9-]+$`.
- `type`: `prompt | rule | skill` (collections and roles have their own schemas).
- `maturity`: `draft | reviewed | validated | deprecated`.
- `version`: strict semver `\d+\.\d+\.\d+`.
- `createdAt` / `updatedAt`: ISO datetime with timezone.
- **`visibility` field has been removed in V2** — do not reintroduce it.
- New optional fields: `variables[]`, `examples[]`, `source` (see plan §1 and Appendix A).
- `author` is a string treated as a GitLab username for profile linkage.

When the body contains `{{var_name}}` placeholders, the corresponding variable **must** be declared in `variables[]`. This is enforced by `scripts/validate-content.ts`.

## Build pipeline (V2)

The build has two prebuild steps **in this order**:

1. `scripts/build-git-data.ts` — walks `git log` and emits `src/generated/{git-history,authors,activity,avatars}.json` + `src/generated/diffs/<id>.json`.
2. `scripts/fetch-external-sources.ts` — for items with `source.type: external` + `fetchAtBuild: true`, fetches the upstream content and caches it under `src/generated/external-cache/`.

Both must:

- Never fail the build because of network or git issues. Always fall back to cached data with a warning.
- Write nothing outside `src/generated/`.

`src/generated/` is **gitignored**. Never commit anything in it. Never read it directly from a page — go through `src/lib/git.ts` and friends.

GitLab CI must set `GIT_DEPTH: "0"` for the build job so the full history is available.

## Routing rules

- **Every internal link must go through `withBase()` from `src/lib/url.ts`.** Hardcoded `href="/explore"` is a bug. The site must work at both root and sub-path deployments.
- All Astro pages live under `src/pages/`. New pages are kebab-case directory names with `index.astro` (e.g. `src/pages/contributors/index.astro`).
- Dynamic routes use bracketed params and `getStaticPaths()`.
- Trailing slashes everywhere (`/explore/` not `/explore`).

## GitLab integration

GitLab is **optional**. The app must still build, run, and let users browse + copy + download Markdown without it.

Required env vars (all `PUBLIC_*`, no secrets):

```txt
PUBLIC_SITE_URL
PUBLIC_SITE_BASE
PUBLIC_GITLAB_BASE_URL
PUBLIC_GITLAB_PROJECT_ID
PUBLIC_GITLAB_PROJECT_PATH    # NEW in V2 — for commit/issue/blob links
PUBLIC_GITLAB_CLIENT_ID
PUBLIC_GITLAB_REDIRECT_URI
```

OAuth uses Authorization Code Flow with PKCE. **No client secret is ever sent to the browser. No backend exchanges anything.**

Keep GitLab-specific code isolated in:

```txt
src/lib/config.ts
src/lib/gitlabAuth.ts
src/lib/gitlabApi.ts
```

Do not scatter GitLab API calls elsewhere.

## Language

The entire UI is **English**. No French strings in `src/`. Content files may contain any language, but UI labels, button text, page titles, and code comments are EN.

## Design system

Use the Tailwind token aliases (defined in `tailwind.config.mjs`):

- Colors: `brand`, `brand-soft`, `brand-muted`, `brand-ring`, `surface`, `surface-raised`, `surface-card`, `surface-border`, `ink-900 / 700 / 500 / 300`.
- **Do not hardcode `#65e4ad`** in new code. Use `bg-brand`, `text-brand`, `border-brand/35`, etc.
- Typed badge variants (prompt/rule/skill/collection/role) are already defined in `Badge.astro` — reuse, don't recreate.
- Icons: prefer Lucide imports. Avoid copy-pasting inline SVGs unless it's a one-off mascot/illustration.

Toasts go through `src/lib/toast.ts` (`toast('Copied!')`). Do not build per-page toast implementations.

## Code quality rules

Always:

- TypeScript strict mode, no `any` except in narrow third-party boundaries.
- Validate external/input data with Zod.
- Keep functions small. Prefer pure helpers in `src/lib/` over inline logic in `.astro` files.
- Handle loading, empty, and error states explicitly.
- Use the shared `EmptyState`, `Toast`, `MultiCombobox`, `Mascot`, `BadgeList` components — don't reinvent them.
- Persist UI preferences (compact mode, view history, favorites, playground state) in `localStorage` / `sessionStorage` with a `promptHub:*` key prefix.
- Make `keydown` listeners check focus context: never fire keyboard shortcuts when an `<input>`, `<textarea>`, or `[contenteditable]` is focused.

Never:

- Commit secrets, tokens, or `.env` files.
- Log access tokens to console.
- Bypass Zod validation in `scripts/validate-content.ts`.
- Introduce backend code or any server-side runtime.
- Introduce a database, even a "small" one.
- Add a dependency without writing one line in the MR description explaining why.
- Use `eval`, `new Function`, or `dangerouslySetInnerHTML`-equivalent patterns.

## UI/UX principles

Build for a 100% desktop audience. Mobile is not a target in V2.

The design language is **dark, dense, professional, slightly playful**. Reference points: Supabase, Linear, Vercel dashboard.

Prioritize:

- Clear navigation, predictable layout per page type.
- Generous spacing inside cards, tight spacing between cards.
- Strong empty states with a CTA when applicable.
- Keyboard-first power-user interactions (`Cmd+K`, `g x` chords, `?` cheatsheet).
- Consistent badges, consistent verb iconography.
- Subtle delight (confetti on first contribution, mascot on 404, konami easter egg) — never blocking, never noisy.

Avoid:

- Decorative animations that loop continuously.
- Empty page sections (collapse them instead of showing zero-state grids).
- Multi-modal UI with conflicting interactions.
- Page-level redirects when an inline state would do.

## Contribution workflow

Three modes — all three must work:

1. **From `/contribute`**: form generates Markdown, optional submit to GitLab → branch + commit + MR.
2. **Manual**: clone, add a `.md` under the right folder, run `npm run validate:content`, open a PR/MR.
3. **External reference**: add a stub Markdown with `source.type: external` pointing at another repo. Body is mirrored at build time.

Never commit directly to `main`. Branch naming for auto-generated contributions:

```txt
contribution/<type>/<id>-<timestamp>
```

## Verification before finishing a task

# Dev server is already running

A `npm run dev` is permanently running in a separate terminal on the developer's
machine, with HMR active. **Do not start, restart, or attempt to run `npm run dev`
yourself.** Do not run `npm run build` or `npm run preview` at the end of a task
"just to check" either — the developer watches the dev server and will report any
runtime issue directly.

You may still run, on demand and only when relevant to the change you just made:

- `npm run lint`
- `npm run validate:content`
- `npx tsc --noEmit` (for a quick type check without a full build)

Run `npm run build` only when:
- the task explicitly involves the build pipeline (e.g. `prebuild` scripts, CI config), or
- the developer explicitly asks for a build verification.

If you suspect a runtime bug, describe the symptom and ask the developer to check
in their running dev server rather than spinning up your own.


## Definition of done

A task is done only when:

- Implementation matches the relevant phase spec in `docs/V2_PLAN.md`.
- All acceptance criteria from the phase pass.
- Types are clean, no new `any`.
- All three `npm run` commands above pass, including the sub-path build.
- Documentation under `docs/` is updated if behavior visible to users or contributors changed.
- README is updated if env vars, scripts, or setup steps changed.
- No secrets introduced, no logging of tokens, no commit to `main`.
- GitHub→GitLab portability preserved (no hardcoded company URLs, no required GitLab to build).
- The MR description references the phase number (e.g. "Implements V2 Plan Phase 5").

## How to interact with the V2 plan

When asked to implement a phase:

1. Re-read the phase section in `docs/V2_PLAN.md` end to end before writing code.
2. Re-read **Appendix A** if the change touches the content schema.
3. Note 🚦 markers in the phase — they are decision points; flag them in the MR instead of silently picking one.
4. If the phase prompt and this CLAUDE.md disagree, the plan phase wins. Flag the inconsistency.
5. Don't scope-creep into the next phase. One phase = one MR.