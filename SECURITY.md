# Security policy

NextEÜR stores financial records, so please report security problems privately.

## Report a vulnerability

Use GitHub's private reporting form: [Report a vulnerability](https://github.com/sebdi/next-euer/security/advisories/new). Do not describe the problem in a public issue, discussion, or pull request.

Include what an attacker could do, the steps to reproduce it, and the commit you tested. Use invented data. Never send real bookings, receipts, credentials, or connection strings.

This is a personal project, so there is no guaranteed response time.

## Supported versions

Only the latest commit on `main` receives fixes. Each deployment is run by its owner, so update your own copy after a fix is published.

## If your own deployment is affected

If a secret may have leaked, replace it where it was issued (GitHub OAuth app, database, or HeiGIT) and update the environment variable. Changing `AUTH_SECRET` and redeploying signs out every existing session.
