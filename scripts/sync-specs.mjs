// Copies the SpecKit artifacts from the application repository into ./specs,
// so the "artefactos" docs instance builds without the application next to it.
// Usage: pnpm sync-specs [path-to-plp-fend/specs]  (default: ../plp-fend/specs)
import { cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(root, process.argv[2] ?? '../plp-fend/specs');
const target = resolve(root, 'specs');

if (!existsSync(source)) {
  console.error(`sync-specs: source not found: ${source}`);
  process.exit(1);
}

rmSync(target, { recursive: true, force: true });
cpSync(source, target, { recursive: true });
console.log(`sync-specs: copied ${source} -> ${target}`);
