import { v4 as uuidv4 } from 'uuid';
import { requireUnlock } from './unlock.js';
import { generatePassword } from '../utils/password.js';
import { encryptRecord } from '../crypto/encrypt.js';
import { appendRecord } from '../storage/vault.js';
import { updateIndex } from '../storage/index.js';
import { appendEntry } from '../storage/journal.js';

export async function add(username, options) {
    const key = await requireUnlock();

    const tags = options.tags || [];
    const len = options.len ? parseInt(options.len) : 64;

    const password = generatePassword(len);
    const uuid = uuidv4();
    const timestamp = Date.now();

    const payload = {
        username,
        password,
        tags
    };

    const { ciphertext, nonce } = encryptRecord(payload, key);

    const record = {
        id: uuid,
        ciphertext,
        nonce,
        created_at: timestamp,
        active: true
    };

    // Storage ops
    await appendRecord(record);
    await updateIndex(uuid, { username, tags, updated_at: timestamp });
    await appendEntry('ADD', uuid);

    console.log('Password added for user: ' + username);
    console.log('Password: ' + password);
}
