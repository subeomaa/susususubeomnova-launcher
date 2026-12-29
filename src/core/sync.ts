import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readdirSync } from 'node:fs';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

export type Entry = { path: string; url: string; sha256: string };
type Download = (url: string) => Promise<Uint8Array>;

// 이미 있으면 절대 덮어쓰지 않는 사용자 파일
const PROTECTED = /^(options\.txt|servers\.dat|saves\/|screenshots\/)/i;

export function toEntries(manifest: any): Entry[] {
  const mods = (manifest.mods ?? []).map((m: any) => ({ path: `mods/${m.file}`, url: m.url, sha256: m.sha256 }));
  return [...mods, ...(manifest.files ?? [])];
}

export function safePath(base: string, rel: string): string {
  const full = path.resolve(base, rel);
  const r = path.relative(base, full);
  if (!r || r === '..' || r.startsWith('..' + path.sep) || path.isAbsolute(r)) throw new Error(`잘못된 경로: ${rel}`);
  return full;
}

export async function sha256File(file: string): Promise<string> {
  const h = createHash('sha256');
  for await (const chunk of createReadStream(file)) h.update(chunk);
  return h.digest('hex');
}

const httpDownload: Download = async (url) => {
  if (!url.startsWith('https://')) throw new Error(`https만 허용: ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`다운로드 실패 ${res.status}: ${url}`);
  return new Uint8Array(await res.arrayBuffer());
};

export async function sync(entries: Entry[], base: string, log: (m: string) => void, download = httpDownload) {
  for (const e of entries) {
    safePath(base, e.path);
    if (!/^[0-9a-f]{64}$/i.test(e.sha256)) throw new Error(`sha256 오류: ${e.path}`);
  }
  let downloaded = 0, skipped = 0;
  for (const e of entries) {
    const dest = safePath(base, e.path);
    const rel = path.relative(base, dest).split(path.sep).join('/');
    const want = e.sha256.toLowerCase();
    if (existsSync(dest) && (PROTECTED.test(rel) || (await sha256File(dest)) === want)) { skipped++; continue; }
    const data = await download(e.url);
    if (createHash('sha256').update(data).digest('hex') !== want) throw new Error(`해시 불일치: ${e.path}`);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest + '.part', data);
    await rm(dest, { force: true }); // 교체 대상 파일만
    await rename(dest + '.part', dest);
    log(`받음: ${rel}`);
    downloaded++;
  }
  const known = new Set(entries.map((e) => safePath(base, e.path).toLowerCase()));
  const mods = path.join(base, 'mods');
  for (const f of existsSync(mods) ? readdirSync(mods) : [])
    if (f.endsWith('.jar') && !known.has(path.join(mods, f).toLowerCase())) log(`경고: 목록에 없는 모드(삭제 안 함): ${f}`);
  return { downloaded, skipped };
}
