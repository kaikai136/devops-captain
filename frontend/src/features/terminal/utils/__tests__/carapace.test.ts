import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { matchCommand, parseCatalog } from '../carapace';

const data = readFileSync(new URL('../../../../../public/carapace-v1.8.1.txt', import.meta.url), 'utf8');
const catalog = parseCatalog(data);

describe('Carapace completion', () => {
  it.each([
    ['dock', 'docker', 'er'],
    ['docker ins', 'inspect', 'pect'],
    ['sudo git chec', 'checkout', 'kout'],
    ['docker container ins', 'inspect', 'pect'],
    ['kubectl get --name', '--namespace', 'space'],
    ['git --git-dir /tmp chec', 'checkout', 'kout'],
  ])('matches %s', (input, token, suffix) => {
    expect(matchCommand(catalog, input)).toContainEqual(expect.objectContaining({ token, suffix }));
  });

  it('leaves unknown programs and positional files to the shell', () => {
    expect(matchCommand(catalog, 'unknown-program --')).toEqual([]);
    expect(matchCommand(catalog, 'git checkout -- --')).toEqual([]);
    expect(matchCommand(catalog, 'cat /tmp/')).toEqual([]);
  });
});
