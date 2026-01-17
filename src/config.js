import path from 'path';
import os from 'os';

const HOME_DIR = os.homedir();
const APP_DIR = path.join(HOME_DIR, '.passman');

export const CONFIG = {
    PATHS: {
        ROOT: APP_DIR,
        VAULT: path.join(APP_DIR, 'vault.dat'),
        INDEX: path.join(APP_DIR, 'index.json'),
        JOURNAL: path.join(APP_DIR, 'journal.log'),
        KEYRING: path.join(APP_DIR, 'keyring.meta'),
        SOCKET: path.join(APP_DIR, 'session.sock'),
        PID_FILE: path.join(APP_DIR, 'daemon.pid'),
    },
    CRYPTO: {
        ALGORITHM: 'aes-256-gcm',
        KDF_PARAMS: {
            type: 2, // argon2id
            memoryCost: 2 ** 16, // 64 MB
            timeCost: 3,
            parallelism: 1,
        },
        SALT_LENGTH: 16,
        IV_LENGTH: 12, // 96 bits for GCM
        KEY_LENGTH: 32, // 256 bits
    },
    SESSION: {
        TIMEOUT_MS: 10 * 60 * 1000, // 10 minutes
    }
};
