# AI Reuse Library

AI Reuse Library is a static internal catalog for reusable AI assets: prompts, rules, skills, roles, and collections.

The project is designed for teams that want a searchable and structured AI knowledge base without a backend, database, or mandatory external runtime service. It can be developed on GitHub, mirrored into GitLab, and deployed with GitLab Pages.

## Project Goal

The goal is to help technical and semi-technical users find, reuse, improve, and contribute AI working assets in a controlled way.

Users can:

- browse by role, tool, business area, domain, tag, type, and maturity
- search across titles, summaries, metadata, and Markdown bodies
- view item details with metadata and related items
- generate valid Markdown contributions from the UI
- optionally submit contributions to GitLab as merge requests

The site remains fully static. GitLab is used only for optional contribution workflows.

## Technical Stack

- Astro for static site generation
- TypeScript for typed application code
- Tailwind CSS for styling
- Zod for content validation
- Markdown/MDX files for content
- Fuse.js for client-side search
- GitLab OAuth PKCE and GitLab REST API for optional contribution merge requests
- GitLab Pages for deployment

## Architecture

Content lives in the repository as Markdown files. Build-time code reads those files, validates their frontmatter, normalizes metadata, and generates static pages.

The main layers are:

- `content/`: source Markdown files
- `schemas/`: Zod schemas for content validation
- `scripts/validate-content.ts`: CI-friendly validation script
- `src/lib/content.ts`: typed content index and taxonomy helpers
- `src/lib/search.ts`: Fuse.js search helpers
- `src/lib/gitlabAuth.ts`: browser-only OAuth PKCE flow
- `src/lib/gitlabApi.ts`: browser-only GitLab API client
- `src/pages/`: static and dynamic Astro routes
- `src/components/`: reusable UI components

No backend, server-side runtime, or database is required.

## Folder Structure

```txt
src/
src/components/
src/layouts/
src/pages/
src/lib/
src/types/
content/prompts/
content/rules/
content/skills/
content/roles/
content/collections/
schemas/
scripts/
docs/
public/
```

## Content Model

Each content item is one Markdown file with YAML frontmatter.

Prompt, rule, and skill files share the asset schema:

```yaml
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
version: 1.0.0
createdAt: 2026-05-22T00:00:00.000Z
updatedAt: 2026-05-22T00:00:00.000Z
relatedItems:
  - gitlab-mr-description-rule
```

Details are documented in [docs/content-model.md](docs/content-model.md).

## Content Examples

### Prompt

Path:

```txt
content/prompts/software-engineer-code-review.md
```

Use a prompt when the reusable asset is an instruction a user can run with an AI assistant.

### Rule

Path:

```txt
content/rules/gitlab-mr-description-rule.md
```

Use a rule when the reusable asset defines a standard, checklist, or constraint.

### Skill

Path:

```txt
content/skills/codex-implementation-skill.md
```

Use a skill when the reusable asset describes a repeatable workflow or capability.

### Role

Path:

```txt
content/roles/software-engineer.md
```

Use a role to describe a user group and connect it to tools and business areas.

### Collection

Path:

```txt
content/collections/delivery-readiness-kit.md
```

Use a collection to group related prompts, rules, and skills into a guided path.

## Local Setup

Install dependencies:

```bash
npm install
```

Start the local development server:

```bash
npm run dev
```

Preview production output:

```bash
npm run build
npm run preview
```

## Scripts

```bash
npm run dev
npm run build
npm run preview
npm run lint
npm run format
npm run validate:content
```

Before opening a merge request, run:

```bash
npm run lint
npm run validate:content
npm run build
```

## Add Content Manually

1. Choose the right folder under `content/`.
2. Create one Markdown file per item.
3. Use a unique kebab-case `id`.
4. Fill the YAML frontmatter.
5. Write the Markdown body.
6. Run validation:

```bash
npm run validate:content
```

The validator fails on invalid frontmatter, duplicate IDs, invalid dates, invalid semver versions, missing references, and collection items that do not exist.

## Add Content From the Interface

Open:

```txt
/contribute
```

The contribution builder supports:

- choosing `prompt`, `rule`, `skill`, `role`, or `collection`
- type-specific guidance, field groups, and Markdown body templates
- dynamic fields that match the selected Zod schema
- client-side Zod validation
- automatic kebab-case ID generation
- Markdown preview
- copy Markdown
- download `.md`
- recommended target path
- optional GitLab MR submission

Without GitLab configuration, users can still copy or download the Markdown file and add it manually.

## Automatic GitLab Merge Requests

When GitLab OAuth and project configuration are available, `/contribute` can submit a valid item directly to GitLab.

The flow is:

1. User signs in with GitLab.
2. User creates valid Markdown in `/contribute`.
3. App creates a branch:

```txt
contribution/<type>/<id>-<timestamp>
```

4. App creates or updates the Markdown file on that branch.
5. App opens a merge request targeting `main`.
6. App displays the merge request link.

The app never commits directly to `main`.

If a target file already exists, the user can either choose a new ID or create a merge request that modifies the existing file.

## GitLab OAuth Configuration

The frontend uses Authorization Code Flow with PKCE. No client secret is used in the browser.

Create a GitLab OAuth application with these scopes:

```txt
read_user api
```

Use this callback locally:

```txt
http://localhost:4321/auth/callback/
```

Use this callback in GitLab Pages:

```txt
https://<your-pages-host>/auth/callback/
```

More details are in [docs/gitlab-oauth.md](docs/gitlab-oauth.md).

## Environment Variables

All variables are public, build-time, and safe to expose. No secret is required.

Site configuration (used by every deployment):

```txt
PUBLIC_SITE_URL=https://<group>.gitlab.io
PUBLIC_SITE_BASE=/<project>/
```

Use `PUBLIC_SITE_BASE=/` when serving from a root domain (e.g. a custom Pages domain).

GitLab integration (optional, enables `/contribute` merge requests):

```txt
PUBLIC_GITLAB_BASE_URL=https://gitlab.com
PUBLIC_GITLAB_PROJECT_ID=<project-id>
PUBLIC_GITLAB_PROJECT_PATH=<group>/<project>
PUBLIC_GITLAB_CLIENT_ID=<oauth-application-id>
PUBLIC_GITLAB_REDIRECT_URI=http://localhost:4321/auth/callback/
```

Do not commit `.env` files. The OAuth Client Secret is not needed by the browser flow and must not be exposed.

## GitLab CI/CD and Pages

The pipeline in `.gitlab-ci.yml` has four stages:

```txt
install
validate
build
deploy
```

Jobs:

- `install`: runs `npm ci` with a cache keyed on `package-lock.json`
- `lint` and `validate_content`: parallel validation jobs
- `build`: runs `astro check && astro build` and produces `dist/`
- `pages`: publishes GitLab Pages directly from `dist/` via `publish: dist` (GitLab 16.1+)

Pipelines run on branch pushes and merge requests. Jobs declare `interruptible: true` so newer commits cancel older runs, and a `workflow:` rule prevents duplicate pipelines when a branch with an open MR is updated.

The pipeline fails when content is invalid, IDs are duplicated, or a collection references a missing item.

Full deployment details, runner expectations, and base path setup are documented in [docs/ci-cd.md](docs/ci-cd.md).

## Naming Rules

- IDs must be unique across all content.
- IDs must be kebab-case.
- File names should match IDs.
- Prompt files must live in `content/prompts/`.
- Rule files must live in `content/rules/`.
- Skill files must live in `content/skills/`.
- Role files must live in `content/roles/`.
- Collection files must live in `content/collections/`.
- Versions must be semver, for example `1.0.0`.
- Dates must be ISO date-time strings with timezone.

## Contribution Best Practices

- Keep summaries short and useful.
- Use roles, tools, domains, business areas, and tags consistently.
- Prefer clear Markdown over long prose.
- Link related items when it helps navigation.
- Do not add secrets, tokens, customer data, or private credentials.
- Use `draft` for new or unreviewed content.
- Use `reviewed` only after a human review.
- Use `validated` only when the asset has been tested in real work.
- Use `deprecated` for content that should remain visible but no longer be preferred.

## Content Maturity

```txt
draft       New or experimental content.
reviewed    Human-reviewed and ready for normal reuse.
validated   Proven in real workflows.
deprecated  Retained for history but no longer recommended.
```

## Roadmap

- Improve contribution edit mode for existing items.
- Add richer Markdown preview in `/contribute`.
- Add maintainer dashboards for draft and deprecated items.
- Add optional taxonomy governance reports.
- Add import/export helpers for migration between GitHub and GitLab.
- Add automated broken-reference and taxonomy drift reports.

## Additional Documentation

- [CONTRIBUTING.md](CONTRIBUTING.md)
- [docs/content-model.md](docs/content-model.md)
- [docs/gitlab-oauth.md](docs/gitlab-oauth.md)
- [docs/ci-cd.md](docs/ci-cd.md)
- [docs/maintainers.md](docs/maintainers.md)
- [docs/troubleshooting.md](docs/troubleshooting.md)
