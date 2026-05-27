# CI/CD and GitLab Pages Deployment

This page documents how the pipeline defined in `.gitlab-ci.yml` builds and
publishes the AI Reuse Library to GitLab Pages.

## Pipeline Overview

The pipeline has four stages:

```txt
install  -> npm ci (cached on package-lock.json)
validate -> npm run lint  +  npm run validate:content (parallel)
build    -> npm run build (astro check + astro build)
deploy   -> pages job (publishes dist/ on the default branch only)
```

Pipelines run on:

- branch pushes
- merge request events

A `workflow:` rule prevents duplicate pipelines when a branch with an open
merge request is updated. Jobs declare `interruptible: true` so newer
commits cancel older runs.

## Runner Expectations

The pipeline targets Linux shared runners with a Docker executor and the
`node:22` image. No platform tag is set. If your GitLab instance only
exposes tagged self-hosted runners, declare them through a CI/CD variable
or edit `.gitlab-ci.yml` to add `tags:` blocks.

The `node:22` image works on Linux runners only. Do not switch to a
Windows runner without also changing the image and any shell-specific
script lines.

## GitLab Pages Job

```yaml
pages:
  stage: deploy
  needs: [build]
  script:
    - echo "Publishing GitLab Pages from dist/"
  publish: dist
  artifacts:
    paths:
      - dist/
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
```

The `publish: dist` keyword (GitLab 16.1+) tells GitLab Pages to serve from
Astro's `dist/` output. There is no longer any need to rename or copy
`dist/` to `public/` from the script, so the source `public/` folder
(favicon, logo) stays intact during CI.

If your GitLab instance is older than 16.1, replace the `pages` job with:

```yaml
pages:
  stage: deploy
  needs: [build]
  script:
    - rm -rf public
    - mv dist public
  artifacts:
    paths:
      - public
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
```

In that fallback, the source `public/` folder is wiped during the deploy
job. CI artifacts are isolated per job, so this does not affect the
repository.

## Base Path

`astro.config.mjs` reads `PUBLIC_SITE_BASE` and `PUBLIC_SITE_URL` so the
same build works on a root domain or a sub-path. Set both in
**Project > Settings > CI/CD > Variables** (public, unprotected).

### Root domain (recommended)

A custom Pages domain like `https://prompthub.example.com/`:

```txt
PUBLIC_SITE_URL=https://prompthub.example.com
PUBLIC_SITE_BASE=/
```

This is the default and requires no further changes.

### GitLab Pages project site (sub-path)

The default GitLab Pages URL is `https://<group>.gitlab.io/<project>/`.

```txt
PUBLIC_SITE_URL=https://<group>.gitlab.io
PUBLIC_SITE_BASE=/<project>/
```

Astro will prefix the assets it manages itself (CSS, JS, images imported
through `astro:assets`). However, **the current templates still contain
absolute literal links** such as `<a href="/explore/">` and
`<a href="/items/...">`. Astro does not rewrite these, so on a sub-path
deployment those links will 404.

Two ways to fix this when committing to a sub-path:

1. Replace every literal `href="/..."` in `src/pages/**` and
   `src/components/**` with `href={\`${import.meta.env.BASE_URL}...\`}`,
   stripping the leading `/`.
2. Or add a small helper (e.g. `withBase()` in `src/lib/`) and route every
   internal link through it.

Either way, also update the navigation array in
`src/lib/navigation.ts` and the breadcrumb computation in
`src/components/Breadcrumbs.astro` (which strips off `pathname` segments
and would treat the project name as the first crumb).

Until then, prefer the root-domain deployment for production.

## GitLab Pages Configuration

After the first successful deployment:

1. Open **Deploy > Pages** in the GitLab project.
2. Confirm the site URL.
3. (Optional) Enable **Force HTTPS** and **Use unique domain**.
4. (Optional) Add a custom domain and TLS certificate.

For internal-only access, use **Settings > Visibility > Pages access
control** and restrict to project members.

## Required CI/CD Variables

Variable                        | Purpose                                     | Where to set
------------------------------- | ------------------------------------------- | --------------------
`PUBLIC_SITE_URL`               | Origin used for absolute URLs               | Project CI/CD vars
`PUBLIC_SITE_BASE`              | Sub-path served by GitLab Pages             | Project CI/CD vars
`PUBLIC_GITLAB_BASE_URL`        | GitLab instance URL (e.g. https://gitlab.com) | Project CI/CD vars
`PUBLIC_GITLAB_PROJECT_ID`      | Numeric project ID for MR creation          | Project CI/CD vars
`PUBLIC_GITLAB_CLIENT_ID`       | OAuth application ID (no secret needed)     | Project CI/CD vars
`PUBLIC_GITLAB_REDIRECT_URI`    | Production OAuth callback URL               | Project CI/CD vars

All variables are public and read at build time. No secret is committed to
the repository or shipped to the browser.

## Local Verification Before Pushing

Run the same commands CI runs:

```bash
npm run lint
npm run validate:content
npm run build
```

These three commands match the `lint`, `validate_content`, and `build`
jobs and catch the same failures locally.

## Troubleshooting

See `docs/troubleshooting.md` for common deployment issues (assets 404,
OAuth redirect mismatches, Pages cache, sub-path links).
