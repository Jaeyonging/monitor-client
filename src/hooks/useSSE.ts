import { useState, useEffect, useRef } from 'react'
import { getStreamTicket } from '../api'

// EventSource 는 헤더를 못 붙여서 URL 로 인증값을 넘긴다.
// JWT 를 URL 에 실으면 Apache 접근 로그에 남으므로 30초짜리 1회용 티켓을 받아서 쓴다.
export function useSSE<T>(path: string, onData: (data: T) => void) {
  const [connected, setConnected] = useState(false)
  const onDataRef = useRef(onData)
  onDataRef.current = onData

  useEffect(() => {
    let es: EventSource | null = null
    let retry: ReturnType<typeof setTimeout> | undefined
    let disposed = false

    const connect = async () => {
      let ticket: string
      try {
        ticket = (await getStreamTicket()).data.ticket
      } catch {
        if (!disposed) retry = setTimeout(connect, 5000)
        return
      }
      if (disposed) return

      es = new EventSource(`${path}?ticket=${encodeURIComponent(ticket)}`)
      es.onopen = () => setConnected(true)
      es.onmessage = (e) => {
        try {
          onDataRef.current(JSON.parse(e.data))
          setConnected(true)
        } catch {}
      }
      es.onerror = () => {
        setConnected(false)
        // 티켓은 1회용이라 브라우저의 자동 재연결은 401 로 끝난다 → 새 티켓으로 직접 다시 붙는다
        es?.close()
        if (!disposed) retry = setTimeout(connect, 3000)
      }
    }

    connect()
    return () => {
      disposed = true
      clearTimeout(retry)
      es?.close()
    }
  }, [path])

  return connected
}
