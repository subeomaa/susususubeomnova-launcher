export type Session = { name: string; uuid: string; accessToken: string; mock: boolean };
export interface AuthProvider { login(): Promise<Session> }
