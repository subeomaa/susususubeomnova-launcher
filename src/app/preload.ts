import { contextBridge, ipcRenderer } from 'electron';

const call = (name: string) => () => ipcRenderer.invoke(name);
contextBridge.exposeInMainWorld('launcher', {
  info: call('info'), login: call('login'), mock: call('mock'), logout: call('logout'), play: call('play'),
  onLog: (fn: (m: string) => void) => ipcRenderer.on('log', (_e, m) => fn(m)),
});
