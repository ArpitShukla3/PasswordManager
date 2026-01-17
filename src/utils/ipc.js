import net from 'net';
import { spawn } from 'child_process';
import fs from 'fs';
import path, { dirname } from 'path';
import { fileURLToPath } from 'url';
import { CONFIG } from '../config.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

export async function isDaemonRunning() {
    if (!fs.existsSync(CONFIG.PATHS.PID_FILE)) return false;
    try {
        // Check if process exists
        const pid = parseInt(fs.readFileSync(CONFIG.PATHS.PID_FILE, 'utf8'));
        process.kill(pid, 0); // Throws if not running
        return true;
    } catch {
        return false;
    }
}

export async function startDaemon() {
    if (await isDaemonRunning()) return;

    const daemonPath = path.resolve(__dirname, '../daemon.js');
    const child = spawn(process.execPath, [daemonPath], {
        detached: true,
        stdio: 'ignore'
    });

    child.unref();

    // Wait for socket
    for (let i = 0; i < 20; i++) {
        if (fs.existsSync(CONFIG.PATHS.SOCKET)) return;
        await new Promise(r => setTimeout(r, 100));
    }
    throw new Error('Daemon failed to start');
}

export function sendRequest(type, payload) {
    return new Promise((resolve, reject) => {
        const client = net.createConnection({ path: CONFIG.PATHS.SOCKET }, () => {
            client.write(JSON.stringify({ type, payload }));
        });

        client.on('data', (data) => {
            try {
                resolve(JSON.parse(data.toString()));
            } catch (e) {
                reject(e);
            }
        });

        client.on('error', (err) => {
            reject(err);
        });
    });
}

/**
 * Gets session key from daemon.
 * @returns {Promise<Buffer>}
 */
export async function getSessionKey() {
    try {
        const res = await sendRequest('GET_KEY');
        if (res.status === 'ok') {
            return Buffer.from(res.key, 'hex');
        }
        throw new Error(res.message);
    } catch (e) {
        if (e.code === 'ENOENT' || e.code === 'ECONNREFUSED') {
            throw new Error('Daemon not running. Please run "pass unlock".');
        }
        throw e;
    }
}
