import crypto from 'crypto';
import { CONFIG } from '../config.js';

/**
 * Encrypts a payload.
 * @param {object} payload JSON object to encrypt
 * @param {Buffer} key 
 * @returns {object} { ciphertext, nonce } (both base64)
 */
export function encryptRecord(payload, key) {
    const nonce = crypto.randomBytes(CONFIG.CRYPTO.IV_LENGTH);
    const json = JSON.stringify(payload);

    const cipher = crypto.createCipheriv(CONFIG.CRYPTO.ALGORITHM, key, nonce);

    const encrypted = Buffer.concat([
        cipher.update(json, 'utf8'),
        cipher.final()
    ]);

    const tag = cipher.getAuthTag();

    // We append the auth tag to the ciphertext for storage
    const finalCiphertext = Buffer.concat([encrypted, tag]);

    return {
        ciphertext: finalCiphertext.toString('base64'),
        nonce: nonce.toString('base64')
    };
}

/**
 * Decrypts a record.
 * @param {string} ciphertextBase64 
 * @param {string} nonceBase64 
 * @param {Buffer} key 
 * @returns {object} Decrypted payload
 */
export function decryptRecord(ciphertextBase64, nonceBase64, key) {
    const ciphertextWithTag = Buffer.from(ciphertextBase64, 'base64');
    const nonce = Buffer.from(nonceBase64, 'base64');

    // Extract tag (last 16 bytes for GCM)
    const tagLength = 16;
    const ciphertext = ciphertextWithTag.subarray(0, ciphertextWithTag.length - tagLength);
    const tag = ciphertextWithTag.subarray(ciphertextWithTag.length - tagLength);

    const decipher = crypto.createDecipheriv(CONFIG.CRYPTO.ALGORITHM, key, nonce);
    decipher.setAuthTag(tag);

    const decrypted = Buffer.concat([
        decipher.update(ciphertext),
        decipher.final()
    ]);

    return JSON.parse(decrypted.toString('utf8'));
}
