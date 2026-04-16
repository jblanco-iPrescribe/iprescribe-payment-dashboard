const BASE = 'https://api.stripe.com/v1'

async function stripeGet(apiKey, path, params = {}) {
  const url = new URL(`${BASE}${path}`)
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v))
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${apiKey}` }
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.error?.message || 'Stripe API error')
  }
  return res.json()
}

export async function fetchAllProblemSubs(apiKey, onProgress) {
  const statuses = ['past_due', 'unpaid', 'incomplete', 'incomplete_expired']
  const results = { past_due: [], unpaid: [], incomplete: [], incomplete_expired: [] }

  for (const status of statuses) {
    onProgress?.(`Fetching ${status.replace('_', ' ')} subscriptions...`)
    let hasMore = true
    let startingAfter = null

    while (hasMore) {
      const params = { status, limit: 100, 'expand[]': 'data.customer' }
      if (startingAfter) params.starting_after = startingAfter

      const data = await stripeGet(apiKey, '/subscriptions', params)
      results[status].push(...data.data)
      hasMore = data.has_more
      if (hasMore && data.data.length > 0) {
        startingAfter = data.data[data.data.length - 1].id
      }
    }
  }

  onProgress?.('Fetching open invoices...')
  let invoices = []
  let hasMore = true
  let startingAfter = null
  while (hasMore) {
    const params = { status: 'open', limit: 100, 'expand[]': 'data.customer' }
    if (startingAfter) params.starting_after = startingAfter
    const data = await stripeGet(apiKey, '/invoices', params)
    invoices.push(...data.data)
    hasMore = data.has_more
    if (hasMore && data.data.length > 0) startingAfter = data.data[data.data.length - 1].id
  }

  return { ...results, open_invoices: invoices }
}

export async function fetchAccountInfo(apiKey) {
  return stripeGet(apiKey, '/account')
}

export function buildEmailBody(data, accountName, generatedAt) {
  const pd = data.past_due?.length || 0
  const up = data.unpaid?.length || 0
  const inc = data.incomplete?.length || 0
  const exp = data.incomplete_expired?.length || 0
  const oi = data.open_invoices?.length || 0
  const total = pd + up + inc

  const rows = (arr, status) => arr.map(sub => {
    const cust = sub.customer
    const name = typeof cust === 'object' ? (cust.name || cust.email || cust.id) : cust
    const email = typeof cust === 'object' ? cust.email : ''
    return `  ${status.toUpperCase().padEnd(20)} | ${(name||'').padEnd(30)} | ${(email||'').padEnd(35)} | ${sub.id}`
  }).join('\n')

  return `iPrescribe Payment Issues Report
Generated: ${generatedAt}
Account: ${accountName}
${'─'.repeat(60)}

SUMMARY
  Past due:           ${pd}
  Unpaid:             ${up}
  Incomplete:         ${inc}
  Incomplete expired: ${exp}
  Open invoices:      ${oi}
  TOTAL ACTIVE:       ${total}

${'─'.repeat(60)}
STATUS               | CUSTOMER                       | EMAIL                               | SUBSCRIPTION ID
${'─'.repeat(110)}
${rows(data.past_due||[], 'past_due')}
${rows(data.unpaid||[], 'unpaid')}
${rows(data.incomplete||[], 'incomplete')}

View full report: https://dashboard.stripe.com/subscriptions

---
iPrescribe · DrFirst Billing Operations
`
}
