import { ElectronAPI } from '@electron-toolkit/preload'
import type { UpdateState } from '../shared/update'

export interface IElectronAPI extends ElectronAPI {
  sendWindowControl: (action: string) => void
  onItunesMusicUpdate: (
    callback: (data: { currentMusic: CurrentMusic | null; isPlaying: boolean }) => void
  ) => void
  onItunesTimeCalibrate: (callback: (data: { elapsedTime: number }) => void) => void
  fetchLyrics: (music: CurrentMusic) => Promise<stirng[]>
  setIgnoreMouseEvents: (ignore: boolean) => void
  getUpdateState: () => Promise<UpdateState>
  confirmUpdate: () => Promise<void>
  cancelUpdate: () => Promise<void>
  onUpdateState: (callback: (state: UpdateState) => void) => () => void
}

declare global {
  interface Window {
    electronAPI: IElectronAPI
  }
}
