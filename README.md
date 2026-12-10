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
| Campaign & AI Setup | Contact list plus saved AI Campaign settings. Saving generates drafts. |
| Pending Check | Employee review before sending. |
| Send Queue | Approved emails waiting for their schedule. |
| Saved Contact Lists | Lists already cleaned and stored for a campaign. |
| Saved Email Library | Emails the team can reuse in a later campaign. |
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
