import { spawnSync } from 'node:child_process';

export function parseJavaMajor(output: string): number | null {
  const m = output.match(/version "(\d+)/);
  return m ? Number(m[1]) : null;
}

export function checkJava(javaPath: string): { ok: boolean; major: number | null } {
  const r = spawnSync(javaPath, ['-version'], { encoding: 'utf8' });
  const major = parseJavaMajor(`${r.stderr ?? ''}${r.stdout ?? ''}`);
  return { ok: major === 21, major };
}
