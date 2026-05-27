
## Project context

This project is an internal AI reuse library.

It is first developed locally on a personal machine, pushed to a public GitHub repository for portability, then imported or mirrored into an internal company GitLab instance.

The final target runtime is GitLab Pages.

The project must remain:
- fully static
- easy to clone
- easy to run locally
- easy to migrate from GitHub to GitLab
- easy for technical and semi-technical users to contribute to

No backend, no database, no server-side runtime.

## Tech stack

Use:
- Astro
- TypeScript
- Tailwind CSS
- Zod
- Markdown/MDX content files
- GitLab Pages
- GitLab API only for optional contribution workflows

Avoid:
- unnecessary backend code
- heavy UI frameworks
- unnecessary state management libraries
- vendor lock-in where avoidable
- secrets committed to the repository

## Core product goal

Build a clean web interface to browse, search, filter, view, and contribute reusable AI assets:

- prompts
- rules
- skills
- roles
- collections

Users should be able to navigate by:
- role
- tool
- business area
- domain
- tag
- type
- maturity

The interface must not become a flat messy list. Always preserve structured navigation.

## Repository structure

Expected structure:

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
````

## Content model

Content must be stored as one Markdown file per item.

Do not use one giant JSON file.

Each item must have typed YAML frontmatter validated with Zod.

Common fields for prompt/rule/skill:

```yaml
id: string
type: prompt | rule | skill
title: string
summary: string
roles: string[]
tools: string[]
domains: string[]
businessAreas: string[]
tags: string[]
maturity: draft | reviewed | validated | deprecated
author: string
version: string
createdAt: string
updatedAt: string
visibility: internal | restricted
relatedItems: string[]
```

IDs must be unique kebab-case.

## Contribution workflow

The preferred workflow is:

1. User creates content from the UI.
2. The app generates a Markdown file.
3. If GitLab integration is configured:

   * create a branch
   * commit the file
   * open a merge request
4. Never commit directly to main.
5. CI validates content before merge.

The UI must also support a fallback mode:

* copy generated Markdown
* download generated `.md` file
* show target path

This is important because the project is first developed on GitHub, then moved to GitLab.

## GitHub to GitLab portability

Do not hardcode company GitLab URLs.

Use public environment variables:

```txt
PUBLIC_GITLAB_BASE_URL
PUBLIC_GITLAB_PROJECT_ID
PUBLIC_GITLAB_CLIENT_ID
PUBLIC_GITLAB_REDIRECT_URI
```

Keep GitLab-specific code isolated in:

```txt
src/lib/gitlabAuth.ts
src/lib/gitlabApi.ts
```

The app must still build and run without GitLab configuration.

## Code quality rules

Always:

* use TypeScript strict types
* keep functions small and readable
* prefer explicit types for domain models
* validate external/input data with Zod
* handle loading, empty, and error states
* keep components reusable
* keep business logic out of UI components when possible
* document non-obvious decisions

Never:

* commit secrets
* log access tokens
* bypass validation
* introduce backend code
* introduce a database
* add dependencies without a clear reason
* create fragile magic strings everywhere

## UI/UX rules

The design must be:

* clean
* modern
* professional
* responsive
* readable
* suitable for an internal engineering/product catalog

Prioritize:

* clear navigation
* good spacing
* good typography
* useful filters
* strong empty states
* readable cards
* accessible forms
* consistent badges

Avoid:

* cluttered layouts
* overdesigned animations
* unnecessary visual noise
* huge unstructured pages

## Documentation rules

Every meaningful feature must be documented.

Maintain:

* README.md
* CONTRIBUTING.md
* docs/content-model.md
* docs/gitlab-oauth.md
* docs/maintainers.md

Documentation must explain:

* local setup
* GitHub development workflow
* GitLab deployment workflow
* content model
* contribution workflow
* environment variables
* CI/CD
* validation
* troubleshooting

The project must be easy to clone on another machine and run with:

```bash
npm install
npm run dev
```

## Verification before finishing a task

Before considering work done, run when applicable:

```bash
npm run lint
npm run validate:content
npm run build
```

If a command fails, fix the issue or clearly explain why it cannot be fixed.

## Definition of done

A task is done only when:

* implementation is complete
* types are clean
* validation passes
* build passes
* UI is coherent
* documentation is updated
* no secrets are introduced
* GitHub-to-GitLab portability is preserved



