# Troubleshooting

## Install Fails

Confirm Node.js 22+ is installed and retry:

```bash
node --version
npm install
```

Remove `node_modules/` and the npm cache if the failure persists:

```bash
rm -rf node_modules
npm cache clean --force
npm install
```

## Content Validation Fails

Run:

```bash
npm run validate:content
```

The reported file and field tell you what to fix. Common causes:

- ID is not kebab-case.
- Date is not an ISO date-time with timezone (e.g. `2026-05-22T00:00:00.000Z`).
- Version is not valid semver.
- A collection references an `items` ID that does not exist.
- A `relatedItems` entry points to an unknown ID.

## Astro Build Fails on `astro check`

The build script runs `astro check && astro build`. A failing check is a
TypeScript error in `.ts` or `.astro` files. Run `npm run build` locally
to see the full report.

## CI Pipeline Fails on a Self-Hosted Runner

The `.gitlab-ci.yml` targets Linux runners with the `node:22` image. If
your GitLab instance only exposes Windows runners or PowerShell shells,
the pipeline will not run as-is. Either:

- expose a Linux Docker runner, or
- replace `image: node:22` with a Windows-compatible image and rewrite
  any POSIX shell lines accordingly.

Do not mix Linux container images with a `windows_*` runner tag.

## GitLab Integration Is Missing

The app still builds and runs without GitLab. The `/contribute` page
shows copy and download buttons for the generated Markdown file.

To enable merge request submission, set the four `PUBLIC_GITLAB_*`
environment variables documented in `README.md` and create an OAuth
application with PKCE in your GitLab instance.

## Assets and Links Return 404 in Production

GitLab Pages project sites are served from a sub-path
(`https://<group>.gitlab.io/<project>/`). If absolute links (`/items/...`)
return 404, the site was built without a base path.

Set CI/CD variables before the build:

```txt
PUBLIC_SITE_URL=https://<group>.gitlab.io
PUBLIC_SITE_BASE=/<project>/
```

Rebuild and redeploy.

## GitLab OAuth Redirect Mismatch

GitLab returns `redirect_uri does not match` when the URI configured in
the OAuth application does not exactly match `PUBLIC_GITLAB_REDIRECT_URI`,
including the trailing slash and the base path.

Add the production callback to the OAuth application, for example:

```txt
https://<group>.gitlab.io/<project>/auth/callback/
```

Then set `PUBLIC_GITLAB_REDIRECT_URI` to the exact same value in CI/CD
variables, and rebuild.

## GitLab API Calls Fail With 403

The OAuth scopes must include `read_user` and `api`. Without `api` the
app cannot create branches, commit files, or open merge requests.

Re-create the OAuth application or update its scopes, then ask users to
sign out and sign in again so a token with the new scopes is issued.

## Pages Shows the Previous Version After Deployment

GitLab Pages aggressively caches static assets. If users report stale
pages after a deployment:

- hard-refresh the browser (Ctrl+Shift+R)
- confirm the new pipeline succeeded on the default branch
- wait a few minutes for CDN propagation
- check **Deploy > Pages** to confirm the deployment is the latest one

## Contribute Page: "GitLab project is not configured"

Either `PUBLIC_GITLAB_BASE_URL` or `PUBLIC_GITLAB_PROJECT_ID` is missing.
Set both in CI/CD variables and rebuild. To use only copy/download (no
GitLab MR), leave the buttons in place and ignore the warning banner.
