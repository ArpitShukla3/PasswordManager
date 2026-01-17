import { requireUnlock } from './unlock.js';
import { findRecords, updateIndex } from '../storage/index.js';
import { appendRecord, getRecord } from '../storage/vault.js';
import { appendEntry } from '../storage/journal.js';
import { encryptRecord, decryptRecord } from '../crypto/encrypt.js';

export async function update(username, options) {
    const key = await requireUnlock();

    const matches = await findRecords(username);
    const match = matches.find(m => m.username === username);

    if (!match) {
        console.error(`User '${username}' not found.`);
        return;
    }

    if (!options.tags || options.tags.length === 0) {
        console.log('No tags provided. Nothing to update.');
        return;
    }

    // We need to fetch the current password to re-encrypt it
    const oldRecord = await getRecord(match.uuid);
    if (!oldRecord) {
        console.error('Record not found in vault.');
        return;
    }

    const oldPayload = decryptRecord(oldRecord.ciphertext, oldRecord.nonce, key);

    const timestamp = Date.now();
    const newTags = options.tags; // commander parses args

    const payload = {
        username: match.username,
        password: oldPayload.password, // KEEP existing password
        tags: newTags
    };

    const { ciphertext, nonce } = encryptRecord(payload, key);

    const record = {
        id: match.uuid,
        ciphertext,
        nonce,
        created_at: timestamp,
        active: true
    };

    await appendRecord(record);
    await updateIndex(match.uuid, { username: match.username, tags: newTags, updated_at: timestamp });
    await appendEntry('UPDATE', match.uuid);

    console.log('Tags updated for user: ' + username);
}
