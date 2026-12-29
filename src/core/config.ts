import { readFileSync } from 'node:fs';
import path from 'node:path';

export type Config = { serverName: string; serverAddress: string; instanceDir: string; memoryMB: number; javaPath: string; azureClientId: string };

export function readJson(file: string): any {
  try { return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); }
  catch (e) { throw new Error(`${path.basename(file)} 읽기/파싱 오류: ${(e as Error).message}`); }
}

export function loadConfig(root: string): Config {
  const c = readJson(path.join(root, 'config.json'));
  if (!/^[A-Za-z0-9.-]+(:\d{1,5})?$/.test(c.serverAddress ?? '')) throw new Error('serverAddress 형식 오류');
  if (!c.instanceDir) throw new Error('instanceDir 필요');
  const dir = String(c.instanceDir).replace(/%(\w+)%/g, (m, k) => process.env[k] ?? m);
  return { serverName: 'susususubeomnova', memoryMB: 6144, javaPath: 'java', azureClientId: '', ...c, instanceDir: path.resolve(root, dir) };
}
