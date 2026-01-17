import inquirer from 'inquirer';
import { CONFIG } from '../config.js';
import { ensureDir, exists, writeAtomic } from '../utils/fs.js';
import { generateSalt } from '../crypto/key.js';

export async function init() {
    if (await exists(CONFIG.PATHS.KEYRING)) {
        console.log('Vault already initialized.');
        return;
    }

    console.log('Initializing new vault...');

    const { password } = await inquirer.prompt([
        {
            type: 'password',
            name: 'password',
            message: 'Enter a master password:',
            mask: '*',
            validate: (input) => input.length > 0 ? true : 'Password cannot be empty',
        }
    ]);

    const { confirm } = await inquirer.prompt([
        {
            type: 'password',
            name: 'confirm',
            message: 'Confirm master password:',
            mask: '*',
            validate: (input) => input === password ? true : 'Passwords do not match',
        }
    ]);

    await ensureDir(CONFIG.PATHS.ROOT);

    const salt = generateSalt();

    const keyring = {
        salt,
        params: CONFIG.CRYPTO.KDF_PARAMS,
        created_at: Date.now(),
    };

    await writeAtomic(CONFIG.PATHS.KEYRING, JSON.stringify(keyring, null, 2));
    await writeAtomic(CONFIG.PATHS.INDEX, '{}');
    await writeAtomic(CONFIG.PATHS.VAULT, ''); // Creates empty file
    await writeAtomic(CONFIG.PATHS.JOURNAL, '');

    console.log('Vault initialized successfully at ' + CONFIG.PATHS.ROOT);
}
