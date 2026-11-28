# Lines Learner 12.11.0 — API Activity

Deploy the **contents** of this folder through your existing GitHub/Netlify site (rather than uploading only `index.html`). Keep the `netlify/functions` folder and `package.json` at the repository root. Netlify must install the dependency `@netlify/blobs` during build; use the normal Git-connected build rather than a static-only manual file upload.

## Netlify environment variables

In Site configuration → Environment variables, set:

- `LL_ADMIN_PASSWORD`: a unique strong password of **at least 16 characters**, not your OpenAI key.
- `LL_ADMIN_SESSION_SECRET`: a random **at least 32-character** secret, independent of the password. Generate with `openssl rand -hex 32` on your own machine.

Retain your existing `OPENAI_API_KEY` and other AI settings. Set variables for Functions and trigger a fresh deploy. Never put passwords or secrets in the HTML or GitHub repository.

## Use

Open Lines Learner → Settings → API Activity → sign in. The administrator session lasts one hour. Refresh to load new entries; Export CSV saves the displayed rows. Sign out when finished.

Each outgoing OpenAI request is recorded with timestamp, feature, model, success/error, HTTP status, duration and available token counts. Audio speech responses do not normally provide token counts. Requests rejected before reaching OpenAI are not counted. Logging is best effort: an unavailable blob store does not stop a successful AI response. There is no historical backfill; records start when the new functions are deployed.

## Operational notes

The dashboard displays up to 1,000 recent records, not a complete unbounded history. Logs remain in Netlify Blobs until deleted; there is no automatic retention/deletion policy in this version. Configure Netlify-level abuse controls/rate limiting before wider exposure of the password endpoint. The admin login is separate from ordinary app use, but the Settings tile is visible to all testers. Test a voice call, an acting-notes call and a Four Ws call after deployment, then verify the activity entries. The deployment has not been tested against a live Netlify account.
