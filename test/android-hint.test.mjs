// A real Project Σ server that takes itself for an Android device, pairing with an address nobody answers at.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('pairing from Android with an unreachable device names the Nearby devices permission', { timeout: 120_000 }, async () => {
    const child = fork(fileURLToPath(new URL('./support/device.mjs', import.meta.url)), ['android'], {
        stdio: ['ignore', 'inherit', 'inherit', 'ipc'], env: { ...process.env, TERMUX_VERSION: 'test' },
    });
    try {
        const base = await new Promise((resolve, reject) => {
            child.once('message', m => resolve(m.base));
            child.once('exit', code => reject(new Error(`device exited (${code}) before it was ready`)));
        });
        const resp = await fetch(`${base}/api/ext/lan-sync/pairing/direct`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ address: '127.0.0.1:1' }),
        });
        const last = JSON.parse((await resp.text()).trim().split('\n').at(-1));
        console.log(last.error);
        assert.match(last.error, /^Could not reach 127\.0\.0\.1:1 .*same network\. On Android 17 or newer, .*Nearby devices permission on this device/);
    } finally {
        child.removeAllListeners('exit');
        child.kill();
    }
});
