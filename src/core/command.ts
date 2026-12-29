import path from 'node:path';
import type { Session } from '../auth/types.ts';
import type { Config } from './config.ts';

/** classpath·assets는 3단계의 Minecraft/Fabric 설치 모듈이 채운다 */
export type Runtime = { classpath: string[]; assetsDir: string; assetIndex: string; versionName: string };

export function buildCommand(cfg: Config, rt: Runtime, s: Session): { file: string; args: string[] } {
  return { file: cfg.javaPath, args: [
    `-Xmx${cfg.memoryMB}M`,
    '-cp', rt.classpath.join(path.delimiter),
    'net.fabricmc.loader.impl.launch.knot.KnotClient',
    '--username', s.name, '--uuid', s.uuid, '--accessToken', s.accessToken, '--userType', 'msa',
    '--version', rt.versionName, '--gameDir', cfg.instanceDir,
    '--assetsDir', rt.assetsDir, '--assetIndex', rt.assetIndex,
    '--quickPlayMultiplayer', cfg.serverAddress,
  ] };
}

export const maskArgs = (args: string[]) => args.map((a, i) => (args[i - 1] === '--accessToken' ? '***' : a));
