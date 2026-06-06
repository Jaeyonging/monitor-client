import { useState, useEffect, useRef } from 'react'

export function useSSE<T>(path: string, onData: (data: T) => void) {
  const [connected, setConnected] = useState(false)
  const onDataRef = useRef(onData)
  onDataRef.current = onData

  useEffect(() => {
    const token = localStorage.getItem('monitor_token')
    const es = new EventSource(`${path}?token=${encodeURIComponent(token || '')}`)

    es.onopen = () => setConnected(true)
    es.onmessage = (e) => {
      try {
        onDataRef.current(JSON.parse(e.data))
        setConnected(true)
      } catch {}
    }
    es.onerror = () => setConnected(false)

    return () => es.close()
  }, [path])

  return connected
}
