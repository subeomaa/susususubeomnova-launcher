import type { AuthProvider, Session } from './types.ts';

/** MSAL로 Microsoft 토큰을 받는 부분은 앱에서 주입한다 */
export type GetMsToken = () => Promise<string>;

async function call(step: string, url: string, init: RequestInit, f: typeof fetch): Promise<any> {
  const res = await f(url, init);
  const body: any = await res.json().catch(() => ({}));
  if (res.ok) return body;
  // 응답 본문에는 토큰이 섞일 수 있으므로 상태·오류코드만 남긴다
  let hint = '';
  if (body.XErr === 2148916233) hint = ' (Xbox 프로필이 없습니다. xbox.com에서 먼저 만드세요)';
  else if (body.XErr === 2148916238) hint = ' (미성년자 계정은 Microsoft 가족 그룹 등록이 필요합니다)';
  else if (step === 'Minecraft 로그인' && res.status === 403) hint = ' (Azure 앱의 Minecraft API 승인이 필요합니다)';
  else if (step === '프로필 확인' && res.status === 404) hint = ' (Java Edition 프로필이 없는 계정입니다)';
  throw new Error(`${step} 실패 ${res.status}${hint}`);
}

const post = (body: unknown): RequestInit => ({
  method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body),
});

export async function minecraftSession(msToken: string, f: typeof fetch = fetch): Promise<Session> {
  const xbl = await call('Xbox Live 로그인', 'https://user.auth.xboxlive.com/user/authenticate', post({
    Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${msToken}` },
    RelyingParty: 'http://auth.xboxlive.com', TokenType: 'JWT',
  }), f);
  const xsts = await call('XSTS 인증', 'https://xsts.auth.xboxlive.com/xsts/authorize', post({
    Properties: { SandboxId: 'RETAIL', UserTokens: [xbl.Token] },
    RelyingParty: 'rp://api.minecraftservices.com/', TokenType: 'JWT',
  }), f);
  const mc = await call('Minecraft 로그인', 'https://api.minecraftservices.com/authentication/login_with_xbox',
    post({ identityToken: `XBL3.0 x=${xsts.DisplayClaims.xui[0].uhs};${xsts.Token}` }), f);
  const auth = { headers: { Authorization: `Bearer ${mc.access_token}` } };
  const owned = await call('소유권 확인', 'https://api.minecraftservices.com/entitlements/mcstore', auth, f);
  const profile = await call('프로필 확인', 'https://api.minecraftservices.com/minecraft/profile', auth, f);
  // Game Pass는 소유권 목록이 비어 있을 수 있어, 프로필이 있으면 통과
  if (!profile.id) throw new Error(`Minecraft 프로필 없음 (소유 항목 ${owned.items?.length ?? 0}개)`);
  return { name: profile.name, uuid: profile.id, accessToken: mc.access_token, mock: false };
}

export const microsoftAuth = (getMsToken: GetMsToken): AuthProvider => ({
  async login() { return minecraftSession(await getMsToken()); },
});
