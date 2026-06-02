/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SITE_URL?: string;
  readonly PUBLIC_SITE_BASE?: string;
  readonly PUBLIC_GITLAB_BASE_URL?: string;
  readonly PUBLIC_GITLAB_PROJECT_ID?: string;
  readonly PUBLIC_GITLAB_PROJECT_PATH?: string;
  readonly PUBLIC_GITLAB_CLIENT_ID?: string;
  readonly PUBLIC_GITLAB_REDIRECT_URI?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
