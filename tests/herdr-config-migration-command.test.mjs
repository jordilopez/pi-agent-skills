import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { serializeHerdrConfig } from '../dist/herdr-config-migration.js';

test('serializes a migrated Herdr config as valid JSON with a trailing newline', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'herdr-config-'));
  try {
    const configPath = path.join(root, 'herdr-subagents.json');
    await writeFile(configPath, serializeHerdrConfig({ personas: { reviewer: { packages: ['pi-smart-router'] } } }));
    const raw = await readFile(configPath, 'utf8');

    assert.equal(raw.endsWith('\n'), true);
    assert.deepEqual(JSON.parse(raw), {
      personas: { reviewer: { packages: ['pi-smart-router'] } },
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
