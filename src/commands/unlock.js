import inquirer from 'inquirer';
import { CONFIG } from '../config.js';
import { readJson, exists } from '../utils/fs.js';
import { deriveKey } from '../crypto/key.js';
import { startDaemon, sendRequest, getSessionKey } from '../utils/ipc.js';

export async function unlock() {
    if (!(await exists(CONFIG.PATHS.KEYRING))) {
        console.error('Vault not initialized. Run "pass init" first.');
        process.exit(1);
    }
    const { password } = await inquirer.prompt([
        {
            type: 'password',
            name: 'password',
            message: 'Enter master password to unlock:',
            mask: '*',
        }
    ]);

    try {
        const keyring = await readJson(CONFIG.PATHS.KEYRING);
        const key = await deriveKey(password, keyring.salt);
        await startDaemon();
        const res = await sendRequest('PUT_KEY', { key: key.toString('hex') });
        console.log(`Vault unlocked. Session valid for ${CONFIG.SESSION.TIMEOUT_MS / 60000} minutes.`);
    } catch (err) {
        console.error('Failed to unlock:', err.message);
        process.exit(1);
    }
}
export async function requireUnlock() {
    try {
        return await getSessionKey();
    } catch (e) {
        console.error('Error:', e.message);
        process.exit(1);
    }
}
