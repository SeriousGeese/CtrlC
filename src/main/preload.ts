import { contextBridge, ipcRenderer } from 'electron';
import { AppConfig, ClipData, UpdateInfo, UpdateCheckResult } from '../shared/types';

contextBridge.exposeInMainWorld('ctrlc', {
  // App
  getVersion: () => ipcRenderer.invoke('app:version'),
  getUpdateInfo: (): Promise<UpdateInfo | null> => ipcRenderer.invoke('app:get-update'),
  checkForUpdates: (): Promise<UpdateCheckResult> => ipcRenderer.invoke('app:check-update'),
  openUpdatePage: (): Promise<void> => ipcRenderer.invoke('app:open-update'),
  openExternal: (url: string): Promise<void> => ipcRenderer.invoke('app:open-external', url),
  onUpdateAvailable: (cb: (info: UpdateInfo) => void): void => {
    ipcRenderer.on('update:available', (_event, info: UpdateInfo) => cb(info));
  },
  isElevated: (): Promise<boolean> => ipcRenderer.invoke('app:is-elevated'),
  isWindows: (): Promise<boolean> => ipcRenderer.invoke('app:is-windows'),
  restartAsAdmin: (): Promise<void> => ipcRenderer.invoke('app:restart-as-admin'),

  // Config
  getConfig: () => ipcRenderer.invoke('config:get'),
  updateConfig: (updates: Partial<AppConfig>) =>
    ipcRenderer.invoke('config:update', updates),

  // Clips
  getRecentClips: () => ipcRenderer.invoke('clips:get-recent'),
  deleteClip: (id: string) => ipcRenderer.invoke('clips:delete', id),
  updateClip: (id: string, content: string) => ipcRenderer.invoke('clips:update', id, content),
  copyClip: (id: string) => ipcRenderer.invoke('clips:copy', id),
  pasteClip: (id: string, plain?: boolean) => ipcRenderer.invoke('clips:paste', id, plain === true),
  capture: () => ipcRenderer.invoke('clips:capture'),
  clearHistory: () => ipcRenderer.invoke('clips:clear'),
  onClipsChanged: (cb: () => void): void => {
    ipcRenderer.on('clips:changed', () => cb());
  },

  // Popup
  showPopup: (x: number, y: number) =>
    ipcRenderer.invoke('popup:show', x, y),
  closePopup: () => ipcRenderer.invoke('popup:close'),
  onPopupShown: (cb: () => void): void => {
    ipcRenderer.on('popup:shown', () => cb());
  },

  // Windows
  openSettings: () => ipcRenderer.invoke('settings:open'),
  openAbout: () => ipcRenderer.invoke('about:open'),
  settingsReady: () => ipcRenderer.invoke('settings:ready'),
});

declare global {
  interface Window {
    ctrlc: {
      getVersion: () => Promise<string>;
      getUpdateInfo: () => Promise<UpdateInfo | null>;
      checkForUpdates: () => Promise<UpdateCheckResult>;
      openUpdatePage: () => Promise<void>;
      openExternal: (url: string) => Promise<void>;
      onUpdateAvailable: (cb: (info: UpdateInfo) => void) => void;
      isElevated: () => Promise<boolean>;
      isWindows: () => Promise<boolean>;
      restartAsAdmin: () => Promise<void>;
      getConfig: () => Promise<AppConfig>;
      updateConfig: (updates: Partial<AppConfig>) => Promise<AppConfig>;
      getRecentClips: () => Promise<ClipData[]>;
      deleteClip: (id: string) => Promise<boolean>;
      updateClip: (id: string, content: string) => Promise<boolean>;
      copyClip: (id: string) => Promise<boolean>;
      pasteClip: (id: string, plain?: boolean) => Promise<boolean>;
      capture: () => Promise<boolean>;
      clearHistory: () => Promise<boolean>;
      onClipsChanged: (cb: () => void) => void;
      onPopupShown: (cb: () => void) => void;
      showPopup: (x: number, y: number) => Promise<void>;
      closePopup: () => Promise<void>;
      openSettings: () => Promise<void>;
      openAbout: () => Promise<void>;
      settingsReady: () => Promise<void>;
    };
  }
}
