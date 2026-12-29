import type { AuthProvider } from './types.ts';

/** 화면·명령 생성 테스트 전용. 실제 토큰이 아니므로 게임 실행/서버 접속에 쓰지 않는다. */
export const mockAuth: AuthProvider = {
  async login() { return { name: 'TestPlayer', uuid: '0'.repeat(32), accessToken: 'MOCK', mock: true }; },
};
