# iPrescribe Payment Dashboard — Complete Setup Guide

A plain-English, step-by-step guide. No prior experience needed.

---

## What you'll need
- A computer with internet access
- About 30 minutes
- Your Stripe secret key (you already have this)
- A free GitHub account
- A free Vercel account
- A free Resend account (for the weekly email)

---

## PART 1 — Install the tools on your computer

### Step 1: Install Node.js

Node.js is the software that runs this app on your computer.

1. Go to **https://nodejs.org**
2. Click the big green button that says **"LTS"** (the one recommended for most users)
3. Download and run the installer
4. Click through all the default options (just keep clicking Next/Install)
5. When it's done, open the application called **Terminal** (Mac) or **Command Prompt** (Windows)
   - Mac: Press `Cmd + Space`, type "Terminal", press Enter
   - Windows: Press the Windows key, type "cmd", press Enter
6. Type this and press Enter to confirm it worked:
   ```
   node --version
   ```
   You should see something like `v20.11.0`. If you do, Node is installed ✓

### Step 2: Install Git

Git is the tool that lets you upload your code to GitHub.

1. Go to **https://git-scm.com/downloads**
2. Click your operating system (Mac or Windows)
3. Download and run the installer, clicking through all the defaults
4. Confirm it worked by typing in your Terminal/Command Prompt:
   ```
   git --version
   ```
   You should see something like `git version 2.43.0` ✓

---

## PART 2 — Set up the project on your computer

### Step 3: Unzip the file

1. Find the file `iprescribe-payment-dashboard.zip` in your Downloads folder
2. Double-click it to unzip it
3. You'll get a folder called `stripe-dashboard`
4. Move this folder somewhere easy to find, like your Desktop or Documents

### Step 4: Open the project in Terminal

1. Open Terminal (Mac) or Command Prompt (Windows)
2. Type `cd ` (with a space after it), then drag the `stripe-dashboard` folder directly into the Terminal window — it will paste the folder path automatically
3. Press Enter
4. You should now see the folder path in your terminal prompt

   **Or you can type the path manually:**
   - Mac: `cd ~/Desktop/stripe-dashboard`
   - Windows: `cd C:\Users\YourName\Desktop\stripe-dashboard`

### Step 5: Install the project dependencies

In your Terminal (still inside the `stripe-dashboard` folder), type:
```
npm install
```
Press Enter. You'll see a lot of text scroll by — this is normal. Wait for it to finish (about 30 seconds).

### Step 6: Test it works on your computer

Type:
```
npm run dev
```
Press Enter. You'll see something like:
```
  VITE v5.0.0  ready in 300ms
  ➜  Local:   http://localhost:5173/
```
Open your browser and go to **http://localhost:5173**

You should see the dashboard login screen. You can test it by entering your Stripe key. 

Press `Ctrl+C` in the Terminal when you're done testing to stop it.

---

## PART 3 — Put the code on GitHub

GitHub is where your code will live online. Vercel (the hosting service) will connect to it and deploy your app automatically.

### Step 7: Create a GitHub account

1. Go to **https://github.com**
2. Click **Sign up**
3. Follow the steps to create a free account
4. Verify your email address

### Step 8: Create a new repository on GitHub

A "repository" (or "repo") is just a folder for your project on GitHub.

1. Once logged in to GitHub, click the **+** button in the top-right corner
2. Click **New repository**
3. Fill in:
   - **Repository name:** `iprescribe-payment-dashboard`
   - **Description:** `iPrescribe Stripe payment issues dashboard`
   - Keep it set to **Public** (required for free Vercel hosting)
   - Do NOT check "Add a README file"
4. Click **Create repository**
5. GitHub will show you a page with instructions. **Keep this page open** — you'll need the URL at the bottom of the page.

### Step 9: Connect your local project to GitHub and upload it

In your Terminal (still in the `stripe-dashboard` folder), type these commands one at a time, pressing Enter after each:

```
git init
```
```
git add .
```
```
git commit -m "Initial commit — iPrescribe payment dashboard"
```

Now copy the two lines GitHub showed you on the repository page. They look like this (but with YOUR GitHub username):
```
git remote add origin https://github.com/YOUR-USERNAME/iprescribe-payment-dashboard.git
git branch -M main
```
Paste and run those two lines.

Then run:
```
git push -u origin main
```

It will ask for your GitHub username and password. 

> **Note about passwords:** GitHub no longer accepts your regular password here. You need a "Personal Access Token" instead:
> 1. On GitHub, click your profile picture → **Settings**
> 2. Scroll down to **Developer settings** (bottom of left sidebar)
> 3. Click **Personal access tokens** → **Tokens (classic)**
> 4. Click **Generate new token (classic)**
> 5. Give it a name like "Dashboard deploy"
> 6. Check the box next to **repo**
> 7. Click **Generate token**
> 8. Copy the token (starts with `ghp_...`) — **save this somewhere, you can only see it once**
> 9. Use this token as your "password" when git asks

After the push, refresh your GitHub repository page — you should see all your files there ✓

---

## PART 4 — Deploy to Vercel (make it live on the internet)

### Step 10: Create a Vercel account

1. Go to **https://vercel.com**
2. Click **Sign Up**
3. Choose **Continue with GitHub** — this links your Vercel and GitHub accounts automatically
4. Authorize Vercel to access your GitHub

### Step 11: Deploy your app

1. On the Vercel dashboard, click **Add New...** → **Project**
2. You'll see a list of your GitHub repositories. Find `iprescribe-payment-dashboard` and click **Import**
3. Vercel will auto-detect that it's a Vite project
4. Leave all settings as they are — just click **Deploy**
5. Wait about 60 seconds while it builds
6. You'll see a confetti animation and a URL like `https://iprescribe-payment-dashboard.vercel.app`

**Click that URL — your dashboard is now live on the internet!** ✓

---

## PART 5 — Set up the weekly email report

This is what makes the report send automatically every Monday morning.

### Step 12: Create a Resend account (free email service)

1. Go to **https://resend.com**
2. Click **Sign Up** → create a free account
3. After signing in, click **API Keys** in the left sidebar
4. Click **Create API Key**
5. Name it: `iPrescribe Dashboard`
6. Click **Add** — copy the key that starts with `re_...` and save it somewhere safe

> **Note about the "From" email address:**
> For testing, you can send from `onboarding@resend.dev` (Resend's test address) and it just works.
> For production, you'll need to verify your domain (drfirst.com) in Resend → Domains. That takes about 10 minutes and just involves adding a couple of DNS records. Resend walks you through it.

### Step 13: Create a Stripe restricted API key

For security, the weekly report should use a restricted key with read-only access — not your main secret key.

1. Go to **https://dashboard.stripe.com/apikeys**
2. Click **Create restricted key**
3. Name it: `iPrescribe Dashboard (read-only)`
4. Under **Subscriptions**, set to **Read**
5. Under **Customers**, set to **Read**
6. Under **Invoices**, set to **Read**
7. Click **Create key** — copy the key (starts with `rk_live_...`)

### Step 14: Add environment variables to Vercel

"Environment variables" are secret settings your app needs that you don't want to put in the code.

1. Go to your project on **vercel.com**
2. Click **Settings** (top navigation)
3. Click **Environment Variables** (left sidebar)
4. Add each of these one at a time by clicking **Add New**:

| Name | Value |
|---|---|
| `STRIPE_SECRET_KEY` | Your restricted Stripe key (`rk_live_...`) |
| `RESEND_API_KEY` | Your Resend key (`re_...`) |
| `REPORT_TO_EMAIL` | `joe@drfirst.com` |
| `REPORT_FROM_EMAIL` | `onboarding@resend.dev` *(for testing)* or `reports@drfirst.com` *(after domain setup)* |
| `DASHBOARD_URL` | Your Vercel URL, e.g. `https://iprescribe-payment-dashboard.vercel.app` |
| `CRON_SECRET` | Any random string, e.g. `mySecret123` |

5. After adding all of them, click **Redeploy** → **Redeploy** to apply the variables

### Step 15: Test the email manually

1. Open your dashboard URL in the browser
2. Log in with your Stripe key
3. Click the **"Send now"** button in the top header
4. Check your email — you should receive the report within 30 seconds ✓

### Step 16: Confirm the schedule

The report is set to run **every Monday at 8am Arizona time (1pm UTC)**.

To confirm it's working:
1. Go to your Vercel project
2. Click **Cron Jobs** in the left sidebar (under "Functions")
3. You'll see the weekly-report cron listed with its next run time

To change the schedule, edit `vercel.json` in your project:
```json
"schedule": "0 13 * * 1"
```
This uses "cron syntax": `minute hour day month weekday`
- `0 13 * * 1` = Monday at 1pm UTC (8am Arizona)
- `0 14 * * 1` = Monday at 2pm UTC (9am Arizona)
- `0 13 * * 5` = Friday at 1pm UTC

---

## PART 6 — Keeping it updated

Any time you make changes to the code:

1. Open Terminal in the project folder
2. Run:
   ```
   git add .
   git commit -m "Description of what changed"
   git push
   ```
3. Vercel automatically detects the push and redeploys in about 60 seconds

---

## Troubleshooting

**"npm: command not found"** → Node.js didn't install correctly. Re-download it from nodejs.org.

**"git: command not found"** → Git didn't install. Re-download from git-scm.com.

**Push asks for password and fails** → Make sure you're using a Personal Access Token (not your regular GitHub password). See Step 9.

**Dashboard shows "Could not connect"** → Double-check your Stripe key starts with `rk_live_` or `sk_live_` and has Subscriptions/Invoices read access.

**Email doesn't arrive** → Check spam folder. If using a custom From address (not `onboarding@resend.dev`), the domain needs to be verified in Resend first.

**Cron job doesn't appear in Vercel** → Vercel's cron feature requires the **Pro plan** (free tier doesn't include it, $20/month). As an alternative, use the **Zapier blueprint** from earlier — it's free and does the same thing.

---

## Need help?

Paste any error messages into a new Claude conversation and I can help debug.
