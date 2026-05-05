/**
 * encrypt.js
 * Hybrid encryption: AES-GCM (message) + RSA-OAEP (wraps the AES key).
 *
 * Flow:
 *   1. Generate ephemeral AES-256-GCM key
 *   2. Encrypt the plaintext message with AES key
 *   3. Encrypt the AES key with recipient's RSA public key
 *   4. Bundle { encryptedKey, iv, ciphertext } → send to server
 *
 * Server NEVER sees the AES key or the plaintext.
 */

import { importPublicKey, arrayBufferToBase64 } from './keyManager.js'

/**
 * Encrypt a plaintext message for a recipient.
 * @param {string} plaintext
 * @param {string} recipientPublicKeyB64 — SPKI Base64 public key from server
 * @returns {{ encryptedKey: string, iv: string, ciphertext: string }}
 */
export async function encryptMessage(plaintext, recipientPublicKeyB64) {
  // 1. Import recipient's RSA public key
  const recipientPubKey = await importPublicKey(recipientPublicKeyB64)

  // 2. Generate an ephemeral AES-256-GCM key for this message only
  const aesKey = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true, // must be extractable so we can wrap it
    ['encrypt', 'decrypt']
  )

  // 3. Generate random IV (96 bits — recommended for AES-GCM)
  const iv = crypto.getRandomValues(new Uint8Array(12))

  // 4. Encrypt the message
  const encoded = new TextEncoder().encode(plaintext)
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    encoded
  )

  // 5. Export raw AES key bytes, then encrypt with recipient's RSA public key
  const rawAesKey = await crypto.subtle.exportKey('raw', aesKey)
  const encryptedAesKey = await crypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    recipientPubKey,
    rawAesKey
  )

  return {
    encryptedKey: arrayBufferToBase64(encryptedAesKey),
    iv: arrayBufferToBase64(iv),
    ciphertext: arrayBufferToBase64(ciphertext),
  }
}
