import { useState } from 'react'

const styles = {
  wrap: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg)',
    padding: '2rem',
  },
  inner: {
    width: '100%',
    maxWidth: '420px',
    animation: 'fadeIn 0.4s ease',
  },
  logo: {
    fontFamily: 'var(--font-display)',
    fontWeight: 800,
    fontSize: '13px',
    letterSpacing: '0.15em',
    textTransform: 'uppercase',
    color: 'var(--accent)',
    marginBottom: '3rem',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  dot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: 'var(--accent)',
  },
  heading: {
    fontFamily: 'var(--font-display)',
    fontSize: '32px',
    fontWeight: 700,
    color: 'var(--text)',
    marginBottom: '8px',
    lineHeight: 1.2,
  },
  sub: {
    color: 'var(--text2)',
    fontSize: '14px',
    marginBottom: '2.5rem',
    lineHeight: 1.6,
  },
  label: {
    display: 'block',
    fontSize: '11px',
    fontWeight: 500,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: 'var(--text2)',
    marginBottom: '8px',
  },
  input: {
    width: '100%',
    background: 'var(--bg2)',
    border: '1px solid var(--border2)',
    borderRadius: '8px',
    padding: '12px 14px',
    color: 'var(--text)',
    fontSize: '13px',
    fontFamily: 'var(--font-mono)',
    outline: 'none',
    transition: 'border-color 0.15s',
    marginBottom: '1rem',
  },
  btn: {
    width: '100%',
    background: 'var(--accent)',
    border: 'none',
    borderRadius: '8px',
    padding: '13px',
    color: '#fff',
    fontSize: '14px',
    fontWeight: 600,
    fontFamily: 'var(--font-display)',
    cursor: 'pointer',
    transition: 'opacity 0.15s, transform 0.1s',
    letterSpacing: '0.03em',
  },
  hint: {
    marginTop: '1.5rem',
    padding: '12px 14px',
    background: 'var(--bg3)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    fontSize: '12px',
    color: 'var(--text2)',
    lineHeight: 1.6,
  },
  hintLink: {
    color: 'var(--accent2)',
    textDecoration: 'none',
  },
  err: {
    marginTop: '8px',
    fontSize: '12px',
    color: 'var(--red)',
    padding: '8px 12px',
    background: 'var(--red-bg)',
    borderRadius: '6px',
  }
}

export default function Setup({ onConnect, savedKey }) {
  const [key, setKey] = useState(savedKey || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleConnect = async () => {
    if (!key.startsWith('sk_') && !key.startsWith('rk_')) {
      setError('API key must start with sk_live_, sk_test_, rk_live_, or rk_test_')
      return
    }
    if (key.length < 20) {
      setError('That key looks too short — please paste the full key')
      return
    }
    onConnect(key)
  }

  return (
    <div style={styles.wrap}>
      <div style={styles.inner}>
        <div style={styles.logo}>
          <div style={styles.dot} />
          iPrescribe Billing · v4
        </div>
        <h1 style={styles.heading}>Payment Issues<br />Dashboard</h1>
        <p style={styles.sub}>Connect your Stripe account to monitor past due, unpaid, and failed subscriptions in real time.</p>

        <label style={styles.label}>Stripe secret key</label>
        <input
          type="password"
          style={styles.input}
          placeholder="sk_live_..."
          value={key}
          onChange={e => setKey(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleConnect()}
          onFocus={e => e.target.style.borderColor = 'var(--accent)'}
          onBlur={e => e.target.style.borderColor = 'var(--border2)'}
        />
        {error && <div style={styles.err}>{error}</div>}

        <button
          style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
          onClick={handleConnect}
          disabled={loading}
          onMouseEnter={e => e.target.style.opacity = '0.88'}
          onMouseLeave={e => e.target.style.opacity = '1'}
        >
          {loading ? 'Connecting...' : 'Connect Stripe →'}
        </button>

        <div style={styles.hint}>
          Find your key at{' '}
          <a href="https://dashboard.stripe.com/apikeys" target="_blank" style={styles.hintLink}>
            dashboard.stripe.com/apikeys
          </a>
          . Use a <strong style={{ color: 'var(--text)' }}>restricted key</strong> with read-only access to Customers, Subscriptions, and Invoices for best security.
          <br /><br />
          Your key is stored only in your browser's local storage and never sent anywhere except directly to Stripe.
        </div>
      </div>
    </div>
  )
}
