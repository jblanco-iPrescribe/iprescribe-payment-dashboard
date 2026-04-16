import { useState, useEffect, useCallback } from 'react'
import { fetchAllProblemSubs, fetchAccountInfo, buildEmailBody } from '../stripe'

const STATUS_META = {
  past_due:            { label: 'Past due',           color: 'var(--amber)', bg: 'var(--amber-bg)' },
  unpaid:              { label: 'Unpaid',             color: 'var(--red)',   bg: 'var(--red-bg)' },
  incomplete:          { label: 'Incomplete',         color: 'var(--blue)',  bg: 'var(--blue-bg)' },
  incomplete_expired:  { label: 'Expired',            color: 'var(--gray)',  bg: 'var(--gray-bg)' },
  open_invoices:       { label: 'Open invoices',      color: 'var(--accent2)', bg: 'rgba(168,157,249,0.1)' },
}

function Badge({ status }) {
  const m = STATUS_META[status] || STATUS_META.incomplete
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 10px',
      borderRadius: '999px',
      fontSize: '11px',
      fontWeight: 500,
      background: m.bg,
      color: m.color,
      fontFamily: 'var(--font-mono)',
      letterSpacing: '0.02em',
    }}>
      {m.label}
    </span>
  )
}

function MetricCard({ label, value, color, onClick, active }) {
  return (
    <button onClick={onClick} style={{
      background: active ? 'var(--bg3)' : 'var(--bg2)',
      border: `1px solid ${active ? color : 'var(--border)'}`,
      borderRadius: '12px',
      padding: '1.25rem',
      textAlign: 'left',
      cursor: 'pointer',
      transition: 'all 0.15s',
      outline: 'none',
      width: '100%',
    }}>
      <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text2)', marginBottom: '8px', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{label}</div>
      <div style={{ fontSize: '32px', fontFamily: 'var(--font-display)', fontWeight: 700, color: active ? color : 'var(--text)', lineHeight: 1 }}>{value}</div>
    </button>
  )
}

function CustomerName(sub) {
  const c = sub.customer
  if (typeof c === 'object' && c) return c.name || c.email || c.id
  return sub.customer_id || '—'
}

function CustomerEmail(sub) {
  const c = sub.customer
  if (typeof c === 'object' && c) return c.email || '—'
  return '—'
}

export default function Dashboard({ apiKey, onDisconnect }) {
  const [data, setData] = useState(null)
  const [account, setAccount] = useState(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [lastRun, setLastRun] = useState(null)
  const [copied, setCopied] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [testSending, setTestSending] = useState(false)
  const [testSent, setTestSent] = useState(false)

  const sendTestReport = useCallback(async () => {
    setTestSending(true)
    try {
      const res = await fetch('/api/weekly-report', {
        headers: { Authorization: `Bearer ${window.__CRON_SECRET || ''}` }
      })
      if (!res.ok) throw new Error('Failed')
      setTestSent(true)
      setTimeout(() => setTestSent(false), 4000)
    } catch {
      alert('Could not trigger report. Make sure RESEND_API_KEY and REPORT_TO_EMAIL are set in your Vercel environment variables.')
    } finally {
      setTestSending(false)
    }
  }, [])

  const runReport = useCallback(async () => {
    setLoading(true)
    setError('')
    setData(null)
    try {
      const [acctResult, results] = await Promise.allSettled([
        fetchAccountInfo(apiKey),
        fetchAllProblemSubs(apiKey, setProgress)
      ])
      if (acctResult.status === 'fulfilled') setAccount(acctResult.value)
      if (results.status === 'rejected') throw new Error(results.reason?.message || 'Failed to fetch Stripe data')
      setData(results.value)
      setLastRun(new Date())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
      setProgress('')
    }
  }, [apiKey])

  useEffect(() => { runReport() }, [runReport])

  const allIssues = data ? [
    ...(data.past_due || []).map(s => ({ ...s, _status: 'past_due', _type: 'subscription' })),
    ...(data.unpaid || []).map(s => ({ ...s, _status: 'unpaid', _type: 'subscription' })),
    ...(data.incomplete || []).map(s => ({ ...s, _status: 'incomplete', _type: 'subscription' })),
    ...(data.incomplete_expired || []).map(s => ({ ...s, _status: 'incomplete_expired', _type: 'subscription' })),
    ...(data.open_invoices || []).map(s => ({ ...s, _status: 'open_invoices', _type: 'invoice' })),
  ] : []

  const filtered = allIssues.filter(item => {
    if (filter !== 'all' && item._status !== filter) return false
    if (search) {
      const q = search.toLowerCase()
      const name = CustomerName(item).toLowerCase()
      const email = CustomerEmail(item).toLowerCase()
      const id = (item.id || '').toLowerCase()
      if (!name.includes(q) && !email.includes(q) && !id.includes(q)) return false
    }
    return true
  })

  const totals = data ? {
    past_due: data.past_due?.length || 0,
    unpaid: data.unpaid?.length || 0,
    incomplete: data.incomplete?.length || 0,
    incomplete_expired: data.incomplete_expired?.length || 0,
    open_invoices: data.open_invoices?.length || 0,
  } : null

  const totalActive = totals ? totals.past_due + totals.unpaid + totals.incomplete : 0

  const copyReport = () => {
    if (!data) return
    const body = buildEmailBody(data, account?.settings?.dashboard?.display_name || 'iPrescribe', lastRun?.toLocaleString())
    navigator.clipboard.writeText(body).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    })
  }

  const mailtoReport = () => {
    if (!data) return
    const body = buildEmailBody(data, account?.settings?.dashboard?.display_name || 'iPrescribe', lastRun?.toLocaleString())
    const subject = `iPrescribe Payment Issues — ${lastRun?.toLocaleDateString()}`
    const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    window.open(mailto)
    setEmailSent(true)
    setTimeout(() => setEmailSent(false), 3000)
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{
        borderBottom: '1px solid var(--border)',
        padding: '0 2rem',
        height: '56px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        background: 'rgba(10,10,15,0.95)',
        backdropFilter: 'blur(8px)',
        zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent)', flexShrink: 0 }} />
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '13px', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text)' }}>
            iPrescribe · Payment Issues
          </span>
          {account && (
            <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text3)', marginLeft: '4px' }}>
              {account.settings?.dashboard?.display_name || account.id}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {lastRun && (
            <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text3)' }}>
              {lastRun.toLocaleTimeString()}
            </span>
          )}
          <HeaderBtn onClick={runReport} disabled={loading}>
            {loading ? '...' : 'Refresh'}
          </HeaderBtn>
          <HeaderBtn onClick={copyReport} disabled={!data}>
            {copied ? 'Copied!' : 'Copy report'}
          </HeaderBtn>
          <HeaderBtn onClick={mailtoReport} disabled={!data} highlight>
            {emailSent ? 'Opening...' : 'Email report →'}
          </HeaderBtn>
          <HeaderBtn onClick={sendTestReport} disabled={!data || testSending}>
            {testSending ? 'Sending...' : testSent ? '✓ Sent!' : 'Send now'}
          </HeaderBtn>
          <HeaderBtn onClick={onDisconnect}>Disconnect</HeaderBtn>
        </div>
      </header>

      {/* Main */}
      <main style={{ flex: 1, padding: '2rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>

        {/* Loading state */}
        {loading && (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div style={{ width: '24px', height: '24px', border: '2px solid var(--border2)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.7s linear infinite', margin: '0 auto 1rem' }} />
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--text2)' }}>{progress || 'Connecting to Stripe...'}</div>
          </div>
        )}

        {/* Error state */}
        {error && !loading && (
          <div style={{ padding: '1rem 1.25rem', background: 'var(--red-bg)', border: '1px solid rgba(240,82,82,0.2)', borderRadius: '10px', color: 'var(--red)', fontSize: '13px', marginBottom: '1.5rem' }}>
            {error}
          </div>
        )}

        {/* Summary cards */}
        {totals && !loading && (
          <div style={{ animation: 'fadeIn 0.3s ease' }}>
            {/* Total banner */}
            <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'baseline', gap: '12px' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '42px', fontWeight: 800, color: totalActive > 0 ? 'var(--red)' : 'var(--green)', lineHeight: 1 }}>
                {totalActive}
              </span>
              <span style={{ color: 'var(--text2)', fontSize: '14px' }}>
                active payment issues · {lastRun?.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </span>
            </div>

            {/* Metric cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', marginBottom: '1.5rem' }}>
              <MetricCard label="All issues" value={allIssues.length} color="var(--text)" onClick={() => setFilter('all')} active={filter === 'all'} />
              <MetricCard label="Past due" value={totals.past_due} color="var(--amber)" onClick={() => setFilter(filter === 'past_due' ? 'all' : 'past_due')} active={filter === 'past_due'} />
              <MetricCard label="Unpaid" value={totals.unpaid} color="var(--red)" onClick={() => setFilter(filter === 'unpaid' ? 'all' : 'unpaid')} active={filter === 'unpaid'} />
              <MetricCard label="Incomplete" value={totals.incomplete} color="var(--blue)" onClick={() => setFilter(filter === 'incomplete' ? 'all' : 'incomplete')} active={filter === 'incomplete'} />
              <MetricCard label="Expired" value={totals.incomplete_expired} color="var(--gray)" onClick={() => setFilter(filter === 'incomplete_expired' ? 'all' : 'incomplete_expired')} active={filter === 'incomplete_expired'} />
              <MetricCard label="Open invoices" value={totals.open_invoices} color="var(--accent2)" onClick={() => setFilter(filter === 'open_invoices' ? 'all' : 'open_invoices')} active={filter === 'open_invoices'} />
            </div>

            {/* Search */}
            <div style={{ marginBottom: '1rem' }}>
              <input
                type="text"
                placeholder="Search by name, email, or ID..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{
                  background: 'var(--bg2)',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  color: 'var(--text)',
                  fontSize: '13px',
                  width: '100%',
                  maxWidth: '360px',
                  outline: 'none',
                  fontFamily: 'var(--font-body)',
                }}
                onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                onBlur={e => e.target.style.borderColor = 'var(--border)'}
              />
            </div>

            {/* Table */}
            <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg3)', borderBottom: '1px solid var(--border)' }}>
                      {['Status', 'Customer', 'Email', 'ID', 'Qty', 'Action'].map(h => (
                        <th key={h} style={{ textAlign: 'left', padding: '10px 16px', fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 500, color: 'var(--text2)', letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={6} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text3)', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                          No issues match current filter
                        </td>
                      </tr>
                    )}
                    {filtered.map((item, i) => (
                      <tr key={item.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.1s', cursor: 'default' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg3)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}><Badge status={item._status} /></td>
                        <td style={{ padding: '12px 16px', color: 'var(--text)', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {CustomerName(item)}
                        </td>
                        <td style={{ padding: '12px 16px', color: 'var(--text2)', fontFamily: 'var(--font-mono)', fontSize: '12px', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {CustomerEmail(item)}
                        </td>
                        <td style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text3)', whiteSpace: 'nowrap' }}>
                          {item.id}
                        </td>
                        <td style={{ padding: '12px 16px', color: 'var(--text2)', textAlign: 'center' }}>
                          {item.items?.data?.[0]?.quantity ?? '—'}
                        </td>
                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                          <a
                            href={`https://dashboard.stripe.com/${item._type === 'invoice' ? 'invoices' : 'subscriptions'}/${item.id}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: 'var(--accent2)', fontSize: '11px', fontFamily: 'var(--font-mono)', textDecoration: 'none' }}
                          >
                            View in Stripe →
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filtered.length > 0 && (
                <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text3)', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Showing {filtered.length} of {allIssues.length} records</span>
                  <span>iPrescribe · acct_1Hz4kkBdAYGngbu9</span>
                </div>
              )}
            </div>

          </div>
        )}
      </main>
    </div>
  )
}

function HeaderBtn({ children, onClick, disabled, highlight }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: highlight ? 'var(--accent)' : 'transparent',
        border: `1px solid ${highlight ? 'transparent' : 'var(--border2)'}`,
        borderRadius: '6px',
        padding: '5px 12px',
        color: highlight ? '#fff' : 'var(--text2)',
        fontSize: '12px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        fontFamily: 'var(--font-body)',
        transition: 'all 0.1s',
        whiteSpace: 'nowrap',
      }}
      onMouseEnter={e => { if (!disabled && !highlight) e.target.style.color = 'var(--text)' }}
      onMouseLeave={e => { if (!disabled && !highlight) e.target.style.color = 'var(--text2)' }}
    >
      {children}
    </button>
  )
}
