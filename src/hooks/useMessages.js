/**
 * hooks/useMessages.js
 * Manages fetching, sending, and decrypting messages for a conversation.
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { messagesAPI, usersAPI } from '../api/client.js'
import { encryptMessage } from '../crypto/encrypt.js'
import { safeDecryptMessage } from '../crypto/decrypt.js'
import { useAuth } from '../store/authStore.jsx'

export function useMessages(recipientId) {
  const { user } = useAuth()
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const pollRef = useRef(null)

  const decryptAll = useCallback(async (rawMessages) => {
    const decrypted = await Promise.all(
      rawMessages.map(async (msg) => {
        const { text, error: decryptError } = await safeDecryptMessage(
          {
            encryptedKey: msg.encrypted_key,
            iv: msg.iv,
            ciphertext: msg.ciphertext,
          },
          user.id
        )
        return {
          ...msg,
          plaintext: text,
          decryptError,
          isMine: msg.sender_id === user.id,
        }
      })
    )
    return decrypted
  }, [user.id])

  const fetchMessages = useCallback(async () => {
    if (!recipientId) return
    try {
      const res = await messagesAPI.getConversation(recipientId)
      const decrypted = await decryptAll(res.data || [])
      setMessages(decrypted)
      setError(null)
    } catch (err) {
      if (err.response?.status !== 404) {
        setError('Failed to load messages')
      }
    } finally {
      setLoading(false)
    }
  }, [recipientId, decryptAll])

  // Initial fetch + polling every 3s
  useEffect(() => {
    setLoading(true)
    setMessages([])
    fetchMessages()

    pollRef.current = setInterval(fetchMessages, 3000)
    return () => clearInterval(pollRef.current)
  }, [fetchMessages])

  const sendMessage = useCallback(async (plaintext) => {
    if (!plaintext.trim() || !recipientId) return

    setSending(true)
    try {
      // Get recipient's public key from server
      const keyRes = await usersAPI.getPublicKey(recipientId)
      const recipientPublicKey = keyRes.data.public_key

      // Encrypt on client before sending
      const encrypted = await encryptMessage(plaintext, recipientPublicKey)

      // Send ciphertext to server
      await messagesAPI.send(recipientId, encrypted)

      // Optimistically add to local state
      const optimistic = {
        id: `temp_${Date.now()}`,
        sender_id: user.id,
        recipient_id: recipientId,
        plaintext,
        isMine: true,
        decryptError: null,
        created_at: new Date().toISOString(),
        // Store encrypted payload for display purposes
        encrypted_key: encrypted.encryptedKey,
        iv: encrypted.iv,
        ciphertext: encrypted.ciphertext,
      }
      setMessages((prev) => [...prev, optimistic])

      // Refresh to sync with server
      setTimeout(fetchMessages, 500)
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }, [recipientId, user.id, fetchMessages])

  return { messages, loading, sending, error, sendMessage, refresh: fetchMessages }
}

export function useConversations() {
  const [conversations, setConversations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await messagesAPI.getConversations()
        setConversations(res.data || [])
      } catch {
        setConversations([])
      } finally {
        setLoading(false)
      }
    }
    fetch()
    const interval = setInterval(fetch, 5000)
    return () => clearInterval(interval)
  }, [])

  return { conversations, loading }
}
