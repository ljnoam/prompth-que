# Maintainers

Maintainers keep the library reliable, useful, and easy to deploy.

## Responsibilities

- Review new content for quality and metadata accuracy.
- Keep IDs unique and stable.
- Keep taxonomy values coherent.
- Ensure CI remains required before merge.
- Protect `main` from direct commits.
- Keep GitLab OAuth and Pages documentation current.

## Review Checklist

For content merge requests:

- ID is unique and kebab-case.
- File is in the correct `content/` folder.
- Frontmatter passes validation.
- Markdown body is useful and readable.
- Roles, tools, domains, business areas, and tags are meaningful.
- Related items and collection items exist.
- Maturity level is appropriate.
- No secrets, tokens, or private customer data are included.

For code merge requests:

- Static build still works.
- No backend or database was introduced.
- GitLab-specific logic remains isolated.
- GitHub-to-GitLab portability is preserved.
- Documentation is updated for user-visible changes.

## Deployment

Deployment target is GitLab Pages.

The CI pipeline:

1. installs dependencies
2. lints code
3. validates content
4. builds Astro into `dist/`
5. publishes Pages from `public/`

Publication runs from the default branch after CI succeeds.

## Maturity Governance

Use maturity levels consistently:

- `draft`: early contribution or untested idea
- `reviewed`: checked by a maintainer or domain expert
- `validated`: proven in a real workflow
- `deprecated`: retained for history but no longer recommended

Review `draft` and `deprecated` content regularly.

## Taxonomy Governance

Prefer reusing existing role, tool, domain, business area, and tag values.

Create new taxonomy values only when they improve navigation. Avoid near-duplicates such as `software`, `software-engineering`, and `engineering-software` unless they have distinct meanings.
