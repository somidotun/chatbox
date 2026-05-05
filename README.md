# 🔒 WhisperBox — End-to-End Encrypted Messaging

A secure messaging application where **the server never sees plaintext**. All encryption and decryption happens exclusively on the client using the **Web Crypto API**.

---

## 🚀 Getting Started

```bash
git clone <your-repo-url>
cd whisperbox
cp .env.example .env
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🏗️ Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                             │
│                                                                     │
│  ┌─────────────────┐    ┌─────────────────┐    ┌───────────────┐   │
│  │   Key Manager   │    │    Encrypt.js   │    │  Decrypt.js   │   │
│  │  (IndexedDB)    │    │                 │    │               │   │
│  │                 │    │ 1. Gen AES key  │    │ 1. Get priv   │   │
│  │ - Private Key   │◄───│ 2. Encrypt msg  │    │    key from   │   │
│  │   (never sent)  │    │ 3. Wrap AES key │    │    IndexedDB  │   │
│  │ - Stored as     │    │    with RSA pub │    │ 2. Unwrap AES │   │
│  │   CryptoKey obj │    │    key          │    │    key w/ RSA │   │
│  └─────────────────┘    └────────┬────────┘    │ 3. Decrypt    │   │
│           ▲                      │             │    ciphertext │   │
│           │                      │             └───────────────┘   │
│     On Register:                 │ Ciphertext only                 │
│     Private key                  ▼                                 │
│     stays here          ┌─────────────────┐                        │
│                         │   React UI      │                        │
└─────────────────────────│   (Chat UI)     │────────────────────────┘
                          └────────┬────────┘
                                   │ HTTPS only
                                   │ { encrypted_key, iv, ciphertext }
                                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    BACKEND (whisperbox.koyeb.app)                   │
│                                                                     │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────────┐  │
│  │    Auth      │    │   Messages   │    │     Public Keys      │  │
│  │              │    │              │    │                      │  │
│  │ - Register   │    │ - Store blob │    │ - Serves public key  │  │
│  │ - Login/JWT  │    │ - Never sees │    │   to senders         │  │
│  │              │    │   plaintext  │    │ - SPKI Base64 format │  │
│  └──────────────┘    └──────────────┘    └──────────────────────┘  │
│                                                                     │
│  ⚠️  Server stores ONLY: encrypted_key, iv, ciphertext, metadata   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 🔐 Encryption Flow

### Registration
```
1. Browser generates RSA-2048-OAEP key pair (Web Crypto API)
2. Public key  → exported as SPKI Base64 → sent to server
3. Private key → stored as CryptoKey in IndexedDB (never exported)
```

### Sending a Message
```
Plaintext: "Hello Alice!"

Step 1: Generate ephemeral AES-256-GCM key (per-message)
Step 2: Generate random 96-bit IV
Step 3: Encrypt plaintext → ciphertext (AES-GCM)
Step 4: Export raw AES key bytes
Step 5: Encrypt AES key bytes with Alice's RSA public key → encryptedKey
Step 6: Send { encryptedKey, iv, ciphertext } to server

Server stores: { encryptedKey: "abc…", iv: "xyz…", ciphertext: "def…" }
                ↑ Server cannot decrypt any of this ↑
```

### Receiving a Message
```
Step 1: Fetch { encryptedKey, iv, ciphertext } from server
Step 2: Load own RSA private key from IndexedDB
Step 3: Decrypt encryptedKey → raw AES key bytes
Step 4: Import AES key
Step 5: Decrypt ciphertext using AES-GCM + IV → plaintext
Step 6: Render in UI
```

---

## 🗝️ Key Management

| Key | Type | Storage | Transmitted? |
|-----|------|---------|--------------|
| Private Key | RSA-OAEP 2048-bit | IndexedDB (CryptoKey object) | **Never** |
| Public Key | RSA-OAEP 2048-bit | Server (SPKI Base64) | Yes, on register |
| Message Key | AES-256-GCM (ephemeral) | Memory only (per-message) | No (only wrapped form) |

**Why IndexedDB?**
- Browsers can store `CryptoKey` objects directly (structured clone algorithm)
- Keys can be non-extractable after storage if desired
- Not accessible via JavaScript from other origins
- Persists across sessions on the same device

---

## 🛡️ Security Trade-offs

### ✅ What we get
- Server learns nothing about message content
- Compromise of server = zero message content leaked
- AES-GCM provides authenticated encryption (tampering detected)
- Each message uses a fresh ephemeral AES key

### ⚠️ Known Limitations

1. **Device-bound keys** — Private keys live in one browser's IndexedDB. If you clear browser data or switch devices, you lose the ability to decrypt old messages. There is no key recovery by design (this is a feature, not a bug).

2. **No forward secrecy** — We use long-lived RSA keys rather than ephemeral ECDH (as in Signal's Double Ratchet). If the private key is ever compromised, past messages encrypted to that key could theoretically be decrypted.

3. **No group messaging** — Current implementation is 1:1 only. Group E2EE requires more complex key distribution.

4. **Polling-based** — Messages refresh via polling (every 3s). WebSockets would provide real-time delivery.

5. **No message deletion** — Encrypted blobs remain on server indefinitely.

6. **Trust on first use (TOFU)** — We trust the server to return the correct public key for a recipient. A malicious server could return a different key (MITM). Production apps solve this with key fingerprints displayed out-of-band.

---

## 🔬 Technologies

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + Vite |
| Styling | Tailwind CSS |
| Encryption | Web Crypto API (native browser) |
| Key Storage | IndexedDB via `idb` library |
| HTTP Client | Axios with JWT interceptor |
| Routing | React Router v6 |
| Date handling | date-fns |

---

## 📁 Project Structure

```
src/
├── crypto/
│   ├── keyManager.js    # Key generation, IndexedDB storage, export/import
│   ├── encrypt.js       # Hybrid RSA+AES encryption
│   └── decrypt.js       # Decryption + safe error handling
├── api/
│   └── client.js        # Axios instance + API methods (auth, users, messages)
├── store/
│   └── authStore.jsx    # React context: session, register, login, logout
├── hooks/
│   └── useMessages.js   # Fetch + decrypt messages, send encrypted messages
├── components/
│   ├── Chat/
│   │   ├── ConversationSidebar.jsx  # User search + conversation list
│   │   ├── ChatWindow.jsx           # Message thread + send input
│   │   └── EmptyState.jsx           # Landing screen
│   └── ProtectedRoute.jsx
├── pages/
│   ├── AuthPage.jsx     # Login + Register
│   └── ChatPage.jsx     # Main chat layout
└── App.jsx              # Router + AuthProvider
```

---

## 🧪 Security Verification

To verify the server cannot read messages:
1. Open browser DevTools → Network tab
2. Send a message and inspect the POST `/messages` request body
3. You'll see `encryptedKey`, `iv`, `ciphertext` — no plaintext anywhere
4. The "Eye" icon on any message shows the raw ciphertext the server stores

---

## 📄 License

MIT
