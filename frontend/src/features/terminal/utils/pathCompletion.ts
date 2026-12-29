import type { TerminalFileEntry } from '../types';

const directoryCommands = new Set(['cd', 'pushd', 'rmdir']);
const pathCommands = new Set([
  ...directoryCommands, 'ls', 'll', 'la', 'cat', 'head', 'tail', 'less', 'more', 'du', 'tree', 'stat',
  'file', 'find', 'vim', 'vi', 'nano', 'touch', 'cp', 'mv', 'rm', 'mkdir', 'diff', 'wc', 'sort', 'realpath',
]);

export function pathTarget(input: string, cwd: string) {
  const words = input.trimStart().split(/\s+/);
  if (words[0] === 'sudo') words.shift();
  const command = words.shift()?.split('/').pop() ?? '';
  if (!pathCommands.has(command)) return;
  const word = words[words.length - 1] ?? '';
  if (word.startsWith('-') || /[\\'"$;&|<>]/.test(input)) return;
  const split = word.lastIndexOf('/') + 1;
  const directory = word.slice(0, split);
  const prefix = word.slice(split);
  let path = directory;
  if (directory.startsWith('~/')) path = directory.slice(2) || '.';
  else if (!directory.startsWith('/')) path = directory ? (cwd || '.').replace(/\/$/, '') + '/' + directory : cwd || '.';
  return {
    path, prefix, directoriesOnly: directoryCommands.has(command),
    space: !words.length, hidden: prefix.startsWith('.') || words.some(arg => /^-[a-zA-Z]*[aA]/.test(arg)),
  };
}

export function pathCandidates(target: NonNullable<ReturnType<typeof pathTarget>>, entries: Pick<TerminalFileEntry, 'type' | 'name'>[]) {
  const rows = [];
  for (const { name, type } of entries) {
    if (!name.startsWith(target.prefix) || name === '.' || name === '..' || /[\x00-\x1f\x7f/]/.test(name)) continue;
    if (!target.hidden && name.startsWith('.')) continue;
    if (target.directoriesOnly && type !== 'directory') continue;
    const token = name + (type === 'directory' ? '/' : '');
    if (token === target.prefix) continue;
    // Escape only the newly inserted portion of the unquoted shell word.
    let suffix = token.slice(target.prefix.length).replace(/[^\p{L}\p{N}_./+-]/gu, '\\$&');
    if (!target.prefix && name.startsWith('-')) suffix = './' + suffix;
    rows.push({ token, type, description: '', suffix: (target.space ? ' ' : '') + suffix });
  }
  return rows.sort((a, b) => a.type.localeCompare(b.type) || a.token.localeCompare(b.token)).slice(0, 100);
}
