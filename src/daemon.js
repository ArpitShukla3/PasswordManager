import net from 'net';
import fs from 'fs';
import { CONFIG } from './config.js';

let sessionKey = null;
let sessionExpiry = null;
let server;
let checkInterval;

function clearSession() {
    if (sessionKey) sessionKey.fill(0);
    sessionKey = null;
    sessionExpiry = null;
}

function checkExpiry() {
    if (sessionKey && sessionExpiry && Date.now() > sessionExpiry) {
        console.log('Session expired. Clearing key.');
        clearSession();
    }
    // If no key and no activity, maybe exit? 
    // For now, we'll keep running but return error on getKey.
}

const handlers = {
    'PUT_KEY': (data) => {
        // data.key is hex string
        sessionKey = Buffer.from(data.key, 'hex');
        sessionExpiry = Date.now() + CONFIG.SESSION.TIMEOUT_MS;
        return { status: 'ok', expiry: sessionExpiry };
    },
    'GET_KEY': () => {
        if (!sessionKey) return { status: 'error', message: 'No active session' };
        if (Date.now() > sessionExpiry) {
            clearSession();
            return { status: 'error', message: 'Session expired' };
        }
        // Extend
        sessionExpiry = Date.now() + CONFIG.SESSION.TIMEOUT_MS;
        return { status: 'ok', key: sessionKey.toString('hex') };
    },
    'KILL': () => {
        process.exit(0);
    }
};

async function startServer() {
    // Cleanup old socket
    if (fs.existsSync(CONFIG.PATHS.SOCKET)) {
        try {
            fs.unlinkSync(CONFIG.PATHS.SOCKET);
        } catch (e) { }
    }

    server = net.createServer((socket) => {
        socket.on('data', (chunk) => {
            try {
                const req = JSON.parse(chunk.toString());
                const handler = handlers[req.type];
                if (handler) {
                    const res = handler(req.payload);
                    socket.write(JSON.stringify(res));
                } else {
                    socket.write(JSON.stringify({ status: 'error', message: 'Unknown type' }));
                }
            } catch (e) {
                socket.write(JSON.stringify({ status: 'error', message: e.message }));
            }
            socket.end();
        });
    });

    server.listen(CONFIG.PATHS.SOCKET, () => {
        console.log('Daemon listening on ' + CONFIG.PATHS.SOCKET);
        fs.writeFileSync(CONFIG.PATHS.PID_FILE, process.pid.toString());
    });

    checkInterval = setInterval(checkExpiry, 1000);
}

startServer();

process.on('SIGINT', () => {
    if (fs.existsSync(CONFIG.PATHS.SOCKET)) fs.unlinkSync(CONFIG.PATHS.SOCKET);
    process.exit();
});
