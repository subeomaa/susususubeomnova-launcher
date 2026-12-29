import { PublicClientApplication } from '@azure/msal-node';
import { app, safeStorage, shell } from 'electron';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const scopes = ['XboxLive.signin'];
const cacheFile = () => path.join(app.getPath('userData'), 'msal.bin');

export const clearLogin = () => rmSync(cacheFile(), { force: true });

/** 토큰 캐시는 OS 암호화(Windows DPAPI)가 가능할 때만 저장한다 */
export async function getMsToken(clientId: string): Promise<string> {
  const pca = new PublicClientApplication({
    auth: { clientId, authority: 'https://login.microsoftonline.com/consumers' },
    cache: { cachePlugin: {
      beforeCacheAccess: async (ctx) => {
        if (!safeStorage.isEncryptionAvailable() || !existsSync(cacheFile())) return;
        try { ctx.tokenCache.deserialize(safeStorage.decryptString(readFileSync(cacheFile()))); }
        catch { clearLogin(); }
      },
      afterCacheAccess: async (ctx) => {
        if (ctx.cacheHasChanged && safeStorage.isEncryptionAvailable())
          writeFileSync(cacheFile(), safeStorage.encryptString(ctx.tokenCache.serialize()));
      },
    } },
  });
  const [account] = await pca.getTokenCache().getAllAccounts();
  if (account) {
    try { return (await pca.acquireTokenSilent({ account, scopes })).accessToken; }
    catch { /* 만료 시 브라우저 로그인 */ }
  }
  const r = await pca.acquireTokenInteractive({
    scopes, prompt: 'select_account',
    openBrowser: async (url) => { await shell.openExternal(url); },
    successTemplate: '<meta charset="utf-8">로그인 완료. 런처로 돌아가세요.',
    errorTemplate: '<meta charset="utf-8">로그인 실패. 런처에서 다시 시도하세요.',
  });
  return r.accessToken;
}
