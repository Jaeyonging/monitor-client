import { useEffect, useRef, useState } from 'react'
import { Terminal as TermIcon, Maximize2, Minimize2 } from 'lucide-react'
import { Terminal } from 'xterm'
import { FitAddon } from 'xterm-addon-fit'
import 'xterm/css/xterm.css'
import { useAuthStore } from '../../store/authStore'
import { getStreamTicket } from '../../api'

export default function TerminalPage() {
  const termRef = useRef<HTMLDivElement>(null)
  const xtermRef = useRef<Terminal | null>(null)
  const fitRef = useRef<FitAddon | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const [status, setStatus] = useState<'connecting' | 'connected' | 'closed' | 'error'>('connecting')
  const [fullscreen, setFullscreen] = useState(false)
  const token = useAuthStore(s => s.token)


  useEffect(() => {
    if (!termRef.current) return

    const term = new Terminal({
      theme: {
        background: '#020617',
        foreground: '#e2e8f0',
        cursor: '#6366f1',
        selectionBackground: '#6366f133',
        black: '#1e293b',
        brightBlack: '#475569',
        red: '#f87171',
        brightRed: '#ef4444',
        green: '#4ade80',
        brightGreen: '#22c55e',
        yellow: '#facc15',
        brightYellow: '#eab308',
        blue: '#60a5fa',
        brightBlue: '#3b82f6',
        magenta: '#c084fc',
        brightMagenta: '#a855f7',
        cyan: '#22d3ee',
        brightCyan: '#06b6d4',
        white: '#e2e8f0',
        brightWhite: '#f8fafc',
      },
      fontFamily: '"JetBrains Mono", "Fira Code", "Cascadia Code", monospace',
      fontSize: 13,
      lineHeight: 1.4,
      cursorBlink: true,
      cursorStyle: 'block',
      scrollback: 5000,
    })

    const fit = new FitAddon()
    term.loadAddon(fit)
    term.open(termRef.current)
    fit.fit()

    xtermRef.current = term
    fitRef.current = fit

    // WebSocket 연결 — JWT 를 URL 에 싣지 않도록 1회용 티켓을 먼저 받는다
    let disposed = false
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    getStreamTicket()
      .then(({ data }) => {
        if (disposed) return
        const ws = new WebSocket(`${proto}//${window.location.host}/ws/terminal?ticket=${encodeURIComponent(data.ticket)}`)
        wsRef.current = ws

        ws.onopen = () => {
          setStatus('connected')
          ws.send(JSON.stringify({ type: 'resize', cols: term.cols, rows: term.rows }))
        }
        ws.onclose = () => {
          setStatus('closed')
          term.write('\r\n\x1b[31m[연결 끊김]\x1b[0m\r\n')
        }
        ws.onerror = () => setStatus('error')
        ws.onmessage = (e) => {
          try {
            const msg = JSON.parse(e.data)
            if (msg.type === 'data') term.write(msg.data)
            else if (msg.type === 'error') term.write(`\r\n\x1b[31m${msg.data}\x1b[0m\r\n`)
          } catch {}
        }
      })
      .catch(() => {
        if (disposed) return
        setStatus('error')
        term.write('\r\n\x1b[31m[터미널 인증 실패]\x1b[0m\r\n')
      })

    term.onData(data => {
      const ws = wsRef.current
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'data', data }))
      }
    })

    const resizeObs = new ResizeObserver(() => {
      fit.fit()
      const ws = wsRef.current
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'resize', cols: term.cols, rows: term.rows }))
      }
    })
    if (termRef.current) resizeObs.observe(termRef.current)

    return () => {
      disposed = true
      resizeObs.disconnect()
      wsRef.current?.close()
      term.dispose()
      wsRef.current = null
      xtermRef.current = null
    }
  }, [token])

  const toggleFullscreen = () => {
    setFullscreen(f => !f)
    setTimeout(() => fitRef.current?.fit(), 50)
  }

  const statusColor = { connecting: 'text-amber-400', connected: 'text-emerald-400', closed: 'text-slate-500', error: 'text-red-400' }
  const statusLabel = { connecting: '연결 중...', connected: '연결됨', closed: '연결 끊김', error: '오류' }

  return (
    <div className={`flex flex-col ${fullscreen ? 'fixed inset-0 z-50 bg-slate-950 p-0' : 'p-4 lg:p-6'}`} style={fullscreen ? {} : {}}>
      <div className={`flex items-center justify-between mb-3 ${fullscreen ? 'px-4 pt-3' : ''}`}>
        <div className="flex items-center gap-2">
          <TermIcon size={16} className="text-slate-400" />
          <h1 className="text-base font-semibold text-slate-100">웹 터미널</h1>
          <span className={`text-xs ${statusColor[status]}`}>● {statusLabel[status]}</span>
        </div>
        <button onClick={toggleFullscreen} className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors">
          {fullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </button>
      </div>
      <div
        ref={termRef}
        className={`flex-1 rounded-xl overflow-hidden border border-slate-800 ${fullscreen ? 'mx-4 mb-4' : 'h-[calc(100vh-12rem)]'}`}
        style={{ minHeight: fullscreen ? 0 : '400px' }}
      />
    </div>
  )
}
