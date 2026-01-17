import { requireUnlock } from './unlock.js';
import { findRecords } from '../storage/index.js';
import { getRecord } from '../storage/vault.js';
import { decryptRecord } from '../crypto/encrypt.js';
import { printTable } from '../utils/table.js';

export async function find(query) {
    const key = await requireUnlock();

    const matches = await findRecords(query);
    if (matches.length === 0) {
        console.log('No matches found.');
        return;
    }

    const rows = [];

    for (const match of matches) {
        const record = await getRecord(match.uuid); // Fetches encrypted blob

        // In a real optimized system, we wouldn't fetch/decrypt active records that don't match criteria, 
        // but findRecords returns index matches.
        // If the record was marked inactive (deleted/updated), 'getRecord' handles it?
        // 'getRecord' returns the latest active record.

        if (!record) continue; // Should not happen if index is consistent

        try {
            const payload = decryptRecord(record.ciphertext, record.nonce, key);
            rows.push([payload.username, payload.tags.join(', '), payload.password]);
        } catch (e) {
            console.error(`Failed to decrypt record for ${match.username}: ${e.message}`);
        }
    }

    if (rows.length > 0) {
        printTable(['Username', 'Tags', 'Password'], rows);
    } else {
        console.log('No active records found.');
    }
}
