import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const str = (s: string) => { const b = Buffer.from(s, 'utf8'); const n = Buffer.alloc(2); n.writeUInt16BE(b.length); return Buffer.concat([n, b]); };
const tag = (id: number, name: string) => Buffer.concat([Buffer.from([id]), str(name)]);

/** servers.dat가 없을 때만 생성 (기존 목록 보존) */
export function writeServersDat(dir: string, ip: string, name = 'susususubeomnova'): boolean {
  const file = path.join(dir, 'servers.dat');
  if (existsSync(file)) return false;
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, Buffer.concat([
    tag(10, ''), tag(9, 'servers'), Buffer.from([10, 0, 0, 0, 1]),
    tag(8, 'name'), str(name), tag(8, 'ip'), str(ip), Buffer.from([0, 0]),
  ]));
  return true;
}
