# Changelog

## Development branch

- Built on `fix/debug-security` and retained the public landing pages and existing user records.
- Replaced dashboard placeholders with student, company and admin views backed by MongoDB.
- Fixed account validation, normalized emails, handled duplicates, added session revocation and protected administrator accounts from API deactivation.
- Added verification, listing ownership, search, profile editing, PDF resumes, applications, saved listings, interviews, status updates and completion tracking.
- Added administrative account operations, listing moderation, contact archiving, audit logs and CSV export.
- Corrected misleading public navigation and unsupported feature descriptions, removed fabricated public counters and made role selection keyboard accessible.
- Added database administration commands, trusted account scripts, setup guidance, REST documentation and isolated verification workflows.
- Updated vulnerable transitive and direct npm dependencies flagged by the audit.
- Captured 37 real Chromium screenshots and verified mobile application tracking with stacked rows.

## Follow-up verification

- Ran the dashboard workflows in Firefox and WebKit, and accepted valid HTTP cache revalidation in browser tests.
- Added a repeatable MongoDB archive and restore test that checks collection counts, indexes, application links and resume content.
- Verified the production-mode app through a local HTTPS reverse proxy.

## Public website cleanup

- Replaced emoji with locally hosted Lucide PNG icons and added generated campus photos to About and Contact.
- Consolidated shared form handling and simplified navigation and account code. Added accessible labels to the password visibility and mobile menu buttons.
- Refreshed the nine public-page screenshots and checked image loading, password visibility, and mobile keyboard navigation.
