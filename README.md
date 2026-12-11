# AIMail

AIMail is an internal web app for company email outreach. A saved AI Campaign writes the drafts. An employee checks them before anything is sent. Approved drafts wait in the queue, and the system sends them to the email addresses on the contact list when the saved time and schedule match.

## How it works

1. **Save an AI Campaign.** In Campaign & AI Setup, save the campaign goal, tone, instructions, contact list, and daily sending times. Saving automatically generates email drafts for the people on that list.
2. **Pending Check.** Every new draft lands in Pending Check. An employee reads it, edits it if needed, and approves or removes it. Nothing is sent from this step.
3. **Send Queue.** An approved draft moves into the Send Queue and waits for its scheduled batch.
4. **Automatic send.** When the current time matches the saved schedule, the system sends the queued email to the Gmail or other email address on the contact list.

Employees can also send one queued email immediately, or move it back to Pending Check for another review.

## Main screens

| Screen | What it is for |
| --- | --- |
| Campaign & AI Setup | Configure saved AI campaign settings and draft generation. |
| Lead Discovery | Search public business pages with Exa Search and use Gemini to suggest opportunities and draft outreach for employee review. |
| Pending Check | Employee review before sending. |
| Send Queue | Approved emails waiting for their schedule. |
| Saved Library | Upload and manage optional contact lists alongside saved drafts. |
| Activity Logs and Reports | What was approved, queued, sent, or failed. |

## What changed from the old documentation

The earlier write-up described a separate owner-approval step, a fixed three-times-a-day sender, and a specific email provider. The product is simpler now:

- One product name: **AIMail**.
- Saving the AI Campaign is what creates the drafts.
- The employee check happens in **Pending Check**. Approval goes straight to the queue.
- Sending follows the **time and schedule** saved with the campaign, then goes out to the addresses on the list.

Contact cleanup, saved lists, a reusable email library, reports, and role-based access (employee, owner, admin) are still part of the app. They support the flow above. They are not a separate product.

## Run locally

PowerShell on this machine blocks `npm.ps1`. Use `npm.cmd` instead:

```bash
npm.cmd install
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Lead Discovery API setup

Set `EXA_API_KEY` and `GEMINI_API_KEY` in the server-side `.env` file. `GEMINI_MODEL` is optional and defaults to `gemini-3.5-flash-lite`. Restart the dev server after changing environment variables. Exa currently advertises $10 in monthly Starter credits with no payment method required; verify its [current pricing](https://exa.ai/pricing) before use.

Lead Discovery uses up to 4,000 characters of Exa-indexed website text per result as its evidence. Gemini follows the campaign goal, tone, instructions, and optional Lead Discovery AI Rules, but does not receive or generate email addresses. The app only surfaces a small set of shared role inboxes (such as `info@`, `sales@`, or `contact@`) when Gemini classifies the result as the business's own site and the address domain matches the source. Indexed text and classification can be wrong, so employees must verify the address and source before using it.

### Optional daily discovery

The daily job creates drafts for employee review only; it never sends email. It runs at the times saved under **Daily Sending Times**, and creates at most five new drafts per day total. To enable it:

1. In Supabase, run `supabase/schema.sql` once. It already includes the current signup-role/status trigger and admin setup function. Do not also run `setup-status.sql`, `update-profile-trigger.sql`, `update-signup-role.sql`, or `invite-profile-status.sql`; those are older standalone versions of code already in `schema.sql`.
2. In Vercel, set `SUPABASE_SERVICE_ROLE_KEY` (server-only), `APP_BASE_URL` (your production app URL, without a trailing slash), and a long random `CRON_SECRET`. Generate a secret in PowerShell with:

   ```powershell
   $bytes = New-Object byte[] 32
   $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
   $rng.GetBytes($bytes)
   [Convert]::ToBase64String($bytes)
   $rng.Dispose()
   ```

   Keep the same `CRON_SECRET` value for the next step. Do not expose the service-role key or cron secret to the browser.
3. Ensure `supabase_vault` is enabled in Supabase, then add or update these two secrets in Vault before running the scheduler SQL:

   - `aimail_app_url`: the production Vercel URL, without a trailing slash.
   - `aimail_cron_secret`: the exact same value as Vercel's `CRON_SECRET`.

   The Vault list may be read-only; use the SQL Editor to update an existing entry with `vault.update_secret` or create a missing entry with `vault.create_secret`. Do not create a second entry with the same name, and never commit actual secret values to this repository.
4. In the Supabase SQL Editor, run `supabase/lead-discovery-scheduler.sql` once. It installs the scheduler extensions, applies the Lead Discovery tables/functions, refreshes the named Cron job to the current definition, and displays its status. It also recovers runs left processing for over 10 minutes and releases their reserved daily quota. While automatic discovery is disabled, the job makes no HTTP requests. No separate extension, `cron.schedule`, or verification SQL is needed.

5. In **Campaign & AI Setup**, turn on **Automatically discover leads each day**, choose a location and industry, then save the campaign settings. The scheduler divides the five-draft daily cap across the configured sending times. It skips already-seen inboxes and blocked contacts. Disable the option to pause future searches.

The cron route requires `CRON_SECRET`, `APP_BASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and the Exa/Gemini API keys. Deploy the current API routes to Vercel before enabling automatic discovery.
