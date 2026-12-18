import { cp, access } from 'node:fs/promises';
const source = new URL('../../integrations/fierfly/client/dist/', import.meta.url);
await access(new URL('index.html', source));
await cp(source, new URL('../dist/fierfly/', import.meta.url), { recursive: true });
console.log('Fierfly desktop copied to dist/fierfly');
