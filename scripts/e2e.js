import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import os from 'os';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIN = path.resolve(__dirname, '../bin/pass.js');
const PASS_DIR = path.join(os.homedir(), '.passman');

// Cleanup
if (fs.existsSync(PASS_DIR)) {
    fs.rmSync(PASS_DIR, { recursive: true, force: true });
}

function run(args, inputs = []) {
    return new Promise((resolve, reject) => {
        const cmd = spawn(process.execPath, [BIN, ...args], {
            stdio: ['pipe', 'pipe', 'pipe']
        });

        let output = '';
        let errOutput = '';

        cmd.stdout.on('data', (d) => {
            output += d.toString();
            console.log(`[STDOUT] ${d}`);
        });
        cmd.stderr.on('data', (d) => {
            errOutput += d.toString();
            console.log(`[STDERR] ${d}`);
        });

        let inputIdx = 0;

        // Simple naive interaction: Send all inputs detached or wait for text?
        // Since inputs depends on prompts, we should wait. 
        // But for simplicity assume prompts appear.
        // We'll write inputs with delays.

        if (inputs.length > 0) {
            inputs.forEach((input, i) => {
                setTimeout(() => {
                    cmd.stdin.write(input + '\n');
                }, 500 * (i + 1));
            });
        }

        cmd.on('close', (code) => {
            if (code === 0) resolve(output);
            else reject(new Error(`Command failed with code ${code}: ${errOutput}`));
        });
    });
}

async function test() {
    try {
        console.log('--- TEST INIT ---');
        await run(['init'], ['secret123', 'secret123']);

        console.log('--- TEST UNLOCK ---');
        // Unlock spawns daemon. Wait for it.
        await run(['unlock'], ['secret123']);

        console.log('--- TEST ADD ---');
        await run(['add', 'testuser', '--tags', 'work']);

        console.log('--- TEST FIND ---');
        const findOut = await run(['find', 'testuser']);
        if (!findOut.includes('testuser')) throw new Error('Find failed');

        console.log('--- TEST RESET ---');
        await run(['reset', 'testuser']);

        console.log('--- TEST UPDATE ---');
        await run(['update', 'testuser', '--tags', 'home']);

        console.log('--- TEST FIND (UPDATED) ---');
        const findOut2 = await run(['find', 'testuser']);
        if (!findOut2.includes('home')) throw new Error('Update failed');

        console.log('ALL TESTS PASSED');
    } catch (e) {
        console.error('TEST FAILED:', e);
        process.exit(1);
    }
}

test();
