import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateHerdrConfig } from '../dist/herdr-config-migration.js';

test('migrates known default extensions into every existing persona', () => {
  const input = {
    defaultModel: 'pi-smart-router/auto',
    defaultExtensions: ['/x/pi-smart-router/src/index.ts', '/x/unknown.ts'],
    personas: {
      reviewer: { packages: ['existing-package'], custom: true },
      worker: {},
    },
  };

  const result = migrateHerdrConfig(input);

  assert.deepEqual(result.config.personas.reviewer.packages, [
    'existing-package',
    'pi-smart-router',
  ]);
  assert.deepEqual(result.config.personas.worker.packages, ['pi-smart-router']);
  assert.equal('defaultExtensions' in result.config, false);
  assert.deepEqual(result.unresolvedExtensions, ['/x/unknown.ts']);
  assert.equal(result.config.defaultModel, 'pi-smart-router/auto');
});

test('is idempotent and does not duplicate package selectors', () => {
  const input = {
    personas: { reviewer: { packages: ['pi-smart-router'] } },
  };
  const result = migrateHerdrConfig(input);
  const repeated = migrateHerdrConfig(result.config);

  assert.deepEqual(repeated.config, result.config);
  assert.equal(repeated.changed, false);
});

test('preserves config without personas and reports no migration', () => {
  const input = { defaultExtensions: ['/x/unknown.ts'], unrelated: { enabled: true } };
  const result = migrateHerdrConfig(input);

  assert.deepEqual(result.config, input);
  assert.deepEqual(result.unresolvedExtensions, ['/x/unknown.ts']);
  assert.equal(result.changed, false);

  const emptyPersonas = migrateHerdrConfig({
    defaultExtensions: ['/x/pi-smart-router/index.ts'],
    personas: {},
  });
  assert.deepEqual(emptyPersonas.config.defaultExtensions, ['/x/pi-smart-router/index.ts']);
  assert.equal(emptyPersonas.changed, false);
});
