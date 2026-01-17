import crypto from 'crypto';

const CHARSET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+~`|}{[]:;?><,./-=';

/**
 * Generates a secure random password.
 * @param {number} length Length of the password (default 64)
 * @returns {string} Generated password
 */
export function generatePassword(length = 32) {
    if (length <= 0) throw new Error('Password length must be positive');

    const buffer = crypto.randomBytes(length);
    const chars = [];

    for (let i = 0; i < length; i++) {
        const randomValue = buffer[i];
        chars.push(CHARSET[randomValue % CHARSET.length]);
    }

    return chars.join('');
}
