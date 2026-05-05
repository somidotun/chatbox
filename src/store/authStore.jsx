import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authAPI } from '../api/client.js'
import {
  generateKeyPair, generateSalt, wrapPrivateKey, unwrapPrivateKey,
  exportPublicKey, storePrivateKey, hasPrivateKey, deletePrivateKey,
  arrayBufferToBase64,
} from '../crypto/keyManager.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [keyReady, setKeyReady] = useState(false)

  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem('wb_token')
      const savedUser = localStorage.getItem('wb_user')
      if (token && savedUser) {
        try {
          const parsed = JSON.parse(savedUser)
          setUser(parsed)
          setKeyReady(await hasPrivateKey(parsed.id))
        } catch { logout() }
      }
      setLoading(false)
    }
    init()
  }, [])

  // register(username, displayName, password, onStep?)
  const register = useCallback(async (username, displayName, password, onStep) => {
    onStep?.('Generating RSA-2048 key pair...')
    const keyPair = await generateKeyPair()
    const publicKeyB64 = await exportPublicKey(keyPair.publicKey)

    onStep?.('Deriving wrapping key from password...')
    const saltBytes = generateSalt()
    const saltB64 = arrayBufferToBase64(saltBytes)

    onStep?.('Encrypting private key vault...')
    const wrappedB64 = await wrapPrivateKey(keyPair.privateKey, password, saltBytes)

    onStep?.('Registering account...')
    const res = await authAPI.register(
      username, displayName || username, password, publicKeyB64, wrappedB64, saltB64
    )

    const { access_token, refresh_token, user: userData } = res.data
    localStorage.setItem('wb_token', access_token)
    if (refresh_token) localStorage.setItem('wb_refresh_token', refresh_token)
    localStorage.setItem('wb_user', JSON.stringify(userData))

    onStep?.('Storing private key locally...')
    await storePrivateKey(userData.id, keyPair.privateKey)
    setUser(userData)
    setKeyReady(true)
    return userData
  }, [])

  // login(username, password, onStep?)
  const login = useCallback(async (username, password, onStep) => {
    onStep?.('Authenticating...')
    const res = await authAPI.login(username, password)
    const { access_token, refresh_token, user: userData } = res.data
    localStorage.setItem('wb_token', access_token)
    if (refresh_token) localStorage.setItem('wb_refresh_token', refresh_token)
    localStorage.setItem('wb_user', JSON.stringify(userData))
    setUser(userData)

    const alreadyHasKey = await hasPrivateKey(userData.id)
    if (alreadyHasKey) {
      setKeyReady(true)
    } else if (userData.wrapped_private_key && userData.pbkdf2_salt) {
      try {
        onStep?.('Decrypting private key from vault...')
        const privateKey = await unwrapPrivateKey(userData.wrapped_private_key, password, userData.pbkdf2_salt)
        await storePrivateKey(userData.id, privateKey)
        setKeyReady(true)
      } catch (err) {
        console.warn('Could not unwrap private key:', err)
        setKeyReady(false)
      }
    } else {
      setKeyReady(false)
    }
    return userData
  }, [])

  const logout = useCallback(async () => {
    const savedUser = localStorage.getItem('wb_user')
    if (savedUser) { try { await deletePrivateKey(JSON.parse(savedUser).id) } catch {} }
    localStorage.removeItem('wb_token')
    localStorage.removeItem('wb_refresh_token')
    localStorage.removeItem('wb_user')
    setUser(null)
    setKeyReady(false)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, keyReady, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
