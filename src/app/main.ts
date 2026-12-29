import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import { microsoftAuth } from '../auth/microsoft.ts';
import { mockAuth } from '../auth/mock.ts';
import type { Session } from '../auth/types.ts';
import { buildCommand, maskArgs } from '../core/command.ts';
import { loadConfig, readJson } from '../core/config.ts';
import { checkJava } from '../core/java.ts';
import { createLogger } from '../core/log.ts';
import { writeServersDat } from '../core/servers.ts';
import { sync, toEntries } from '../core/sync.ts';
import { clearLogin, getMsToken } from './msal.ts';

const root = path.resolve(__dirname, '..');
const write = createLogger(root);
let win: BrowserWindow;
let session: Session | null = null; // 토큰은 메인 프로세스에만 둔다
let busy = false;

const log = (m: string) => { write(m); win.webContents.send('log', m); };

/** 작업 중복 실행 방지 + 오류를 화면에 표시 */
function handle(name: string, fn: () => Promise<unknown>) {
  ipcMain.handle(name, async () => {
    if (busy) return { error: '다른 작업이 진행 중입니다' };
    busy = true;
    try { return { data: await fn() }; }
    catch (e) { const error = (e as Error).message; log(`오류: ${error}`); return { error }; }
    finally { busy = false; }
  });
}

const signedIn = (s: Session) => {
  session = s;
  log(`로그인: ${s.name}${s.mock ? ' (테스트용)' : ''}`);
  return { name: s.name, mock: s.mock };
};

handle('info', async () => {
  const c = loadConfig(root);
  return { serverName: c.serverName, serverAddress: c.serverAddress, hasClientId: !!c.azureClientId };
});
handle('login', async () => {
  const { azureClientId } = loadConfig(root);
  if (!azureClientId) throw new Error('config.json에 azureClientId가 없습니다. 지금은 테스트 로그인을 쓰세요');
  log('브라우저에서 로그인해 주세요');
  return signedIn(await microsoftAuth(() => getMsToken(azureClientId)).login());
});
handle('mock', async () => signedIn(await mockAuth.login()));
handle('logout', async () => { session = null; clearLogin(); log('로그아웃'); });
handle('play', async () => {
  if (!session) throw new Error('먼저 로그인하세요');
  const cfg = loadConfig(root);
  const r = await sync(toEntries(readJson(path.join(root, 'manifest.json'))), cfg.instanceDir, log);
  log(`동기화 완료: 다운로드 ${r.downloaded}, 건너뜀 ${r.skipped}`);
  log(writeServersDat(cfg.instanceDir, cfg.serverAddress, cfg.serverName) ? 'servers.dat 생성' : 'servers.dat 유지');
  const java = checkJava(cfg.javaPath);
  log(java.ok ? 'Java 21 확인' : `경고: Java 21 필요 (감지: ${java.major ?? '없음'})`);
  const cmd = buildCommand(cfg, { classpath: ['<classpath>'], assetsDir: '<assets>', assetIndex: '17', versionName: 'fabric-1.21.1' }, session);
  log(`[dry-run] ${cmd.file} ${maskArgs(cmd.args).join(' ')}`);
  log('준비 확인 완료. 게임 실행은 3단계에서 연결합니다');
});

app.whenReady().then(() => {
  win = new BrowserWindow({
    width: 820, height: 600, minWidth: 640, minHeight: 480, autoHideMenuBar: true, title: 'susususubeomnova',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadFile(path.join(root, 'src/app/ui/index.html'));
});
app.on('window-all-closed', () => app.quit());
