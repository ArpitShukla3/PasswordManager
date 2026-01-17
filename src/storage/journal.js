import { CONFIG } from '../config.js';
import { appendSafe } from '../utils/fs.js';

/**
 * Appends an entry to the journal.
 * Format: OPERATION uuid timestamp
 * @param {string} op Operation (ADD, UPDATE, RESET)
 * @param {string} uuid Record UUID
 */
export async function appendEntry(op, uuid) {
    const timestamp = Date.now();
    const line = `${op} ${uuid} ${timestamp}\n`;
    await appendSafe(CONFIG.PATHS.JOURNAL, line);
}
