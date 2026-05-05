/**
 * keyManager.js
 *
 * Full key lifecycle per the WhisperBox API spec.
 *
 * REGISTRATION:
 *   1. Generate RSA-OAEP-2048 key pair
 *   2. Generate random 128-bit PBKDF2 salt
 *   3. Derive AES-256-GCM key from password + salt via PBKDF2 (100k iterations)
 *   4. Export RSA private key to PKCS8 bytes, encrypt with AES-GCM → wrapped_private_key (Base64)
 *      NOTE: We use AES-GCM (not AES-KW) because AES-KW requires plaintext to be a
 *      multiple of 8 bytes, which PKCS8 RSA keys are NOT guaranteed to be.
 *   5. Export RSA public key as SPKI Base64 → public_key
 *   6. Encode salt as Base64 → pbkdf2_salt
 *   7. Send all 6 fields to /auth/register
 *   8. Store raw CryptoKey private key in IndexedDB for this session
 *
 * LOGIN:
 *   - Server returns wrapped_private_key + pbkdf2_salt in user profile
 *   - Re-derive AES-GCM key from password + salt
 *   - Decrypt PKCS8 bytes, import as CryptoKey → store in IndexedDB
 */

import { openDB } from 'idb'

const DB_NAME = 'whisperbox-keystore'
const DB_VERSION = 1
const STORE_NAME = 'keys'

async function getDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    },
  })
}

// ─── Key Generation ──────────────────────────────────────────────────────────

export async function generateKeyPair() {
  return crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['encrypt', 'decrypt']
  )
}

export function generateSalt() {
  return crypto.getRandomValues(new Uint8Array(16))
}

// ─── Key Wrapping (AES-GCM via PBKDF2) ──────────────────────────────────────

/**
 * Derive AES-256-GCM key from password + salt via PBKDF2.
 * Using AES-GCM (not AES-KW) because:
 *   - AES-KW requires plaintext length to be a multiple of 8 bytes
 *   - PKCS8-encoded RSA-2048 keys are typically 1218 bytes — NOT a multiple of 8
 *   - AES-GCM handles arbitrary lengths and provides authenticated encryption
 */
async function deriveWrappingKey(password, saltBytes) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

/**
 * Wrap RSA private key → Base64 blob.
 * Format: [ 12-byte IV | AES-GCM ciphertext of PKCS8 bytes ]
 */
export async function wrapPrivateKey(privateKey, password, saltBytes) {
  const wrappingKey = await deriveWrappingKey(password, saltBytes)
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', privateKey)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, wrappingKey, pkcs8)

  // Combine IV + ciphertext into one blob
  const out = new Uint8Array(12 + ciphertext.byteLength)
  out.set(iv, 0)
  out.set(new Uint8Array(ciphertext), 12)
  return arrayBufferToBase64(out.buffer)
}

/**
 * Unwrap RSA private key from Base64 blob using password.
 * Splits IV (first 12 bytes) from ciphertext, decrypts, imports as CryptoKey.
 */
export async function unwrapPrivateKey(wrappedB64, password, saltB64) {
  const saltBytes = new Uint8Array(base64ToArrayBuffer(saltB64))
  const wrappingKey = await deriveWrappingKey(password, saltBytes)

  const combined = new Uint8Array(base64ToArrayBuffer(wrappedB64))
  const iv = combined.slice(0, 12)
  const ciphertext = combined.slice(12)

  const pkcs8 = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, wrappingKey, ciphertext)

  return crypto.subtle.importKey(
    'pkcs8',
    pkcs8,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    true,
    ['decrypt']
  )
}

// ─── Public Key ──────────────────────────────────────────────────────────────

export async function exportPublicKey(publicKey) {
  const raw = await crypto.subtle.exportKey('spki', publicKey)
  return arrayBufferToBase64(raw)
}

export async function importPublicKey(b64PublicKey) {
  const raw = base64ToArrayBuffer(b64PublicKey)
  return crypto.subtle.importKey(
    'spki',
    raw,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt']
  )
}

// ─── IndexedDB Storage ───────────────────────────────────────────────────────

export async function storePrivateKey(userId, privateKey) {
  const db = await getDB()
  await db.put(STORE_NAME, privateKey, `private_${userId}`)
}

export async function getPrivateKey(userId) {
  const db = await getDB()
  return db.get(STORE_NAME, `private_${userId}`)
}

export async function hasPrivateKey(userId) {
  const key = await getPrivateKey(userId)
  return !!key
}

export async function deletePrivateKey(userId) {
  const db = await getDB()
  await db.delete(STORE_NAME, `private_${userId}`)
}

// ─── Utilities ───────────────────────────────────────────────────────────────

export function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary)
}

export function base64ToArrayBuffer(b64) {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}
