/**
 * decrypt.js
 * Decrypts messages encrypted with the hybrid RSA-OAEP + AES-GCM scheme.
 *
 * Flow:
 *   1. Retrieve own private key from IndexedDB
 *   2. Decrypt the wrapped AES key using RSA private key
 *   3. Import the AES key
 *   4. Decrypt the ciphertext using AES-GCM
 *   5. Return plaintext string
 */

import { getPrivateKey, base64ToArrayBuffer } from './keyManager.js'

/**
 * Decrypt a message payload using the current user's private key.
 * @param {{ encryptedKey: string, iv: string, ciphertext: string }} payload
 * @param {string} userId — used to look up the private key in IndexedDB
 * @returns {Promise<string>} decrypted plaintext
 */
export async function decryptMessage(payload, userId) {
  const privateKey = await getPrivateKey(userId)
  if (!privateKey) {
    throw new Error('Private key not found on this device. You may need to re-register.')
  }

  // 1. Decode base64 fields
  const encryptedKeyBytes = base64ToArrayBuffer(payload.encryptedKey)
  const ivBytes = base64ToArrayBuffer(payload.iv)
  const ciphertextBytes = base64ToArrayBuffer(payload.ciphertext)

  // 2. Decrypt the AES key using our RSA private key
  let rawAesKey
  try {
    rawAesKey = await crypto.subtle.decrypt(
      { name: 'RSA-OAEP' },
      privateKey,
      encryptedKeyBytes
    )
  } catch {
    throw new Error('Failed to decrypt message key. This message may not be intended for you.')
  }

  // 3. Import the AES key
  const aesKey = await crypto.subtle.importKey(
    'raw',
    rawAesKey,
    { name: 'AES-GCM' },
    false,
    ['decrypt']
  )

  // 4. Decrypt the ciphertext
  let plaintext
  try {
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: ivBytes },
      aesKey,
      ciphertextBytes
    )
    plaintext = new TextDecoder().decode(decrypted)
  } catch {
    throw new Error('Message authentication failed. The ciphertext may have been tampered with.')
  }

  return plaintext
}

/**
 * Attempt to decrypt, returning a fallback string on failure.
 * Useful for rendering messages in lists where one failure shouldn't break all.
 */
export async function safeDecryptMessage(payload, userId) {
  try {
    return { text: await decryptMessage(payload, userId), error: null }
  } catch (err) {
    return { text: null, error: err.message }
  }
}
