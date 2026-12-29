import path from 'node:path';
import { mockAuth } from './auth/mock.ts';
import { buildCommand, maskArgs } from './core/command.ts';
import { loadConfig, readJson } from './core/config.ts';
import { checkJava } from './core/java.ts';
import { createLogger } from './core/log.ts';
import { writeServersDat } from './core/servers.ts';
import { sync, toEntries } from './core/sync.ts';

const root = path.resolve(import.meta.dirname, '..');
const log = createLogger(root);
try {
  const cfg = loadConfig(root);
  log(`서버 주소: ${cfg.serverAddress}`);
  const r = await sync(toEntries(readJson(path.join(root, 'manifest.json'))), cfg.instanceDir, log);
  log(`동기화 완료: 다운로드 ${r.downloaded}, 건너뜀 ${r.skipped}`);
  log(writeServersDat(cfg.instanceDir, cfg.serverAddress, cfg.serverName) ? 'servers.dat 생성' : 'servers.dat 유지');
  const java = checkJava(cfg.javaPath);
  log(java.ok ? 'Java 21 확인' : `경고: Java 21 필요 (감지: ${java.major ?? '없음'})`);
  const cmd = buildCommand(cfg, { classpath: ['<classpath>'], assetsDir: '<assets>', assetIndex: '17', versionName: 'fabric-1.21.1' }, await mockAuth.login());
  log(`[dry-run] ${cmd.file} ${maskArgs(cmd.args).join(' ')}`);
} catch (e) {
  log(`오류: ${(e as Error).message}`);
  process.exitCode = 1;
}
