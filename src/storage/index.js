import { CONFIG } from '../config.js';
import { readJson, writeAtomic } from '../utils/fs.js';

/**
 * Loads the index from disk.
 * @returns {Promise<object>} Map of uuid -> metadata
 */
export async function loadIndex() {
    const data = await readJson(CONFIG.PATHS.INDEX);
    return data || {};
}

/**
 * Updates the index with new metadata for a UUID.
 * @param {string} uuid 
 * @param {object} metadata { username, tags, updated_at }
 */
export async function updateIndex(uuid, metadata) {
    const index = await loadIndex();
    index[uuid] = metadata;
    await writeAtomic(CONFIG.PATHS.INDEX, JSON.stringify(index, null, 2));
}

/**
 * Searches the index.
 * @param {string} query 
 * @returns {Promise<Array<{uuid: string, ...metadata}>>}
 */
export async function findRecords(query) {
    const index = await loadIndex();
    const results = [];

    const q = query.toLowerCase();

    for (const [uuid, meta] of Object.entries(index)) {
        const matchUsername = meta.username.toLowerCase().includes(q);
        const matchTags = meta.tags.some(t => t.toLowerCase().includes(q));

        if (matchUsername || matchTags) {
            results.push({ uuid, ...meta });
        }
    }

    return results;
}
