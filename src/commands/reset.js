import { requireUnlock } from './unlock.js';
import { findRecords, updateIndex } from '../storage/index.js';
import { appendRecord, getRecord } from '../storage/vault.js';
import { appendEntry } from '../storage/journal.js';
import { encryptRecord } from '../crypto/encrypt.js';
import { generatePassword } from '../utils/password.js';

export async function reset(username, options) {
    const key = await requireUnlock();

    // Find via index to get UUID
    const matches = await findRecords(username);
    const match = matches.find(m => m.username === username);

    if (!match) {
        console.error(`User '${username}' not found.`);
        return;
    }

    // Create new password
    const len = options.len ? parseInt(options.len) : 64;
    const newPassword = generatePassword(len);
    const timestamp = Date.now();

    const payload = {
        username: match.username, // keep original casing
        password: newPassword,
        tags: match.tags // keep tags
    };

    const { ciphertext, nonce } = encryptRecord(payload, key);

    // Append new record
    const record = {
        id: match.uuid,
        ciphertext,
        nonce,
        created_at: timestamp,
        active: true
    };

    // We do NOT modify the old record in place. 
    // 'getRecord' returns the last active one. 
    // By appending a new one, the old one becomes "historical". 
    // 'getRecord' implementation takes the LAST active one.
    // 'findRecords' gets latest from Index.

    await appendRecord(record);
    await updateIndex(match.uuid, { username: match.username, tags: match.tags, updated_at: timestamp });
    await appendEntry('RESET', match.uuid);

    console.log('Password reset for user: ' + username);
    console.log('New Password: ' + newPassword);
}
