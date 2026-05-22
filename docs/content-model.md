# Content Model

The catalog is built from Markdown or MDX files with YAML frontmatter.

Each file represents one item. There is no central JSON database.

## Asset Types

The primary reusable asset types are:

- `prompt`
- `rule`
- `skill`

They share the same schema.

## Prompt, Rule, and Skill Schema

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
visibility: internal
relatedItems:
  - gitlab-mr-description-rule
```

## Role Schema

```yaml
id: software-engineer
title: Software Engineer
summary: Implements, tests, reviews, and maintains software changes with reusable AI support.
tags:
  - engineering
  - review
relatedTools:
  - GitLab
  - Codex
relatedBusinessAreas:
  - platform-engineering
  - delivery
```

## Collection Schema

```yaml
id: delivery-readiness-kit
title: Delivery Readiness Kit
summary: A collection for preparing backlog items, implementation work, and GitLab merge requests.
roles:
  - product-owner
  - software-engineer
tools:
  - GitLab
  - Codex
domains:
  - software-engineering
businessAreas:
  - product-management
  - platform-engineering
tags:
  - delivery
  - review
items:
  - product-owner-story-refinement
  - software-engineer-code-review
maturity: reviewed
```

Collection `items` must reference existing prompt, rule, or skill IDs.

## Field Rules

- `id` must be unique and kebab-case.
- `type` must match the folder for prompt, rule, and skill assets.
- `title` should be human-readable.
- `summary` should explain the item in one sentence.
- `roles`, `tools`, `domains`, `businessAreas`, and `tags` are arrays.
- `maturity` must be `draft`, `reviewed`, `validated`, or `deprecated`.
- `version` must be valid semver.
- `createdAt` and `updatedAt` must be ISO date-time strings.
- `visibility` must be `internal` or `restricted`.
- `relatedItems` is optional but must reference existing IDs.

## Validation

Validation is implemented with Zod in:

```txt
schemas/content.ts
```

Run validation:

```bash
npm run validate:content
```

The validator checks:

- frontmatter shape
- kebab-case IDs
- duplicate IDs
- valid dates
- semver versions
- type/folder consistency
- related item references
- collection item references

## Choosing a Type

Use `prompt` for reusable instructions that can be pasted into an AI assistant.

Use `rule` for standards, constraints, review criteria, or governance checks.

Use `skill` for repeatable workflows or operating patterns.

Use `role` for a user persona or responsibility area.

Use `collection` for a curated path through several assets.
