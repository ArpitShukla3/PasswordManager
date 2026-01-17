# 🔐 Passman

> **A secure, local-first, append-only password manager for the command line.**

Passman is built for developers/power-users who want complete control over their secrets without relying on cloud services. It uses industry-standard cryptography, ensures data integrity via append-only storage, and manages sessions securely in memory.

---

## 🚀 Features

- **🛡️ Secure by Default**: AES-256-GCM encryption and Argon2id key derivation.
- **📂 Local-First**: All data lives in `~/.passman`. No cloud, no network calls.
- **📜 Append-Only Architecture**: Non-destructive updates. History is preserved in a crash-safe journal.
- **🧠 InMemory Sessions**: Master key is held in a background daemon (RAM only) for 10 minutes.
- **⚡ Fast Search**: Plaintext metadata index allows instantaneous lookup of usernames and tags.

---

## 🛠️ Installation

```bash
# Clone the repository
git clone https://github.com/ArpitShukla3/PasswordManager
cd PasswordManager

# Install dependencies
npm install

# Link binary for global usage
npm link
```

Now you can use the `pass` command from anywhere!

---

## 📖 Usage Guide

### 1. Initialize Vault
First, set up your secure vault. You will be prompted to create a **Master Password**.
```bash
pass init
```

### 2. Unlock Session
Unlock your vault to start a secure 10-minute session. The key is securely held in a background process.
```bash
pass unlock
```

### 3. Add Password
Generate and store a secure password.
```bash
pass add github_work --tags dev work --len 32
```
_Output:_
```
Password added for user: github_work
Password:  H[sumY3nzx2K3A6;)`p4O21aEfvk...
```

### 4. Find Password
Search by username or tags. This will decrypt and display the record.
```bash
pass find github
```

### 5. Update Tags
Update metadata without changing the password.
```bash
pass update github_work --tags new_tag
```

### 6. Reset Password
Rotate a password. This adds a new encrypted record to the vault (preserving history).
```bash
pass reset github_work
```

---

## 🔐 Security Architecture

Passman uses a defense-in-depth approach to manage your secrets.

### 🧱 Cryptography via `crypto` & `argon2`
*   **Encryption**: **AES-256-GCM** with a unique random 96-bit nonce for every record. GCM provides authenticated encryption, ensuring that any tampering with the ciphertext is detected immediately.
*   **Key Derivation**: **Argon2id** (memory-hard function) is used to derive the encryption key from your master password. This makes brute-force attacks computationally expensive.
    *   *Memory Cost*: 64 MB
    *   *Time Cost*: 3 iterations

### 🧠 Session Management (Daemonized)
To avoid typing your master password for every command, `pass unlock` spins up a lightweight background daemon.
*   The derived key is sent to this daemon via a local Unix socket.
*   The key resides **only in the daemon's RAM**. It is **never** written to disk.
*   The session automatically expires after **10 minutes** of inactivity, wiping the key from memory.

### 📼 Append-Only Storage
*   **Vault**: `~/.passman/vault.dat` is an append-only log of encrypted JSON records. We never overwrite data, preventing corruption during crashes.
*   **Journal**: Every operation is logged to `journal.log` for auditability and recovery.
*   **Atomic Writes**: Critical updates (like the index) use atomic write patterns (write-temp-and-rename) to ensure consistency.

---

## 📂 Data Layout (`~/.passman/`)

| File | Purpose | Encryption |
| :--- | :--- | :--- |
| `vault.dat` | Stores all encrypted password records | ✅ AES-256-GCM |
| `keyring.meta` | Stores salt and KDF parameters | ❌ Public |
| `index.json` | Searchable metadata (usernames, tags) | ❌ Public |
| `journal.log` | Audit log of operations | ❌ Public |

---

_Built with Node.js_
# PasswordManager
