import { contextBridge, ipcRenderer } from 'electron';
contextBridge.exposeInMainWorld('studio', {
  load: () => ipcRenderer.invoke('load'),
  save: (d: unknown) => ipcRenderer.invoke('save', d),
});
