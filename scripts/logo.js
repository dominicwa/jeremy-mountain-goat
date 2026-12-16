// Writes docs/logo.svg, the title logo for the README, from the game's own (src/ui/logo.js).
import { fileURLToPath } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';
import { LOGO } from '../src/ui/logo.js';

const root = fileURLToPath(new URL('..', import.meta.url));
mkdirSync(root + 'docs', { recursive: true });
writeFileSync(root + 'docs/logo.svg', LOGO.replace(' class="logo"', '') + '\n');
console.log('docs/logo.svg');
