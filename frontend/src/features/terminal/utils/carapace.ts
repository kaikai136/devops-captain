import translations from './commandDescriptions.zh-CN.json';

const descriptions: Record<string, string> = translations;
const commonOptions: Record<string, string> = {
  '--help': '显示帮助信息', '--version': '显示版本信息', '--verbose': '显示详细信息',
  '--quiet': '减少输出', '--debug': '启用调试模式', '--dry-run': '预览操作效果',
  '--force': '强制执行', '--recursive': '递归处理', '--format': '指定格式',
  '--output': '指定输出', '--config': '指定配置', '--timeout': '设置超时时间',
  '--namespace': '指定命名空间', '--filter': '设置过滤条件', '--color': '设置彩色输出',
};

export interface Candidate {
  token: string;
  description: string;
  original?: string;
}

interface Option extends Candidate {
  persistent: boolean;
  needsValue: boolean;
  values: Candidate[];
}

interface Command extends Candidate {
  hidden: boolean;
  children: Map<string, Command>;
  options: Map<string, Option>;
}

// Motty v1 catalog, generated from carapace-sh/carapace-bin v1.8.1 (MIT).
export function parseCatalog(source: string) {
  const roots = new Map<string, Command>();
  const stack: Command[] = [];
  for (const line of source.split(/\r?\n/)) {
    const [kind, level, name, alias, modifiers, description, values] = line.split('\t');
    if (kind === 'N') {
      stack.length = Number(level);
      const children = stack.length ? stack[stack.length - 1].children : roots;
      const path = [...stack.map(parent => parent.token), name].join(' ');
      const node: Command = {
        token: name, description: descriptions[path] ?? description, original: description,
        hidden: modifiers === '1', children: new Map(), options: new Map(),
      };
      children.set(name, node);
      if (alias) for (const key of alias.split(',')) children.set(key, node);
      stack.push(node);
    } else if (kind === 'F') {
      const options = stack[stack.length - 1].options;
      const flag = name ? '--' + name : '-' + alias;
      const key = [...stack.map(parent => parent.token), flag].join(' ');
      const translated = descriptions[key] ?? commonOptions[flag] ?? description;
      const choices = values ? values.split('\x1f').map(item => {
        const [token, help] = item.split('\x02');
        return { token, description: help };
      }) : [];
      for (const token of [name && '--' + name, alias && '-' + alias]) {
        if (token) options.set(token, {
          token, description: translated, original: description, persistent: level === 'p', values: choices,
          needsValue: modifiers.includes('v') && !modifiers.includes('o'),
        });
      }
    }
  }
  if (!roots.size) throw new Error('命令补全词库为空');
  return roots;
}

export type Catalog = ReturnType<typeof parseCatalog>;

export function matchCommand(catalog: Catalog, input: string): Array<Candidate & { suffix: string }> {
  const words = input.trimStart().split(/\s+/);
  const prefix = words.pop() ?? '';
  if (words[0] === 'sudo') words.shift();
  let children = catalog;
  let options = new Map<string, Option>();
  let pending: Option | undefined;
  for (const word of words) {
    if (pending) {
      pending = undefined;
    } else if (word === '--') {
      return [];
    } else if (word.startsWith('-')) {
      const option = options.get(word);
      if (option?.needsValue) pending = option;
    } else {
      const next = children.get(word);
      if (!next) {
        if (children === catalog) return [];
        children = new Map();
        continue;
      }
      children = next.children;
      options = new Map([...options].filter(([, option]) => option.persistent));
      for (const [key, option] of next.options) options.set(key, option);
    }
  }
  let choices: Candidate[];
  if (pending) choices = pending.values;
  else if (prefix.startsWith('-') && prefix.includes('=')) {
    const key = prefix.split('=')[0];
    choices = (options.get(key)?.values ?? []).map(item => ({ ...item, token: key + '=' + item.token }));
  } else if (prefix.startsWith('-')) choices = [...options.values()];
  else {
    if (!prefix && children === catalog) return [];
    choices = [...new Set(children.values())].filter(command => !command.hidden || prefix.length > 0);
  }
  return choices.filter(({ token }) => token.startsWith(prefix) && token !== prefix && /^[\w.:+=/@-]+$/.test(token))
    .map(({ token, description, original }) => ({ token, description, original, suffix: token.slice(prefix.length) }));
}
