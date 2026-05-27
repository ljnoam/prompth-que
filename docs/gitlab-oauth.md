# GitLab OAuth and API

GitLab integration is optional. The site builds and runs without it.

When enabled, GitLab is used for two things:

- authenticating a user through OAuth PKCE
- creating branches, commits, and merge requests through the GitLab REST API

No backend and no client secret are used.

## OAuth Flow

The frontend uses Authorization Code Flow with PKCE:

1. Browser generates `state`, `code_verifier`, and `code_challenge`.
2. Browser redirects to GitLab `/oauth/authorize`.
3. GitLab redirects back to `/auth/callback/` with an authorization code.
4. Browser exchanges the code at `/oauth/token` with the original `code_verifier`.
5. Browser stores the access token in `sessionStorage`.

The token is cleared when the browser session ends or the user logs out.

## Create the OAuth Application

In GitLab:

1. Open user, group, or admin application settings.
2. Create a new OAuth application.
3. Add the local redirect URI:

```txt
http://localhost:4321/auth/callback/
```

4. Add the production redirect URI:

```txt
https://<gitlab-pages-host>/auth/callback/
```

5. Enable scopes:

```txt
read_user api
```

6. Copy the Application ID into `PUBLIC_GITLAB_CLIENT_ID`.

Do not use the Client Secret in this frontend.

## Environment Variables

```txt
PUBLIC_GITLAB_BASE_URL=https://gitlab.com
PUBLIC_GITLAB_PROJECT_ID=<project-id>
PUBLIC_GITLAB_CLIENT_ID=<oauth-application-id>
PUBLIC_GITLAB_REDIRECT_URI=http://localhost:4321/auth/callback/
```

For production, `PUBLIC_GITLAB_REDIRECT_URI` must match the deployed GitLab Pages callback URL, including any base path (`PUBLIC_SITE_BASE`) and the trailing slash.

GitLab Pages project site (sub-path):

```txt
PUBLIC_GITLAB_REDIRECT_URI=https://<group>.gitlab.io/<project>/auth/callback/
```

Custom domain at the root:

```txt
PUBLIC_GITLAB_REDIRECT_URI=https://prompthub.example.com/auth/callback/
```

The exact same URL must be registered as an allowed redirect URI in the GitLab OAuth application, otherwise GitLab returns `redirect_uri does not match`.

## Required Scopes

`read_user` lets the app display the connected GitLab user.

`api` lets the app create branches, create or update repository files, and open merge requests.

## Contribution API Flow

When a user submits valid content from `/contribute`, the app:

1. Checks if the target file exists on `main`.
2. Creates a branch named `contribution/<type>/<id>-<timestamp>`.
3. Creates or updates the Markdown file on that branch.
4. Opens a merge request targeting `main`.
5. Shows the merge request URL.

The app never commits directly to `main`.

## Code Boundaries

GitLab-specific code lives in:

```txt
src/lib/config.ts
src/lib/gitlabAuth.ts
src/lib/gitlabApi.ts
```

Keep additional GitLab API logic in these files unless there is a strong reason to split it.
