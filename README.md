# AIMail

AIMail is an internal web app for company email outreach. Saved campaign settings guide Lead Discovery when it prepares drafts. Employees review each draft before it enters the send queue.

## How it works

1. **Configure Campaign & AI Setup.** Save the shared campaign goal, tone, instructions, and sending schedule. Personal presets can be loaded without applying them to the workspace until settings are saved.
2. **Find businesses.** Use Lead Discovery to review search results and create individual drafts, or enable scheduled discovery to create the configured one-to-five drafts per day for review.
3. **Pending Check.** Every new draft lands in Pending Check. Lead Discovery drafts have a **Result** button that opens the saved Exa details and source text for review; older drafts created before result snapshots were added may show only their original source context. An employee reads the draft, edits it if needed, and approves or removes it. Nothing is sent from this step.
4. **Send Queue.** An approved draft moves into the Send Queue and waits for its scheduled batch.
5. **Email delivery.** A mail provider is not connected yet. Send Queue actions are currently UI-only and do not deliver email.

Queued drafts can be moved back to Pending Check for another review.

## Main screens

| Screen | What it is for |
| --- | --- |
| Campaign & AI Setup | Configure saved AI campaign settings and draft generation. |
| Lead Discovery | Search public business pages with Exa Search and use Gemini to suggest opportunities and draft outreach for employee review. |
| Pending Check | Employee review before sending. |
| Send Queue | Approved emails waiting for their schedule. |
| Saved Library | Upload and manage optional contact lists alongside saved drafts. |
| Settings | Manage selectable campaign goals and writing tones, saved draft categories, sign-off, and reminders. |
| Activity Logs and Reports | A single timeline for Lead Discovery searches, account changes, and email activity. View details shows event-specific information; scheduled batches appear only for email/queue records. |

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

## Employee profile setup

Run `supabase/profile-storage.sql` in the Supabase SQL Editor. It adds the optional, unique Employee ID field and creates a private profile-photo bucket with per-user access policies. Employee IDs can then be entered in **My Profile**; work email continues to come from the signed-in Supabase account. Profile photos support JPG, PNG, and WebP files up to 5 MB.

## Owner campaign defaults

Run `supabase/owner-settings.sql` in the Supabase SQL Editor after `supabase/schema.sql`. It adds owner workspace settings, including company name, website, portfolio website, description, and default daily sending times. Company details prefill Employee Campaign; employees can keep name, website, portfolio, and description overrides in their private campaign presets without changing Owner Settings or other employees' defaults. Owners can ask AI for a factual company description based on the profile attachments, review the suggestion, and save it from this section. Default daily sending times initialize Employee Campaign only when no campaign schedule is saved; saved campaign schedules and personal presets are left unchanged.

## Owner activity logs

Run `supabase/owner-activity-logs.sql` in the Supabase SQL Editor after `supabase/schema.sql`. It lets employees read and add only their own account activity while allowing the Owner to review tracked work events. Owner Activity Logs combines Owner and employee actions with email queue records into one searchable timeline, with sort, person/type, email status, and batch filters; login and logout events are excluded. The migration adds the tracked Owner actions and, if the `supabase_realtime` publication exists, adds `account_activity` so the page can refresh as events are recorded.

## Draft links and attachments

In Pending Check, employees can insert HTTPS links, use `[Name]`, `[Company]`, and `[Email]` merge fields, and print a draft. Formatting controls are grouped under **Aa**. Merge fields resolve to the draft recipient when saved or approved. Attachments are stored privately in Supabase Storage and support PDF, JPG, and PNG files up to 5 MB each and 10 MB per draft. These files remain part of the draft; they are not sent.

Saved AI Campaign also supports shared company and portfolio websites, plus default company profile attachments. Both websites are given to AI as campaign context and added to new draft bodies so recipients can learn about the company and review its work; Owner profile files are attached to new drafts by default. Employees can copy those files into a personal campaign preset, then replace or remove files for that preset without changing Owner Settings or another employee's defaults. Existing drafts are not changed, and employees can still add or remove attachments on individual drafts.

Run `supabase/draft-attachments.sql` in the Supabase SQL Editor after `supabase/schema.sql`. It creates the attachment metadata table, private bucket, and access policies. Apply it to the active Supabase project before uploading; otherwise Storage will reject uploads with a row-level security error. The script is safe to rerun after policy updates.

For shared company profile files, run `supabase/draft-attachments.sql` and `supabase/company-profile-attachments.sql` after `supabase/schema.sql`; run `supabase/campaign-setup-features.sql` after `supabase/schema.sql` and `supabase/lead-discovery-scheduler.sql`, and run `supabase/owner-settings.sql` after `supabase/schema.sql`. Finish with `supabase/company-profile-scopes.sql`; it adds personal preset copies, makes Owner defaults writable only by Owners/System Admins, and attaches the selected preset's files to new drafts. Apply these migrations before using the Owner attachment manager or employee preset customization.


## Lead Discovery API setup

Set `EXA_API_KEY` and `GEMINI_API_KEY` in the server-side `.env` file. `GEMINI_MODEL` is optional and defaults to `gemini-3.5-flash-lite`. Restart the dev server after changing environment variables. Exa currently advertises $10 in monthly Starter credits with no payment method required; verify its [current pricing](https://exa.ai/pricing) before use.

Lead Discovery uses up to 4,000 characters of Exa-indexed website text per result as Gemini's evidence. Full details include an AI business summary, products and services, website status, location, contact methods, and existing digital features such as online ordering. The original indexed text is available through **View full indexed page text**. Gemini follows the campaign goal, tone, instructions, and optional Lead Discovery AI Rules, but does not receive or generate email addresses or phone numbers. When a result confirmed as the business's own website is missing an email, phone number, or social link in the initial search result, Exa Contents checks the homepage and common contact-page URLs using the existing `EXA_API_KEY`; Wix subsite paths are included. These additional lookups may use Exa credits. The app surfaces shared role inboxes (such as `info@`, `sales@`, or `contact@`), addresses found near contact details (including public Gmail addresses), context-matched phone numbers, and recognized social profile links only for confirmed official websites. Employees can edit the recipient address in the draft preview; verify contact details and sources before saving.

Industry search defaults to Gemini choosing a sector from the search phrase, and also supports suggested categories and custom values. **Let AI search for you** asks Gemini to choose a short, 2-5 word query based on the saved campaign goal and instructions. It favors signals of manual or limited workflows (for example, clinic phone appointments) over broad searches such as "clinic online booking", which can surface booking vendors and platforms. AI results must have an exact source quote supporting a missing or specifically limited workflow; results with functional or unclear workflows are excluded. The quote is shown with the opportunity so employees can verify it. If no prospects appear in the first search, AI tries one different segment (and a different industry when industry is Automatic). That retry may use additional Exa and Gemini requests. Manual **Search businesses** remains available with the user's own keyword. The search uses the existing broader-search fallback when an industry-focused query returns no usable pages.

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

5. In **Campaign & AI Setup**, turn on **Automatically discover leads each day**, choose a location and industry, set the daily draft limit from 1 to 5, then save the campaign settings. The scheduler divides that limit across the configured sending times. It skips already-seen inboxes and blocked contacts. Disable the option to pause future searches.

6. Run `supabase/campaign-setup-features.sql` in the SQL Editor. This adds personal campaign presets and a per-user remembered contact list. The campaign settings themselves remain shared by the workspace.

The cron route requires `CRON_SECRET`, `APP_BASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and the Exa/Gemini API keys. Deploy the current API routes to Vercel before enabling automatic discovery. The campaign preview uses one Gemini request with generic placeholders and does not save or send the result.
