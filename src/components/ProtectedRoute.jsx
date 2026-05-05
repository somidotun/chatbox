import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../store/authStore.jsx'
import { useTheme } from '../store/themeStore.jsx'
import { Lock } from 'lucide-react'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const { isDark } = useTheme()

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-void' : 'bg-slate-100'}`}>
        <div className="text-center">
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-accent/10 border border-accent/20 shadow-accent-glow' : 'bg-indigo-50 border border-indigo-200'}`}>
            <Lock className={`w-5 h-5 ${isDark ? 'text-accent' : 'text-indigo-600'}`} />
          </div>
          <div className={`w-5 h-5 rounded-full border-2 border-t-transparent animate-spin mx-auto ${isDark ? 'border-accent/30 border-t-accent' : 'border-indigo-200 border-t-indigo-500'}`} />
        </div>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />
  return children
}
