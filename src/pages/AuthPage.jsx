import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../store/authStore.jsx'
import { useTheme } from '../store/themeStore.jsx'
import { Lock, User, Eye, EyeOff, Shield, Zap, AlertCircle, Sun, Moon, UserCircle } from 'lucide-react'

export default function AuthPage() {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [step, setStep] = useState(null)
  const [usernameError, setUsernameError] = useState(null)

  const { login, register } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const validateUsername = (val) => {
    if (!val) return 'Username is required.'
    if (val.length < 3) return 'Username must be at least 3 characters.'
    if (val.length > 32) return 'Username must be 32 characters or less.'
    if (!/^[a-zA-Z0-9_-]+$/.test(val)) return 'Username may only contain letters, digits, _ and -'
    return null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setStep(null)

    // Validate username before any crypto work
    const uErr = validateUsername(username.trim())
    if (uErr) { setUsernameError(uErr); return }
    setUsernameError(null)
    setLoading(true)

    try {
      if (mode === 'register') {
        await register(username.trim(), displayName.trim() || username.trim(), password, setStep)
        navigate('/chat')
      } else {
        await login(username.trim(), password, setStep)
        navigate('/chat')
      }
    } catch (err) {
      const status = err.response?.status
      const detail = err.response?.data?.detail
      let msg = ''

      if (Array.isArray(detail)) {
        // FastAPI validation errors come as array
        msg = detail.map(d => `${d.loc?.slice(-1)[0] ?? ''}: ${d.msg}`).join(' · ')
      } else {
        msg = detail || err.response?.data?.message || err.message || 'Something went wrong'
      }

      if (status === 409) msg = 'Username already taken. Try a different one.'
      if (status === 401) msg = 'Invalid username or password.'

      setError(msg)
      setStep(null)
    } finally {
      setLoading(false)
    }
  }

  const bg = isDark ? 'bg-void' : 'bg-slate-100'
  const cardBg = isDark ? 'bg-surface border-border' : 'bg-white border-slate-200 shadow-xl shadow-slate-200/60'
  const labelCls = `text-xs font-semibold uppercase tracking-wider mb-1.5 block ${isDark ? 'text-fog' : 'text-slate-500'}`
  const inputCls = `w-full py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-1
    ${isDark
      ? 'bg-panel border-border text-white placeholder-ghost focus:border-accent focus:ring-accent/30'
      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-indigo-400 focus:ring-indigo-300/30 focus:bg-white'
    }`
  const accentColor = isDark ? 'text-accent' : 'text-indigo-600'
  const btnCls = `w-full mt-1 py-3 px-4 rounded-xl font-semibold text-sm flex items-center gap-2 justify-center
    transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-white
    ${isDark ? 'bg-accent hover:bg-accent-dim shadow-accent-glow' : 'bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-300/40'}`

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 transition-colors duration-300 ${bg}`}>
      {isDark && (
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-accent/5 blur-[100px]" />
          <div className="absolute bottom-1/4 left-1/4 w-[400px] h-[400px] rounded-full bg-jade/5 blur-[80px]" />
        </div>
      )}

      {/* Theme toggle */}
      <button onClick={toggleTheme}
        className={`fixed top-4 right-4 p-2.5 rounded-xl border transition-all z-50
          ${isDark ? 'bg-surface border-border text-fog hover:text-white hover:border-accent/40' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900 shadow-sm'}`}>
        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <div className="w-full max-w-sm relative">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl border mb-4
            ${isDark ? 'bg-accent/10 border-accent/20 shadow-accent-glow' : 'bg-indigo-50 border-indigo-200 shadow-lg shadow-indigo-100'}`}>
            <Lock className={`w-6 h-6 ${accentColor}`} />
          </div>
          <h1 className={`font-display text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            SMD ChatBox
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-fog' : 'text-slate-500'}`}>
            End-to-end encrypted messaging
          </p>
        </div>

        {/* Card */}
        <div className={`rounded-2xl p-6 border transition-colors duration-300 ${cardBg}`}>
          {/* Tabs */}
          <div className={`flex rounded-xl p-1 mb-5 ${isDark ? 'bg-panel' : 'bg-slate-100'}`}>
            {['login', 'register'].map((m) => (
              <button key={m} onClick={() => { setMode(m); setError(null); setStep(null) }}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all capitalize
                  ${mode === m
                    ? isDark ? 'bg-accent text-white' : 'bg-indigo-600 text-white shadow-sm'
                    : isDark ? 'text-fog hover:text-white' : 'text-slate-500 hover:text-slate-800'
                  }`}>
                {m}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Username */}
            <div>
              <label className={labelCls}>Username</label>
              <div className="relative">
                <User className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 ${isDark ? 'text-ghost' : 'text-slate-400'}`} />
                <input type="text" value={username}
                  onChange={e => { setUsername(e.target.value); setUsernameError(validateUsername(e.target.value.trim())) }}
                  className={`${inputCls} pl-10`} placeholder="your_username"
                  required autoComplete="username" disabled={loading} />
              {usernameError && username && (
                <p className="text-xs mt-1.5 text-red-400">{usernameError}</p>
              )}
              </div>
            </div>

            {/* Display name (register only) */}
            {mode === 'register' && (
              <div className="animate-fade-in">
                <label className={labelCls}>Display Name</label>
                <div className="relative">
                  <UserCircle className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 ${isDark ? 'text-ghost' : 'text-slate-400'}`} />
                  <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)}
                    className={`${inputCls} pl-10`} placeholder="Your Name (optional)"
                    autoComplete="name" disabled={loading} />
                </div>
              </div>
            )}

            {/* Password */}
            <div>
              <label className={labelCls}>Password</label>
              <div className="relative">
                <Lock className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 ${isDark ? 'text-ghost' : 'text-slate-400'}`} />
                <input type={showPassword ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)}
                  className={`${inputCls} pl-10 pr-10`} placeholder="••••••••"
                  required autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  disabled={loading} minLength={mode === 'register' ? 8 : undefined} />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className={`absolute right-3.5 top-1/2 -translate-y-1/2 transition-colors ${isDark ? 'text-ghost hover:text-fog' : 'text-slate-400 hover:text-slate-600'}`}>
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {mode === 'register' && (
                <p className={`text-xs mt-1 ml-1 ${isDark ? 'text-ghost' : 'text-slate-400'}`}>Min. 8 characters</p>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-400/25 animate-fade-in">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <p className="text-red-400 text-sm leading-snug">{error}</p>
              </div>
            )}

            {/* Step progress */}
            {step && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-jade/10 border border-jade/20 animate-fade-in">
                <div className="w-3 h-3 rounded-full border-2 border-jade border-t-transparent animate-spin shrink-0" />
                <p className="text-jade text-sm font-mono">{step}</p>
              </div>
            )}

            {/* Submit */}
            <button type="submit" disabled={loading || !username || !password} className={btnCls}>
              {loading
                ? <><div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    <span>{mode === 'register' ? 'Creating account…' : 'Signing in…'}</span></>
                : <>{mode === 'register' ? <Zap className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    <span>{mode === 'register' ? 'Create Account' : 'Sign In'}</span></>
              }
            </button>
          </form>
        </div>

        {/* Security note */}
        <div className="mt-4 flex items-start gap-2 px-2">
          <Shield className="w-3.5 h-3.5 text-jade shrink-0 mt-0.5" />
          <p className={`text-xs leading-relaxed ${isDark ? 'text-ghost' : 'text-slate-500'}`}>
            {mode === 'register'
              ? 'Your private key is wrapped with AES-KW (PBKDF2 from your password) before upload. We never see it in plaintext.'
              : 'Your private key is unwrapped locally using your password. Messages are decrypted only on your device.'}
          </p>
        </div>
      </div>
    </div>
  )
}
