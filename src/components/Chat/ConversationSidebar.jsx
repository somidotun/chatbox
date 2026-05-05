import React, { useState, useEffect } from 'react'
import { useAuth } from '../../store/authStore.jsx'
import { useTheme } from '../../store/themeStore.jsx'
import { usersAPI } from '../../api/client.js'
import { useConversations } from '../../hooks/useMessages.js'
import { Lock, Search, LogOut, Shield, Plus, X, MessageSquare, Sun, Moon } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

export default function ConversationSidebar({ selectedUserId, onSelectUser }) {
  const { user, logout, keyReady } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const { conversations, loading } = useConversations()
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [showSearch, setShowSearch] = useState(false)

  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return }
    const timeout = setTimeout(async () => {
      setSearching(true)
      try {
        const res = await usersAPI.search(searchQuery)
        setSearchResults((res.data || []).filter(u => u.id !== user.id))
      } catch { setSearchResults([]) }
      finally { setSearching(false) }
    }, 400)
    return () => clearTimeout(timeout)
  }, [searchQuery, user.id])

  const handleSelectUser = (u) => {
    onSelectUser(u)
    setShowSearch(false)
    setSearchQuery('')
    setSearchResults([])
  }

  const sidebarBase = isDark
    ? 'bg-surface border-border'
    : 'bg-white border-slate-200'

  const itemHover = isDark ? 'hover:bg-panel' : 'hover:bg-slate-50'
  const textMain = isDark ? 'text-white' : 'text-slate-900'
  const textSub = isDark ? 'text-fog' : 'text-slate-500'
  const textGhost = isDark ? 'text-ghost' : 'text-slate-400'
  const divider = isDark ? 'border-border' : 'border-slate-100'
  const inputCls = isDark
    ? 'bg-panel border-border text-white placeholder-ghost focus:border-accent focus:ring-accent/30'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-indigo-400 focus:ring-indigo-300/30'

  return (
    <div className={`w-72 lg:w-80 h-full flex flex-col border-r shrink-0 transition-colors duration-300 ${sidebarBase}`}>
      {/* Header */}
      <div className={`p-4 border-b ${divider}`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${isDark ? 'bg-accent/15 border border-accent/25' : 'bg-indigo-50 border border-indigo-200'}`}>
              <Lock className={`w-3.5 h-3.5 ${isDark ? 'text-accent' : 'text-indigo-600'}`} />
            </div>
            <span className={`font-display font-bold text-sm tracking-tight ${textMain}`}>SMD ChatBox</span>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={toggleTheme}
              className={`p-1.5 rounded-lg transition-all ${isDark ? 'text-ghost hover:text-fog hover:bg-muted' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}
              title="Toggle theme">
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button onClick={() => setShowSearch(!showSearch)}
              className={`p-1.5 rounded-lg transition-all ${isDark ? 'text-ghost hover:text-fog hover:bg-muted' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}
              title="New conversation">
              <Plus className="w-4 h-4" />
            </button>
            <button onClick={logout}
              className={`p-1.5 rounded-lg transition-all ${isDark ? 'text-ghost hover:text-coral hover:bg-red-500/10' : 'text-slate-400 hover:text-red-500 hover:bg-red-50'}`}
              title="Logout">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Key status */}
        <div className={`inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-full border
          ${keyReady
            ? 'text-jade border-jade/20 bg-jade/5'
            : 'text-red-400 border-red-400/20 bg-red-400/5'
          }`}>
          <div className={`w-1.5 h-1.5 rounded-full ${keyReady ? 'bg-jade animate-pulse-dot' : 'bg-red-400'}`} />
          {keyReady ? 'Keys ready · E2EE active' : 'Private key missing'}
        </div>
      </div>

      {/* Search panel */}
      {showSearch && (
        <div className={`p-3 border-b animate-slide-up ${divider}`}>
          <div className="relative">
            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${textGhost}`} />
            <input type="text" value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find a user…"
              className={`w-full pl-9 pr-8 py-2 text-sm rounded-xl border transition-all focus:outline-none focus:ring-1 ${inputCls}`}
              autoFocus
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className={`absolute right-3 top-1/2 -translate-y-1/2 ${textGhost}`}>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {searching && (
            <div className="mt-2 text-center py-3">
              <div className={`w-4 h-4 rounded-full border-2 border-t-transparent animate-spin mx-auto ${isDark ? 'border-accent/30 border-t-accent' : 'border-indigo-200 border-t-indigo-500'}`} />
            </div>
          )}
          {searchResults.map((u) => (
            <button key={u.id} onClick={() => handleSelectUser(u)}
              className={`w-full flex items-center gap-3 p-2.5 rounded-xl transition-all mt-1 text-left ${itemHover}`}>
              <Avatar name={u.username} size="sm" isDark={isDark} />
              <div>
                <p className={`text-sm font-medium ${textMain}`}>{u.username}</p>
                <p className={`text-xs flex items-center gap-1 ${textGhost}`}>
                  <Shield className="w-2.5 h-2.5 text-jade" /> E2EE
                </p>
              </div>
            </button>
          ))}
          {searchQuery && !searching && searchResults.length === 0 && (
            <p className={`text-center text-xs py-3 ${textGhost}`}>No users found</p>
          )}
        </div>
      )}

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full shimmer-bg shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 rounded shimmer-bg w-2/3" />
                  <div className="h-2.5 rounded shimmer-bg w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-6 text-center">
            <MessageSquare className={`w-8 h-8 mb-3 ${textGhost}`} />
            <p className={`text-sm font-medium ${textSub}`}>No conversations yet</p>
            <p className={`text-xs mt-1 ${textGhost}`}>Use + to start a new chat</p>
          </div>
        ) : (
          <div className="p-2 space-y-0.5">
            {conversations.map((conv) => (
              <ConversationItem
                key={conv.user.id}
                conversation={conv}
                isSelected={selectedUserId === conv.user.id}
                onClick={() => onSelectUser(conv.user)}
                isDark={isDark}
              />
            ))}
          </div>
        )}
      </div>

      {/* Current user footer */}
      <div className={`p-3 border-t ${divider}`}>
        <div className="flex items-center gap-3 p-2 rounded-xl">
          <Avatar name={user.username} size="sm" online isDark={isDark} />
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium truncate ${textMain}`}>{user.username}</p>
            <p className={`text-xs ${textGhost}`}>You</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function ConversationItem({ conversation, isSelected, onClick, isDark }) {
  const { user: convUser, last_message } = conversation
  return (
    <button onClick={onClick}
      className={`w-full flex items-center gap-3 p-2.5 rounded-xl transition-all text-left border
        ${isSelected
          ? isDark ? 'bg-accent/15 border-accent/20' : 'bg-indigo-50 border-indigo-200'
          : isDark ? 'hover:bg-panel border-transparent' : 'hover:bg-slate-50 border-transparent'
        }`}>
      <Avatar name={convUser.username} size="md" isDark={isDark} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <p className={`text-sm font-medium truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{convUser.username}</p>
          {last_message?.created_at && (
            <p className={`text-xs shrink-0 ml-2 ${isDark ? 'text-ghost' : 'text-slate-400'}`}>
              {formatDistanceToNow(new Date(last_message.created_at), { addSuffix: false })}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 mt-0.5">
          <Lock className="w-2.5 h-2.5 text-jade shrink-0" />
          <p className={`text-xs truncate ${isDark ? 'text-ghost' : 'text-slate-400'}`}>
            {last_message ? 'Encrypted message' : 'No messages yet'}
          </p>
        </div>
      </div>
    </button>
  )
}

export function Avatar({ name, size = 'md', online = false, isDark = true }) {
  const colors = [
    'from-violet-500 to-indigo-600',
    'from-emerald-400 to-teal-600',
    'from-pink-500 to-rose-600',
    'from-amber-400 to-orange-500',
    'from-sky-400 to-blue-600',
    'from-fuchsia-500 to-purple-600',
  ]
  const colorIdx = name ? name.charCodeAt(0) % colors.length : 0
  const sizeClasses = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm'
  const initial = name ? name[0].toUpperCase() : '?'

  return (
    <div className={`relative shrink-0 ${sizeClasses} rounded-full bg-gradient-to-br ${colors[colorIdx]} flex items-center justify-center font-display font-bold text-white`}>
      {initial}
      {online && (
        <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-jade border-2 ${isDark ? 'border-surface' : 'border-white'}`} />
      )}
    </div>
  )
}
