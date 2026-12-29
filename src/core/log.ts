import { appendFileSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function createLogger(root: string) {
  const file = path.join(root, 'logs', 'launcher.log');
  mkdirSync(path.dirname(file), { recursive: true });
  return (msg: string) => {
    const line = `${new Date().toISOString()} ${msg.replaceAll(os.homedir(), '~')}`;
    console.log(line);
    appendFileSync(file, line + '\n', 'utf8');
  };
}
