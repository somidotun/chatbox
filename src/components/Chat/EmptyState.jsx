import React from 'react'
import { useTheme } from '../../store/themeStore.jsx'
import { Lock, Shield, Key, Server, Cpu } from 'lucide-react'

export default function EmptyState() {
  const { isDark } = useTheme()
  return (
    <div className={`flex flex-col items-center justify-center h-full p-8 transition-colors duration-300 ${isDark ? 'bg-void' : 'bg-slate-50'}`}>
      <div className="relative text-center max-w-sm">
        <div className="relative w-20 h-20 mx-auto mb-8">
          <div className={`w-20 h-20 rounded-3xl flex items-center justify-center ${isDark ? 'bg-accent/10 border border-accent/20 shadow-accent-glow' : 'bg-indigo-50 border border-indigo-200 shadow-lg shadow-indigo-100'}`}>
            <Lock className={`w-8 h-8 ${isDark ? 'text-accent' : 'text-indigo-500'}`} />
          </div>
          <div className={`absolute -top-1 -right-1 w-7 h-7 rounded-xl flex items-center justify-center ${isDark ? 'bg-jade/10 border border-jade/30' : 'bg-emerald-50 border border-emerald-200'}`}>
            <Shield className="w-3.5 h-3.5 text-jade" />
          </div>
        </div>

        <h2 className={`font-display text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Select a conversation</h2>
        <p className={`text-sm leading-relaxed mb-8 ${isDark ? 'text-ghost' : 'text-slate-500'}`}>
          Choose from the sidebar or use + to search for a user and start a secure chat.
        </p>

        <div className="space-y-2">
          {[
            { icon: Key, label: 'RSA-2048 key exchange', color: isDark ? 'text-accent' : 'text-indigo-600', bg: isDark ? 'bg-accent/8 border-accent/15' : 'bg-indigo-50 border-indigo-200' },
            { icon: Cpu, label: 'AES-256-GCM encryption', color: 'text-jade', bg: isDark ? 'bg-jade/8 border-jade/15' : 'bg-emerald-50 border-emerald-200' },
            { icon: Server, label: 'Server never sees plaintext', color: isDark ? 'text-fog' : 'text-slate-600', bg: isDark ? 'bg-muted border-ghost/20' : 'bg-slate-100 border-slate-200' },
          ].map(({ icon: Icon, label, color, bg }) => (
            <div key={label} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border ${bg} text-left`}>
              <Icon className={`w-4 h-4 ${color} shrink-0`} />
              <p className={`text-xs font-medium ${color}`}>{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
