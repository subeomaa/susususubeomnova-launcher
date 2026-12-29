import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { parseJavaMajor } from '../src/core/java.ts';
import { safePath, sync } from '../src/core/sync.ts';

const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const tmp = () => mkdtempSync(path.join(os.tmpdir(), 'cv-'));

test('최초 다운로드, 스킵, 변조 복구', async () => {
  const dir = tmp();
  const e = [{ path: 'mods/a.jar', url: 'x', sha256: hash('A') }];
  const dl = async () => Buffer.from('A');
  assert.equal((await sync(e, dir, () => {}, dl)).downloaded, 1);
  assert.equal((await sync(e, dir, () => {}, dl)).skipped, 1);
  writeFileSync(path.join(dir, 'mods/a.jar'), 'bad');
  assert.equal((await sync(e, dir, () => {}, dl)).downloaded, 1);
});

test('options.txt 보존, 경로 탈출 차단', async () => {
  const dir = tmp();
  writeFileSync(path.join(dir, 'options.txt'), 'mine');
  await sync([{ path: './options.txt', url: 'x', sha256: hash('pack') }], dir, () => {}, async () => Buffer.from('pack'));
  assert.equal(readFileSync(path.join(dir, 'options.txt'), 'utf8'), 'mine');
  assert.throws(() => safePath(dir, '../x'));
});

test('Java 버전 파싱', () => assert.equal(parseJavaMajor('openjdk version "21.0.4"'), 21));
