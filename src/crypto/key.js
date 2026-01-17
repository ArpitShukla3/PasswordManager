import argon2 from 'argon2';
import crypto from 'crypto';
import { CONFIG } from '../config.js';

let sessionKey = null;
let sessionExpiry = null;

/**
 * Generates a random salt.
 * @returns {string} Hex encoded salt
 */
export function generateSalt() {
    return crypto.randomBytes(CONFIG.CRYPTO.SALT_LENGTH).toString('hex');
}

/**
 * Derives a key from the password and salt using Argon2id.
 * @param {string} password 
 * @param {string} salt (hex)
 * @returns {Promise<Buffer>} Derived key
 */
export async function deriveKey(password, salt) {
    // argon2 returns a buffer if raw: true
    const key = await argon2.hash(password, {
        raw: true,
        salt: Buffer.from(salt, 'hex'),
        type: argon2.argon2id,
        memoryCost: CONFIG.CRYPTO.KDF_PARAMS.memoryCost, // argon2 expects KB
        timeCost: CONFIG.CRYPTO.KDF_PARAMS.timeCost,
        parallelism: CONFIG.CRYPTO.KDF_PARAMS.parallelism,
        hashLength: CONFIG.CRYPTO.KEY_LENGTH,
    });
    return key;
}

/**
 * Sets the session key associated with a master password.
 * Resets the 10-minute timer.
 * @param {Buffer} key 
 */
export function setSessionKey(key) {
    sessionKey = key;
    sessionExpiry = Date.now() + CONFIG.SESSION.TIMEOUT_MS;
}

/**
 * Gets the valid session key.
 * Throws if session expired or not set.
 * @returns {Buffer}
 */
export function getSessionKey() {
    if (!sessionKey || !sessionExpiry) {
        throw new Error('Session not active. Please unlock.');
    }

    if (Date.now() > sessionExpiry) {
        clearSession();
        throw new Error('Session expired. Please unlock again.');
    }

    // Extend session on activity? User requirement says "session valid for next 10 minutes, that is the time logs into the session".
    // Often implies absolute or sliding. "time logs into the session he need not to reenter password for next 10 minutes".
    // This usually implies a fixed window from login, or sliding. I'll make it sliding since that's friendlier, 
    // but if the user meant absolute, I'll stick to simple check first.
    // Requirement: "first make sure used has unlocked... session is valid for next 10 minutes".
    // I will implementing sliding expiry so active use extends it.
    sessionExpiry = Date.now() + CONFIG.SESSION.TIMEOUT_MS;

    return sessionKey;
}

/**
 * Clears the current session.
 */
export function clearSession() {
    if (sessionKey) {
        sessionKey.fill(0); // Best effort clear memory
    }
    sessionKey = null;
    sessionExpiry = null;
}
