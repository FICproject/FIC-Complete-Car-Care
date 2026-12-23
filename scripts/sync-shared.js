#!/usr/bin/env node
/**
 * Copies pure-JS shared core modules from packages/shared-core into each
 * standalone React Native app's src/shared/ folder so Gradle/Metro builds stay
 * 100% self-contained without monorepo watchFolders.
 *
 * Usage:
 *   node scripts/sync-shared.js          # copy/update all mobile apps
 *   node scripts/sync-shared.js --check  # exit 1 if any copy is out of sync
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'packages', 'shared-core');
const CHECK_ONLY = process.argv.includes('--check');

const TARGET_DIRS = [
  'apps/customer-mobile/src/shared',
  'apps/franchise-mobile/src/shared',
  'apps/technician-mobile/src/shared',
  'apps/insurance-sup-app/src/shared',
  'apps/service-sup-app/src/shared',
];

const HEADER =
  '// AUTO-GENERATED from packages/shared-core — do not edit directly.\n' +
  '// Run `npm run sync:shared` from the repository root after changing shared-core.\n\n';

const sourceFiles = fs
  .readdirSync(SRC_DIR)
  .filter((name) => name.endsWith('.js'))
  .sort();

const drifted = [];
let updatedCount = 0;

for (const relTarget of TARGET_DIRS) {
  const targetDir = path.join(ROOT, relTarget);
  if (!CHECK_ONLY) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  for (const fileName of sourceFiles) {
    const srcContent = fs.readFileSync(path.join(SRC_DIR, fileName), 'utf8');
    const expected = `${HEADER}${srcContent}`;
    const destPath = path.join(targetDir, fileName);
    const current = fs.existsSync(destPath) ? fs.readFileSync(destPath, 'utf8') : null;

    if (current !== expected) {
      if (CHECK_ONLY) {
        drifted.push(`${relTarget}/${fileName}`);
      } else {
        fs.writeFileSync(destPath, expected, 'utf8');
        updatedCount += 1;
      }
    }
  }
}

if (CHECK_ONLY) {
  if (drifted.length > 0) {
    console.error('Shared core copies are out of sync:');
    for (const item of drifted) console.error(`  - ${item}`);
    console.error('Run `npm run sync:shared` to update all mobile apps.');
    process.exit(1);
  }
  console.log(`Shared core check passed: ${TARGET_DIRS.length} mobile apps match packages/shared-core.`);
} else {
  console.log(
    `Synced ${sourceFiles.length} shared-core modules into ${TARGET_DIRS.length} mobile apps (${updatedCount} files updated).`
  );
}
