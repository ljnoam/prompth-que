# Contributing

AI Reuse Library accepts contributions as Markdown files or through the `/contribute` interface.

This guide is for developers and technical contributors who want to add or improve reusable AI assets.

## Ways to Contribute

You can contribute in two ways:

- Use `/contribute` to generate Markdown and optionally open a GitLab merge request.
- Add or edit Markdown files manually under `content/`.

Both workflows must pass the same validation rules.

## Using the Contribution Builder

The `/contribute` interface is organized by content model:

- `prompt`, `rule`, and `skill` share the reusable asset schema. They require taxonomy fields, lifecycle metadata, dates, visibility, author, version, and optional related items.
- `role` uses a smaller navigation schema with tags, related tools, and related business areas.
- `collection` uses taxonomy fields, maturity, and an ordered list of existing prompt, rule, or skill IDs.

The page shows only the fields that apply to the selected type, generates the target `content/<folder>/<id>.md` path, validates the frontmatter with the same Zod schemas as CI, and provides a starter Markdown body template for each type.

## Local Workflow

Install dependencies:

```bash
npm install
```

Start the app:

```bash
npm run dev
```

Run checks before submitting:

```bash
npm run lint
npm run validate:content
npm run build
```

## Branching Rules

Do not commit directly to `main`.

Use a branch name that describes the change:

```txt
contribution/prompt/software-engineer-code-review-20260522103000
docs/update-content-model
fix/collection-reference-validation
```

The `/contribute` page automatically uses:

```txt
contribution/<type>/<id>-<timestamp>
```

## Adding Content Manually

1. Pick the right folder:

```txt
content/prompts/
content/rules/
content/skills/
content/roles/
content/collections/
```

2. Create one Markdown file.
3. Add valid YAML frontmatter.
4. Write the Markdown body.
5. Run:

```bash
npm run validate:content
```

## Content Quality Checklist

- ID is unique and kebab-case.
- File name matches the ID.
- Summary explains why the item exists.
- Tags are useful and not overly broad.
- Roles and tools match existing taxonomy where possible.
- Related items point to existing IDs.
- Collections reference existing prompt, rule, or skill IDs.
- No secrets, tokens, credentials, or private customer data are included.

## Merge Request Checklist

Before requesting review:

- CI passes.
- The target path is correct.
- The Markdown body is readable.
- Maturity is appropriate.
- New taxonomy values are intentional.
- Documentation is updated when behavior changes.

## Maturity Guidance

- `draft`: early contribution or experimental content.
- `reviewed`: checked by a maintainer or domain expert.
- `validated`: used successfully in real work.
- `deprecated`: kept for traceability but no longer recommended.

## GitHub to GitLab Portability

Avoid hardcoded company GitLab URLs, project IDs, and secrets. Use the public environment variables documented in `README.md`.
