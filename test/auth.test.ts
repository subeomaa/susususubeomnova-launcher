import assert from 'node:assert/strict';
import { test } from 'node:test';
import { minecraftSession } from '../src/auth/microsoft.ts';

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

test('Microsoft 토큰 → Minecraft 세션 (가짜 응답)', async () => {
  const q = [{ Token: 'x' }, { Token: 's', DisplayClaims: { xui: [{ uhs: 'h' }] } }, { access_token: 'mc' }, { items: [] }, { id: 'abc', name: 'Me' }];
  const s = await minecraftSession('ms', (async () => reply(q.shift())) as typeof fetch);
  assert.deepEqual(s, { name: 'Me', uuid: 'abc', accessToken: 'mc', mock: false });
});

test('승인 전 403 안내', async () => {
  const q = [reply({ Token: 'x' }), reply({ Token: 's', DisplayClaims: { xui: [{ uhs: 'h' }] } }), reply({}, 403)];
  await assert.rejects(minecraftSession('ms', (async () => q.shift()) as typeof fetch), /승인이 필요/);
});
