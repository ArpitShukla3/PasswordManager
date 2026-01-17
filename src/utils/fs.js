import fs from 'fs/promises';
import path from 'path';
import lockfile from 'proper-lockfile';
import { CONFIG } from '../config.js';

/**
 * Ensures a directory exists.
 * @param {string} dirPath 
 */
export async function ensureDir(dirPath) {
    await fs.mkdir(dirPath, { recursive: true });
}

/**
 * Checks if a file exists.
 * @param {string} filePath 
 * @returns {Promise<boolean>}
 */
export async function exists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

/**
 * Writes data to a file atomically (write to temp + rename).
 * @param {string} filePath 
 * @param {string|Buffer} data 
 */
export async function writeAtomic(filePath, data) {
    const tempPath = `${filePath}.tmp.${Date.now()}`;

    // Write to temp file
    await fs.writeFile(tempPath, data);

    // Sync to disk
    const fd = await fs.open(tempPath, 'r+');
    await fd.sync();
    await fd.close();

    // Rename (atomic on POSIX)
    await fs.rename(tempPath, filePath);
}

/**
 * Appends data to a file safely with locking.
 * @param {string} filePath 
 * @param {string} data 
 */
export async function appendSafe(filePath, data) {
    // If file doesn't exist, create it empty first so we can lock it
    if (!(await exists(filePath))) {
        await fs.writeFile(filePath, '');
    }

    let release;
    try {
        release = await lockfile.lock(filePath, { retries: 5 });

        await fs.appendFile(filePath, data);

        // No explicit fsync here for appendFile in standard node fs promises directly exposed, 
        // but for append-only log critical data, we might want to open/append/sync/close.
        // However, fs.appendFile is generally sufficient for this level. 
        // To be strictly safe as per requirements "fsync all writes":
        // We can do manual open/write/sync.
    } finally {
        if (release) await release();
    }
}

/**
 * Appends data with strict fsync, inside a lock.
 * @param {string} filePath
 * @param {string} data
 */
export async function appendStrict(filePath, data) {
    if (!(await exists(filePath))) {
        await fs.writeFile(filePath, '');
    }

    let release;
    try {
        release = await lockfile.lock(filePath, { retries: 5 });

        const handler = await fs.open(filePath, 'a');
        await handler.write(data);
        await handler.sync();
        await handler.close();
    } finally {
        if (release) await release();
    }
}

/**
 * Reads a JSON file.
 * @param {string} filePath 
 * @returns {Promise<any>}
 */
export async function readJson(filePath) {
    if (!(await exists(filePath))) return null;
    const content = await fs.readFile(filePath, 'utf8');
    try {
        return JSON.parse(content);
    } catch (e) {
        throw new Error(`Failed to parse JSON file at ${filePath}: ${e.message}`);
    }
}
