// Lets Node import the .json files of the site the way the build does.
import { registerHooks } from 'node:module'; import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
registerHooks({ load: (u, c, n) => (u.startsWith('file:') && u.endsWith('.json') ? { format: 'module', shortCircuit: true, source: `export default ${readFileSync(fileURLToPath(u), 'utf8')}` } : n(u, c)) });
