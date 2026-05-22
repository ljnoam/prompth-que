# Troubleshooting

## Install Fails

Confirm Node.js is installed and retry:

```bash
npm install
```

## Content Validation Fails

Run:

```bash
npm run validate:content
```

Check the reported file and field. IDs must be kebab-case and date fields must be ISO date-time strings.

## GitLab Integration Is Missing

The app should still build and run. GitLab integration depends on the public environment variables documented in `README.md`.
