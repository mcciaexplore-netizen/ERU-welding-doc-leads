# Welding Brochure QR System – Setup Guide

**What it does:** visitor scans QR at the MCCIA stall → lands on a branded page (English / मराठी) → enters Company Name, Mobile, Email → brochure PDF unlocks → the details land as a new row in your Google Sheet.

Total setup time: about 20 minutes. Cost: free. No server needed.

## What is in this folder

| Folder | What it is | Who needs it |
|---|---|---|
| `website/` | The landing page, logos and both brochure PDFs | Upload this to a web host (Step 3) |
| `google-sheet-script/Code.gs` | Small script that saves each submission to your Google Sheet | Paste into Google Sheets (Step 1) |
| `stall-qr/qr-poster.html` | Makes the printable A4 QR poster and the QR image | Open in a browser (Step 5) |

---

## Step 1 – Create the Google Sheet and connect the script (~7 min)

1. Sign in with the Google account that should **own the leads** (ideally an MCCIA shared account, not a personal one). Create a new Google Sheet, e.g. "Welding Brochure Leads".
2. Menu **Extensions → Apps Script**. Delete the sample code, paste in everything from `google-sheet-script/Code.gs`, and click **Save**.
3. (Optional) At the top of the script, set `NOTIFY_EMAIL = 'someone@mcciapune.com'` if you want an email for every new lead. Leave it `''` for no emails.
4. In the function dropdown choose **setup** and click **Run**. Google will ask for permission: click *Review permissions* → choose your account → *Advanced* → *Go to (project name) (unsafe)* → *Allow*. (The warning appears because it is your own unpublished script; this is normal.) A "Leads" tab with headers is created.
5. Click **Deploy → New deployment**. Click the gear icon and choose **Web app**. Set:
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Click **Deploy** and **copy the Web app URL** (it ends in `/exec`).
7. Paste that URL into a new browser tab. You should see `{"ok":true,"service":"MCCIA welding brochure lead capture"}`. That means it is working.

## Step 2 – Put the URL into the page (~1 min)

Open `website/index.html` in any text editor (Notepad is fine). Near the top of the `<script>` section find:

```
SCRIPT_URL: "PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE",
```

Replace the text between the quotes with your `/exec` URL. Save.

Until you do this, the page shows a yellow "Demo mode" banner and nothing is saved. That banner disappears once the URL is set.

## Step 3 – Host the `website/` folder (~5 min)

You need a public https address. Any one of these works; the folder is plain static files:

- **Netlify Drop (easiest):** go to app.netlify.com/drop and drag the whole `website` folder onto the page. You get a link immediately. You can rename the site and later attach an MCCIA sub-domain.
- **MCCIA's own website:** ask your web team to upload the contents of `website/` to a path such as `mcciapune.com/welding`. This is best for branding and trust.
- **GitHub Pages / Cloudflare Pages:** also fine if you already use them.

Keep the folder structure (`index.html`, `assets/`, `brochure/`) exactly as it is.

## Step 4 – Test it end to end (~3 min)

1. Open your live address on your own phone.
2. Submit a test entry (your own details). The brochure should unlock and download.
3. Check the Google Sheet: a new row should appear within a few seconds. Delete the test row afterwards.
4. Try the **मराठी** button once and confirm the Marathi PDF downloads.

## Step 5 – Make the QR code and poster (~2 min)

1. Open `stall-qr/qr-poster.html` in Chrome or Edge (keep it inside this folder so the logos load).
2. Paste your live address from Step 3.
3. The "Source tag" is saved in the sheet's **Source** column, so you can tell apart different events (e.g. `mccia-stall-dec`, `whatsapp-campaign`). Change it per QR if you like.
4. Click **Print poster (A4)** (choose "Save as PDF" if you want a file for the printer) or **Download QR as PNG/SVG** for a standee or banner. Use the SVG for large-format printing.
5. **Scan the printed/on-screen QR with two different phones before the event.**

## Using the leads

The sheet columns are: Timestamp (IST), Company Name, Mobile, Email, Language, Source, Submission ID, **Follow-up Status** (dropdown), **Assigned To**, **Notes**. The last three are for your team; the form never touches them. Sort, filter, or share the sheet with colleagues as needed. File → Download gives you Excel/CSV.

---

## Things worth knowing

**Changing the script later.** If you edit `Code.gs` after deploying, you must do Deploy → Manage deployments → pencil icon → Version: *New version* → Deploy. The URL stays the same.

**Weak network at the stall.** If a visitor's phone cannot reach Google, the page still unlocks the brochure and keeps the entry on that phone, then retries automatically when connectivity returns (the script ignores duplicates). A lead can only be lost if the visitor never opens the page again on that phone. Stable stall Wi-Fi helps.

**The gate is a speed bump, not a lock.** The PDFs sit on a public web address. Anyone who has the direct link can download without the form, and a visitor can enter fake details. This is normal for event lead capture. If you need a hard gate, tell me and I can switch to email-delivered links.

**Consent and data privacy.** The page says "By submitting, you agree that MCCIA may contact you about the Welding Skilling Programme." Please have MCCIA confirm that wording (India's DPDP Act expects clear consent and a stated purpose) and limit sheet access to people who need it. Mobile numbers are accepted as Indian 10-digit numbers (starting 6-9); `+91` or a leading 0 is removed automatically.

**Updating the brochure.** Replace the PDFs in `website/brochure/` keeping the same file names and re-upload. Update the cover thumbnails in `website/assets/` if the cover changes.

**Spam.** A hidden trap field catches simple bots, and the script re-checks every field on the server. If you ever see junk rows, tell me and I will add a stronger check.
