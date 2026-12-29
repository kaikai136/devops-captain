import { describe, expect, it } from 'vitest';
import { pathCandidates, pathTarget } from '../pathCompletion';

const entries = [
  { name: 'file name.txt', type: 'file' },
  { name: 'tmp', type: 'directory' },
  { name: 'build', type: 'directory' },
  { name: '.hidden', type: 'file' },
] as const;

function matches(line: string) {
  return pathCandidates(pathTarget(line, '/root')!, [...entries]);
}

describe('terminal path completion', () => {
  it('offers folders first even before the first space', () => {
    expect(matches('ls').map(row => row.suffix)).toEqual([' build/', ' tmp/', ' file\\ name.txt']);
    expect(matches('cd ').map(row => row.suffix)).toEqual(['build/', 'tmp/']);
    expect(matches('ls .')[0].suffix).toBe('hidden');
    expect(matches('cat fi')[0].suffix).toBe('le\\ name.txt');
  });

  it('resolves the directory independently from the typed prefix', () => {
    expect(pathTarget('ls ./build/t', '/root')).toMatchObject({ path: '/root/./build/', prefix: 't' });
    expect(pathTarget('sudo ls /etc/', '/root')?.path).toBe('/etc/');
    expect(pathTarget('ls --', '/root')).toBeUndefined();
    expect(pathTarget('git ch', '/root')).toBeUndefined();
  });
});
