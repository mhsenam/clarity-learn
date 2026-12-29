import { contextBridge, ipcRenderer } from 'electron';

export interface ProgressPayload {
  phase: string;
  preview?: string;
}

const api = {
  // Theme
  getSystemTheme: (): Promise<'dark' | 'light'> => ipcRenderer.invoke('theme:get-system'),
  setThemeMode: (mode: 'system' | 'light' | 'dark'): Promise<'dark' | 'light'> =>
    ipcRenderer.invoke('theme:set-mode', mode),
  onSystemThemeChanged: (cb: (resolved: 'dark' | 'light') => void) => {
    const handler = (_: Electron.IpcRendererEvent, resolved: 'dark' | 'light') => cb(resolved);
    ipcRenderer.on('theme:changed', handler);
    return () => ipcRenderer.removeListener('theme:changed', handler);
  },

  // Helium connection
  checkConnection: () => ipcRenderer.invoke('helium:check-connection'),
  onHeliumProgress: (cb: (payload: ProgressPayload) => void) => {
    const handler = (_: Electron.IpcRendererEvent, payload: ProgressPayload) => cb(payload);
    ipcRenderer.on('helium:progress', handler);
    return () => ipcRenderer.removeListener('helium:progress', handler);
  },

  // Lessons & Diagrams
  listLessons: (search?: string, onlyFavorites?: boolean) =>
    ipcRenderer.invoke('lessons:list', search ?? '', Boolean(onlyFavorites)),
  getLesson: (id: string) => ipcRenderer.invoke('lessons:get', id),
  generateLesson: (req: {
    text: string;
    readingLevel: 'eli5' | 'everyday' | 'visual_deep';
    diagramType: 'auto' | 'flowchart' | 'mindmap' | 'sequence' | 'timeline';
    modelId: string;
    customFocus?: string;
  }) => ipcRenderer.invoke('lessons:generate', req),
  appendToLesson: (
    lessonId: string,
    req: {
      text: string;
      readingLevel: 'eli5' | 'everyday' | 'visual_deep';
      diagramType: 'auto' | 'flowchart' | 'mindmap' | 'sequence' | 'timeline';
      modelId: string;
      customFocus?: string;
    }
  ) => ipcRenderer.invoke('lessons:append-part', lessonId, req),
  generateExtraDiagram: (lessonId: string, diagramType: 'flowchart' | 'mindmap' | 'sequence' | 'timeline', modelId: string) =>
    ipcRenderer.invoke('diagrams:generate-extra', lessonId, diagramType, modelId),
  askFollowUp: (lessonId: string, question: string, modelId: string) =>
    ipcRenderer.invoke('followups:ask', lessonId, question, modelId),
  toggleFavorite: (lessonId: string) => ipcRenderer.invoke('lessons:toggle-favorite', lessonId),
  deleteLesson: (lessonId: string) => ipcRenderer.invoke('lessons:delete', lessonId),

  // Settings & Storage
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (partial: Record<string, unknown>) => ipcRenderer.invoke('settings:save', partial),
  getDbStats: () => ipcRenderer.invoke('db:stats'),
  openDbFolder: () => ipcRenderer.invoke('db:open-folder'),
  exportDbBackup: () => ipcRenderer.invoke('db:export-backup'),
  exportLessonMarkdown: (lessonId: string) => ipcRenderer.invoke('lessons:export-md', lessonId),
};

contextBridge.exposeInMainWorld('clarityApi', api);
