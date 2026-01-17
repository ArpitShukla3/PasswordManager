import { CONFIG } from '../config.js';
import { appendSafe, readJson } from '../utils/fs.js';
import fs from 'fs/promises';

/**
 * Appends an encrypted record to the vault.
 * @param {object} record Encypted record object
 */
export async function appendRecord(record) {
    const line = JSON.stringify(record) + '\n';
    await appendSafe(CONFIG.PATHS.VAULT, line);
}

/**
 * Loads all records from the vault (raw encrypted).
 * Potentially expensive for large vaults, but MVP scope.
 * Needed for finding specific records by UUID if not efficient seeking.
 * For MVP, we scan.
 * @returns {Promise<Array<object>>}
 */
export async function loadRecords() {
    try {
        const content = await fs.readFile(CONFIG.PATHS.VAULT, 'utf8');
        return content.trim().split('\n').map(line => {
            try {
                return JSON.parse(line);
            } catch {
                return null;
            }
        }).filter(Boolean);
    } catch {
        return [];
    }
}

/**
 * Gets a specific record by UUID.
 * Scans vault (MVP).
 * @param {string} uuid
 */
export async function getRecord(uuid) {
    // In a real app, we might use the index to find offset, or just scan since it's append-only
    // If we update, we might have multiple records for same UUID?
    // Spec says: "Old record marked inactive... New encrypted record appended".
    // So we want the LATEST record for a UUID, or the one with specific ID if we tracked record ID vs Entity ID.
    // The spec says:
    // Encrypted Record: { "id": "uuid-v4", ..., "created_at": ... }
    // Index: { "uuid": { ... } }
    // So "id" in vault seems to be the record ID, or the entity ID?
    // "pass update... Old record marked inactive... New encrypted record appended"
    // This implies the Vault ID might be different or we track "active" flag.
    // Actually, usually UUID is stable for the entry.
    // The vault record has "active": true.
    // When we update, we append a NEW record for the SAME entity (username)?
    // Or does the user manage "username" as the key?
    // The index maps UUID -> Metadata.
    // If we update, we append a new record. Does it have the same UUID?
    // "Update uuid timestamp" in journal.
    // So UUID is constant for the credential.

    // Implementation detail:
    // When updating, we should probably append a new record with the same UUID but newer timestamp?
    // Or is "id" in vault the primary key of the RECORD?
    // Spec: "id": "uuid-v4".
    // Index: "uuid": { ... }
    // If "id" in vault matches Index UUID, then we have multiple records with same ID?
    // That's fine for append-only history. We just need the latest one.
    // Or we find the one that corresponds to the current index state?
    // The index has "updated_at".
    // Let's assume we scan and find the record with matching UUID and "active": true (and maybe checks timestamp).
    // Actually, for MVP, `find` uses index to get UUID.
    // Then we need to fetch the encrypted blob for that UUID.
    // We can scan the vault and find the LAST entry with that UUID.

    const records = await loadRecords();
    return records.reverse().find(r => r.id === uuid && r.active !== false);
}
