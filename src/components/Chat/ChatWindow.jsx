import React, { useState, useRef, useEffect } from 'react'
import { useMessages } from '../../hooks/useMessages.js'
import { useAuth } from '../../store/authStore.jsx'
import { useTheme } from '../../store/themeStore.jsx'
import { Avatar } from './ConversationSidebar.jsx'
import { Lock, Send, AlertTriangle, Shield, RefreshCw, ShieldCheck, Eye, EyeOff, Info } from 'lucide-react'
import { format, isToday, isYesterday } from 'date-fns'

export default function ChatWindow({ recipient }) {
  const { user } = useAuth()
  const { isDark } = useTheme()
  const { messages, loading, sending, error, sendMessage, refresh } = useMessages(recipient.id)
  const [input, setInput] = useState('')
  const [sendError, setSendError] = useState(null)
  const [showInfo, setShowInfo] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!input.trim() || sending) return
    const text = input.trim()
    setInput('')
    setSendError(null)
    try { await sendMessage(text) }
    catch (err) { setSendError(err.message); setInput(text) }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e) }
  }

  const grouped = groupByDate(messages)

  const bg = isDark ? 'bg-void' : 'bg-slate-50'
  const headerBg = isDark ? 'bg-surface/50 border-border backdrop-blur-sm' : 'bg-white border-slate-200'
  const inputBg = isDark
    ? 'bg-panel border-border text-white placeholder-ghost focus:border-accent focus:ring-accent/30'
    : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-indigo-400 focus:ring-indigo-300/30'
  const footerCls = isDark ? 'text-ghost/50' : 'text-slate-400'

  return (
    <div className={`flex flex-col h-full transition-colors duration-300 ${bg}`}>
      {/* Header */}
      <div className={`flex items-center gap-3 px-5 py-3.5 border-b shrink-0 ${headerBg}`}>
        <Avatar name={recipient.username} size="md" isDark={isDark} />
        <div className="flex-1 min-w-0">
          <p className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>{recipient.username}</p>
          <div className="encrypted-badge text-xs mt-0.5">
            <ShieldCheck className="w-2.5 h-2.5" />
            End-to-end encrypted
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={refresh} className={`p-2 rounded-xl transition-all ${isDark ? 'text-ghost hover:text-fog hover:bg-muted' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`} title="Refresh">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button onClick={() => setShowInfo(!showInfo)}
            className={`p-2 rounded-xl transition-all ${showInfo
              ? isDark ? 'text-accent bg-accent/10' : 'text-indigo-600 bg-indigo-50'
              : isDark ? 'text-ghost hover:text-fog hover:bg-muted' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
            }`} title="Encryption info">
            <Info className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Info panel */}
      {showInfo && (
        <div className={`px-5 py-3 border-b animate-slide-up ${isDark ? 'bg-panel border-border' : 'bg-indigo-50/60 border-indigo-100'}`}>
          <div className="flex items-start gap-3">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isDark ? 'bg-jade/10 border border-jade/20' : 'bg-emerald-50 border border-emerald-200'}`}>
              <Shield className="w-4 h-4 text-jade" />
            </div>
            <div>
              <p className={`text-xs font-semibold mb-1 ${isDark ? 'text-white' : 'text-slate-800'}`}>Encryption details</p>
              <p className={`text-xs leading-relaxed ${isDark ? 'text-ghost' : 'text-slate-500'}`}>
                Messages encrypted with <span className="font-mono text-jade">AES-256-GCM</span>. The key is wrapped with{' '}
                <span className="font-mono text-jade">RSA-2048-OAEP</span> using {recipient.username}'s public key.
                Server stores only ciphertext.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className={`w-6 h-6 rounded-full border-2 border-t-transparent animate-spin mx-auto mb-2 ${isDark ? 'border-accent/30 border-t-accent' : 'border-indigo-200 border-t-indigo-500'}`} />
              <p className={`text-xs ${isDark ? 'text-ghost' : 'text-slate-400'}`}>Fetching encrypted messages…</p>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${isDark ? 'bg-accent/10 border border-accent/20' : 'bg-indigo-50 border border-indigo-200'}`}>
              <Lock className={`w-5 h-5 ${isDark ? 'text-accent' : 'text-indigo-500'}`} />
            </div>
            <p className={`font-medium text-sm ${isDark ? 'text-fog' : 'text-slate-600'}`}>Start a secure conversation</p>
            <p className={`text-xs mt-1 max-w-xs ${isDark ? 'text-ghost' : 'text-slate-400'}`}>
              All messages are encrypted on your device before sending.
            </p>
          </div>
        ) : (
          <>
            {grouped.map(({ date, messages: dayMsgs }) => (
              <div key={date}>
                <div className="flex items-center gap-3 py-3">
                  <div className={`flex-1 h-px ${isDark ? 'bg-border' : 'bg-slate-200'}`} />
                  <p className={`text-xs font-mono shrink-0 ${isDark ? 'text-ghost' : 'text-slate-400'}`}>{date}</p>
                  <div className={`flex-1 h-px ${isDark ? 'bg-border' : 'bg-slate-200'}`} />
                </div>
                {dayMsgs.map((msg, idx) => (
                  <MessageBubble key={msg.id} message={msg} prevMessage={idx > 0 ? dayMsgs[idx-1] : null} isDark={isDark} />
                ))}
              </div>
            ))}
            <div ref={bottomRef} />
          </>
        )}
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-400/20 mx-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <p className="text-red-400 text-xs">{error}</p>
          </div>
        )}
      </div>

      {/* Send error */}
      {sendError && (
        <div className="px-4 pb-2">
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-500/10 border border-red-400/20">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <p className="text-red-400 text-xs flex-1">{sendError}</p>
            <button onClick={() => setSendError(null)} className="text-red-400/60 hover:text-red-400">×</button>
          </div>
        </div>
      )}

      {/* Input */}
      <div className={`px-4 pb-4 pt-2 shrink-0 border-t ${isDark ? 'border-border' : 'border-slate-200 bg-white'}`}>
        <form onSubmit={handleSend} className="flex items-end gap-2">
          <div className="flex-1 relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Message ${recipient.username} (encrypted)`}
              rows={1}
              className={`w-full pl-4 pr-8 py-3 rounded-xl border text-sm leading-relaxed min-h-[46px] max-h-[140px] overflow-y-auto resize-none transition-all focus:outline-none focus:ring-1 ${inputBg}`}
              onInput={(e) => { e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px' }}
              disabled={sending}
            />
            <div className="absolute bottom-2.5 right-3">
              <Lock className="w-3 h-3 text-jade/60" />
            </div>
          </div>
          <button type="submit" disabled={!input.trim() || sending}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-200 shrink-0 disabled:opacity-40 disabled:cursor-not-allowed
              ${isDark
                ? 'bg-accent hover:bg-accent-dim shadow-accent-glow'
                : 'bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-300/40'
              }`}>
            {sending
              ? <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              : <Send className="w-4 h-4 text-white" />
            }
          </button>
        </form>
        <p className={`text-center text-xs mt-2 font-mono ${footerCls}`}>🔒 AES-256-GCM + RSA-OAEP</p>
      </div>
    </div>
  )
}

function MessageBubble({ message, prevMessage, isDark }) {
  const [showRaw, setShowRaw] = useState(false)
  const isMine = message.isMine
  const sameAsPrev = prevMessage && prevMessage.isMine === isMine
  const timeStr = message.created_at ? format(new Date(message.created_at), 'HH:mm') : ''

  return (
    <div className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${sameAsPrev ? 'mt-0.5' : 'mt-3'} animate-slide-up`}>
      <div className={`max-w-xs md:max-w-sm lg:max-w-md flex flex-col gap-1 ${isMine ? 'items-end' : 'items-start'}`}>
        <div className={`px-4 py-2.5 rounded-2xl
          ${isMine
            ? isDark
              ? 'bg-accent/20 border border-accent/20 rounded-tr-md'
              : 'bg-indigo-600 text-white rounded-tr-md'
            : isDark
              ? 'bg-panel border border-border rounded-tl-md'
              : 'bg-white border border-slate-200 rounded-tl-md shadow-sm'
          }`}>
          {message.decryptError ? (
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <p className="text-xs italic">Decryption failed</p>
            </div>
          ) : (
            <p className={`text-sm leading-relaxed whitespace-pre-wrap break-words
              ${isMine
                ? isDark ? 'text-white/90' : 'text-white'
                : isDark ? 'text-white/90' : 'text-slate-800'
              }`}>
              {message.plaintext}
            </p>
          )}
        </div>

        <div className={`flex items-center gap-2 px-1 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
          <span className={`text-xs font-mono ${isDark ? 'text-ghost' : 'text-slate-400'}`}>{timeStr}</span>
          <span className="encrypted-badge text-xs">
            <Lock className="w-2 h-2" />encrypted
          </span>
          {message.ciphertext && (
            <button onClick={() => setShowRaw(!showRaw)}
              className={`transition-colors ${isDark ? 'text-ghost hover:text-fog' : 'text-slate-300 hover:text-slate-500'}`}
              title="View ciphertext">
              {showRaw ? <EyeOff className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5" />}
            </button>
          )}
        </div>

        {showRaw && (
          <div className={`w-full p-2 rounded-lg border animate-fade-in ${isDark ? 'bg-panel border-border' : 'bg-slate-100 border-slate-200'}`}>
            <p className={`text-xs font-mono mb-1 ${isDark ? 'text-ghost' : 'text-slate-400'}`}>Server ciphertext:</p>
            <p className="text-jade/70 text-xs font-mono break-all leading-relaxed line-clamp-3">
              {message.ciphertext?.slice(0, 120)}…
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

function groupByDate(messages) {
  const groups = {}
  messages.forEach((msg) => {
    const d = msg.created_at ? new Date(msg.created_at) : new Date()
    let label = isToday(d) ? 'Today' : isYesterday(d) ? 'Yesterday' : format(d, 'MMMM d, yyyy')
    if (!groups[label]) groups[label] = []
    groups[label].push(msg)
  })
  return Object.entries(groups).map(([date, messages]) => ({ date, messages }))
}
