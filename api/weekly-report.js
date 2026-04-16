// api/weekly-report.js
// Vercel serverless function — runs on the cron schedule defined in vercel.json
// Queries Stripe for all payment issues and emails a report via Resend

const STRIPE_BASE = 'https://api.stripe.com/v1'
const RESEND_BASE = 'https://api.resend.com'

// ─── Stripe helpers ───────────────────────────────────────────────────────────

async function stripeGet(path, params = {}) {
  const url = new URL(`${STRIPE_BASE}${path}`)
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v))
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` }
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(`Stripe error: ${err.error?.message}`)
  }
  return res.json()
}

async function fetchAllByStatus(status) {
  const results = []
  let hasMore = true
  let startingAfter = null
  while (hasMore) {
    const params = { status, limit: 100, 'expand[]': 'data.customer' }
    if (startingAfter) params.starting_after = startingAfter
    const data = await stripeGet('/subscriptions', params)
    results.push(...data.data)
    hasMore = data.has_more
    if (hasMore && data.data.length > 0) startingAfter = data.data[data.data.length - 1].id
  }
  return results
}

async function fetchOpenInvoices() {
  const results = []
  let hasMore = true
  let startingAfter = null
  while (hasMore) {
    const params = { status: 'open', limit: 100, 'expand[]': 'data.customer' }
    if (startingAfter) params.starting_after = startingAfter
    const data = await stripeGet('/invoices', params)
    results.push(...data.data)
    hasMore = data.has_more
    if (hasMore && data.data.length > 0) startingAfter = data.data[data.data.length - 1].id
  }
  return results
}

function getCustomer(item) {
  const c = item.customer
  if (typeof c === 'object' && c) return { name: c.name || '—', email: c.email || '—', id: c.id }
  return { name: '—', email: '—', id: c }
}

// ─── Email builder ────────────────────────────────────────────────────────────

function buildHtmlEmail({ pastDue, unpaid, incomplete, incompleteExpired, openInvoices, generatedAt }) {
  const total = pastDue.length + unpaid.length + incomplete.length

  const tableRows = (arr, statusLabel, color) => arr.map(item => {
    const cust = getCustomer(item)
    const stripeUrl = `https://dashboard.stripe.com/subscriptions/${item.id}`
    return `
      <tr>
        <td style="padding:10px 12px; border-bottom:1px solid #f0f0f0;">
          <span style="display:inline-block;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:500;background:${color}22;color:${color};">${statusLabel}</span>
        </td>
        <td style="padding:10px 12px; border-bottom:1px solid #f0f0f0; font-size:13px; color:#111;">${cust.name}</td>
        <td style="padding:10px 12px; border-bottom:1px solid #f0f0f0; font-size:13px; color:#555;">${cust.email}</td>
        <td style="padding:10px 12px; border-bottom:1px solid #f0f0f0; font-family:monospace; font-size:11px; color:#999;">${item.id}</td>
        <td style="padding:10px 12px; border-bottom:1px solid #f0f0f0;">
          <a href="${stripeUrl}" style="color:#6366f1;font-size:12px;text-decoration:none;">View →</a>
        </td>
      </tr>`
  }).join('')

  const allRows = [
    ...tableRows(pastDue, 'Past due', '#f59e0b'),
    ...tableRows(unpaid, 'Unpaid', '#ef4444'),
    ...tableRows(incomplete, 'Incomplete', '#3b82f6'),
  ].join('')

  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f8f8f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:700px;margin:32px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
    
    <!-- Header -->
    <div style="background:#0a0a0f;padding:28px 32px;display:flex;align-items:center;justify-content:space-between;">
      <div>
        <div style="color:#8b8bff;font-size:11px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:4px;">iPrescribe · DrFirst</div>
        <div style="color:#fff;font-size:20px;font-weight:700;">Payment Issues Report</div>
      </div>
      <div style="text-align:right;">
        <div style="color:#555;font-size:11px;">Generated</div>
        <div style="color:#aaa;font-size:12px;">${generatedAt}</div>
      </div>
    </div>

    <!-- Summary -->
    <div style="padding:24px 32px;background:#fafafa;border-bottom:1px solid #f0f0f0;display:flex;gap:24px;flex-wrap:wrap;">
      <div style="text-align:center;min-width:80px;">
        <div style="font-size:32px;font-weight:700;color:${total > 0 ? '#ef4444' : '#22c55e'};">${total}</div>
        <div style="font-size:11px;color:#888;text-transform:uppercase;letter-spacing:0.05em;">Active issues</div>
      </div>
      <div style="width:1px;background:#e5e5e5;"></div>
      <div style="display:flex;gap:20px;flex-wrap:wrap;align-items:center;">
        <div><span style="font-size:20px;font-weight:600;color:#f59e0b;">${pastDue.length}</span> <span style="font-size:12px;color:#888;">past due</span></div>
        <div><span style="font-size:20px;font-weight:600;color:#ef4444;">${unpaid.length}</span> <span style="font-size:12px;color:#888;">unpaid</span></div>
        <div><span style="font-size:20px;font-weight:600;color:#3b82f6;">${incomplete.length}</span> <span style="font-size:12px;color:#888;">incomplete</span></div>
        <div><span style="font-size:20px;font-weight:600;color:#9ca3af;">${incompleteExpired.length}</span> <span style="font-size:12px;color:#888;">expired</span></div>
        <div><span style="font-size:20px;font-weight:600;color:#8b5cf6;">${openInvoices.length}</span> <span style="font-size:12px;color:#888;">open invoices</span></div>
      </div>
    </div>

    <!-- Table -->
    <div style="padding:24px 32px;">
      <table style="width:100%;border-collapse:collapse;">
        <thead>
          <tr style="background:#f8f8f8;">
            <th style="text-align:left;padding:8px 12px;font-size:11px;font-weight:500;color:#888;text-transform:uppercase;letter-spacing:0.06em;">Status</th>
            <th style="text-align:left;padding:8px 12px;font-size:11px;font-weight:500;color:#888;text-transform:uppercase;letter-spacing:0.06em;">Customer</th>
            <th style="text-align:left;padding:8px 12px;font-size:11px;font-weight:500;color:#888;text-transform:uppercase;letter-spacing:0.06em;">Email</th>
            <th style="text-align:left;padding:8px 12px;font-size:11px;font-weight:500;color:#888;text-transform:uppercase;letter-spacing:0.06em;">Subscription ID</th>
            <th style="text-align:left;padding:8px 12px;font-size:11px;font-weight:500;color:#888;text-transform:uppercase;letter-spacing:0.06em;">Link</th>
          </tr>
        </thead>
        <tbody>
          ${allRows || `<tr><td colspan="5" style="padding:32px;text-align:center;color:#888;font-size:13px;">No active payment issues this week</td></tr>`}
        </tbody>
      </table>
    </div>

    <!-- Footer -->
    <div style="padding:20px 32px;background:#f8f8f8;border-top:1px solid #f0f0f0;display:flex;justify-content:space-between;align-items:center;">
      <div style="font-size:12px;color:#aaa;">iPrescribe Payment Dashboard · Auto-generated weekly report</div>
      <a href="${process.env.DASHBOARD_URL || 'https://your-dashboard.vercel.app'}" style="font-size:12px;color:#6366f1;text-decoration:none;">Open dashboard →</a>
    </div>
  </div>
</body>
</html>`
}

// ─── Main handler ─────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  // Security: only allow Vercel cron requests (or manual GET with secret)
  const authHeader = req.headers['authorization']
  const cronSecret = process.env.CRON_SECRET

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  try {
    // Validate env vars
    const required = ['STRIPE_SECRET_KEY', 'RESEND_API_KEY', 'REPORT_TO_EMAIL']
    const missing = required.filter(k => !process.env[k])
    if (missing.length > 0) {
      throw new Error(`Missing environment variables: ${missing.join(', ')}`)
    }

    console.log('Starting weekly payment issues report...')

    // Fetch all data in parallel
    const [pastDue, unpaid, incomplete, incompleteExpired, openInvoices] = await Promise.all([
      fetchAllByStatus('past_due'),
      fetchAllByStatus('unpaid'),
      fetchAllByStatus('incomplete'),
      fetchAllByStatus('incomplete_expired'),
      fetchOpenInvoices(),
    ])

    const generatedAt = new Date().toLocaleString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
      hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
    })

    const total = pastDue.length + unpaid.length + incomplete.length
    const subject = total > 0
      ? `⚠️ iPrescribe: ${total} payment issue${total !== 1 ? 's' : ''} — ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
      : `✅ iPrescribe: No payment issues — ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`

    const html = buildHtmlEmail({ pastDue, unpaid, incomplete, incompleteExpired, openInvoices, generatedAt })

    // Send via Resend
    const emailRes = await fetch(`${RESEND_BASE}/emails`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.REPORT_FROM_EMAIL || 'iPrescribe Reports <reports@yourdomain.com>',
        to: [process.env.REPORT_TO_EMAIL],
        cc: process.env.REPORT_CC_EMAIL ? [process.env.REPORT_CC_EMAIL] : undefined,
        subject,
        html,
      })
    })

    if (!emailRes.ok) {
      const err = await emailRes.json()
      throw new Error(`Resend error: ${JSON.stringify(err)}`)
    }

    const emailData = await emailRes.json()
    console.log('Report sent successfully:', emailData.id)

    return res.status(200).json({
      success: true,
      emailId: emailData.id,
      summary: { pastDue: pastDue.length, unpaid: unpaid.length, incomplete: incomplete.length, incompleteExpired: incompleteExpired.length, openInvoices: openInvoices.length, total }
    })

  } catch (error) {
    console.error('Report failed:', error.message)
    return res.status(500).json({ success: false, error: error.message })
  }
}
