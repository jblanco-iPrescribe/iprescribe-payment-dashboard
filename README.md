# iPrescribe Payment Issues Dashboard

A live Stripe payment issues dashboard for DrFirst/iPrescribe — built with React + Vite. Deploys to Vercel in under 5 minutes for free.

## Features

- Live data from your Stripe account (past due, unpaid, incomplete, incomplete_expired, open invoices)
- Filter by status, search by name/email/ID
- One-click "Email report" opens your mail client with a pre-formatted report
- "Copy report" copies a plain-text version to clipboard
- Direct "View in Stripe →" links for every record
- Your API key stays in your browser — never sent anywhere except Stripe

---

## Deploy to Vercel (recommended, free)

### Prerequisites
- [Node.js 18+](https://nodejs.org)
- A [Vercel account](https://vercel.com) (free)
- A [GitHub account](https://github.com)

### Steps

**1. Push to GitHub**
```bash
cd stripe-dashboard
git init
git add .
git commit -m "iPrescribe payment dashboard"
# Create a new repo at github.com, then:
git remote add origin https://github.com/YOUR_USERNAME/iprescribe-dashboard.git
git push -u origin main
```

**2. Deploy on Vercel**
1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repo
3. Vercel auto-detects Vite — just click **Deploy**
4. Your dashboard is live at `https://your-project.vercel.app`

**3. Open the dashboard**
1. Navigate to your Vercel URL
2. Enter your Stripe restricted API key (`sk_live_...`)
3. The dashboard pulls live data immediately

---

## Run locally

```bash
npm install
npm run dev
# Opens at http://localhost:5173
```

---

## Create a restricted Stripe API key (recommended)

Instead of using your main secret key, create a restricted key with read-only access:

1. Go to **dashboard.stripe.com/apikeys**
2. Click **Create restricted key**
3. Name it: `iPrescribe Dashboard (read-only)`
4. Give read access to: **Customers**, **Subscriptions**, **Invoices**
5. Copy the key → paste it into the dashboard

---

## Scheduling automatic reports

To receive this report by email on a schedule without logging in:

### Option A — Zapier (no code)
See the Zapier blueprint in your Claude conversation.

### Option B — Cron job with Node
```bash
# Install dependencies
npm install node-stripe-reporter

# Add to crontab (runs every Monday 8am)
0 8 * * 1 node /path/to/report-script.js
```

### Option C — Vercel Cron (advanced)
Add to `vercel.json`:
```json
{
  "crons": [{
    "path": "/api/weekly-report",
    "schedule": "0 8 * * 1"
  }]
}
```
Then add a `/api/weekly-report.js` serverless function that queries Stripe and sends via SendGrid or Resend.

---

## Tech stack

- **React 18** + **Vite 5**
- **Syne** display font + **DM Sans** body + **DM Mono** for IDs/code
- Direct Stripe API calls (no backend needed)
- Zero external dependencies beyond React

---

Built for DrFirst iPrescribe · April 2026
