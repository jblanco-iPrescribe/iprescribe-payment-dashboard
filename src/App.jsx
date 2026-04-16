import { useState, useCallback } from 'react'
import Setup from './components/Setup'
import Dashboard from './components/Dashboard'

export default function App() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('stripe_key') || '')
  const [connected, setConnected] = useState(false)

  const handleConnect = useCallback((key) => {
    localStorage.setItem('stripe_key', key)
    setApiKey(key)
    setConnected(true)
  }, [])

  const handleDisconnect = useCallback(() => {
    localStorage.removeItem('stripe_key')
    setApiKey('')
    setConnected(false)
  }, [])

  return connected
    ? <Dashboard apiKey={apiKey} onDisconnect={handleDisconnect} />
    : <Setup onConnect={handleConnect} savedKey={apiKey} />
}
