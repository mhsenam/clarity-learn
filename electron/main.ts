import path from 'node:path';
import fs from 'node:fs';
import { app, BrowserWindow, dialog, ipcMain, nativeTheme, shell } from 'electron';
import {
  addDiagramToLesson,
  addFollowUpMessage,
  addPartToLesson,
  createLesson,
  deleteLesson,
  getDatabasePath,
  getDatabaseStats,
  getLessonById,
  getSettings,
  initDatabase,
  listLessons,
  saveSettings,
  toggleLessonFavorite,
} from './db';
import {
  appendPartToLessonWithHelium,
  askFollowUpWithHelium,
  checkHeliumConnection,
  generateExtraDiagramWithHelium,
  generateLessonWithHelium,
} from './helium';

let mainWindow: BrowserWindow | null = null;

// Prevent Windows GPU compositor black-screen issues with custom titleBarOverlay
app.disableHardwareAcceleration();

function getResolvedTheme(): 'dark' | 'light' {
  return nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
}

function updateTitleBarOverlay() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (process.platform !== 'win32') return;
  const isDark = nativeTheme.shouldUseDarkColors;
  try {
    mainWindow.setTitleBarOverlay({
      color: isDark ? '#0e0e0d' : '#f7f5ee',
      symbolColor: isDark ? '#f4f1e8' : '#111111',
      height: 46,
    });
  } catch {
    // Ignore on unsupported OS
  }
}

function createWindow() {
  const isDark = nativeTheme.shouldUseDarkColors;
  const iconPath = path.join(__dirname, '..', 'build', 'icon.ico');
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 980,
    minHeight: 640,
    show: false,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: isDark ? '#0e0e0d' : '#f7f5ee',
    title: 'ClarityLearn',
    titleBarStyle: 'hidden',
    titleBarOverlay:
      process.platform === 'win32'
        ? {
            color: isDark ? '#0e0e0d' : '#f7f5ee',
            symbolColor: isDark ? '#f4f1e8' : '#111111',
            height: 46,
          }
        : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const showSafely = () => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  };
  mainWindow.once('ready-to-show', showSafely);
  setTimeout(showSafely, 1500);

  mainWindow.webContents.on('did-fail-load', (_e, code, desc, url) => {
    const logFile = path.join(app.getPath('userData'), 'clarity-debug.log');
    fs.appendFileSync(logFile, `[did-fail-load] code=${code} desc=${desc} url=${url}\n`);
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function emitProgress(event: { phase: string; preview?: string }) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('helium:progress', event);
  }
}

app.whenReady().then(async () => {
  const storageDir = app.isPackaged
    ? path.join(app.getPath('userData'), 'data')
    : path.join(app.getAppPath(), 'data');

  await initDatabase(storageDir);

  const settings = getSettings();
  nativeTheme.themeSource = settings.theme;

  nativeTheme.on('updated', () => {
    updateTitleBarOverlay();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('theme:changed', getResolvedTheme());
    }
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Theme IPC
ipcMain.handle('theme:get-system', () => getResolvedTheme());
ipcMain.handle('theme:set-mode', (_, mode: 'system' | 'light' | 'dark') => {
  nativeTheme.themeSource = mode;
  saveSettings({ theme: mode });
  updateTitleBarOverlay();
  return getResolvedTheme();
});

// Helium connection IPC
ipcMain.handle('helium:check-connection', async () => {
  const settings = getSettings();
  return checkHeliumConnection(settings.agyPath);
});

// Lessons IPC
ipcMain.handle('lessons:list', (_, search: string, onlyFavorites: boolean) => {
  return listLessons(search, onlyFavorites);
});

ipcMain.handle('lessons:get', (_, id: string) => {
  return getLessonById(id);
});

ipcMain.handle('lessons:generate', async (_, req) => {
  const settings = getSettings();
  const lessonInput = await generateLessonWithHelium(req, settings.agyPath, emitProgress);
  return createLesson(lessonInput);
});

ipcMain.handle('lessons:append-part', async (_, lessonId: string, req) => {
  const lesson = getLessonById(lessonId);
  if (!lesson) throw new Error('Lesson not found');
  const settings = getSettings();
  const partInput = await appendPartToLessonWithHelium(lesson, req, settings.agyPath, emitProgress);
  return addPartToLesson(lessonId, partInput);
});

ipcMain.handle('diagrams:generate-extra', async (_, lessonId: string, diagramType, modelId: string) => {
  const lesson = getLessonById(lessonId);
  if (!lesson) throw new Error('Lesson not found');
  const settings = getSettings();
  const diagram = await generateExtraDiagramWithHelium(
    lesson,
    diagramType,
    modelId || settings.defaultModel,
    settings.agyPath,
    emitProgress
  );
  return addDiagramToLesson(lessonId, diagram);
});

ipcMain.handle('followups:ask', async (_, lessonId: string, question: string, modelId: string) => {
  const lesson = getLessonById(lessonId);
  if (!lesson) throw new Error('Lesson not found');
  const settings = getSettings();
  const userMsg = addFollowUpMessage(lessonId, 'user', question);
  const answer = await askFollowUpWithHelium(
    lesson,
    [...lesson.followups, userMsg],
    question,
    modelId || settings.defaultModel,
    settings.agyPath,
    emitProgress
  );
  const assistantMsg = addFollowUpMessage(lessonId, 'assistant', answer);
  return { userMsg, assistantMsg };
});

ipcMain.handle('lessons:toggle-favorite', (_, lessonId: string) => {
  return toggleLessonFavorite(lessonId);
});

ipcMain.handle('lessons:delete', (_, lessonId: string) => {
  deleteLesson(lessonId);
  return true;
});

// Settings & DB IPC
ipcMain.handle('settings:get', () => getSettings());
ipcMain.handle('settings:save', (_, partial) => {
  const updated = saveSettings(partial);
  if (partial.theme) {
    nativeTheme.themeSource = updated.theme;
    updateTitleBarOverlay();
  }
  return updated;
});

ipcMain.handle('db:stats', () => getDatabaseStats());

ipcMain.handle('db:open-folder', async () => {
  const dbPath = getDatabasePath();
  if (dbPath) {
    shell.showItemInFolder(dbPath);
  }
});

ipcMain.handle('db:export-backup', async () => {
  const dbPath = getDatabasePath();
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'Export ClarityLearn SQLite Database Backup',
    defaultPath: `clarity-learn-backup-${new Date().toISOString().slice(0, 10)}.db`,
    filters: [{ name: 'SQLite Database', extensions: ['db', 'sqlite'] }],
  });
  if (canceled || !filePath) return { exported: false };
  fs.copyFileSync(dbPath, filePath);
  return { exported: true, filePath };
});

ipcMain.handle('lessons:export-md', async (_, lessonId: string) => {
  const lesson = getLessonById(lessonId);
  if (!lesson) return { exported: false };

  const safeName = lesson.title.replace(/[<>:"/\\|?*]+/g, '').trim() || 'lesson';
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'Export Lesson as Markdown',
    defaultPath: `${safeName}.md`,
    filters: [{ name: 'Markdown', extensions: ['md'] }],
  });
  if (canceled || !filePath) return { exported: false };

  const md = [
    `# ${lesson.title}`,
    '',
    `> **TL;DR:** ${lesson.tldr}`,
    '',
    `## Simple Explanation`,
    lesson.simpleExplanation.intro,
    '',
    ...lesson.simpleExplanation.sections.flatMap((s) => [
      `### ${s.heading}`,
      s.body,
      s.analogy ? `\n> 💡 **Analogy:** ${s.analogy}` : '',
      '',
    ]),
    lesson.simpleExplanation.steps.length
      ? `### Step-by-Step\n${lesson.simpleExplanation.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n`
      : '',
    lesson.simpleExplanation.realWorldExample
      ? `### Real-World Example\n${lesson.simpleExplanation.realWorldExample}\n`
      : '',
    `## Summary`,
    ...lesson.summaryPoints.map((p) => `- ${p}`),
    '',
    `## Key Takeaways`,
    ...lesson.keyTakeaways.map((p) => `- ${p}`),
    '',
    lesson.glossary.length
      ? `## Simple Glossary\n${lesson.glossary.map((g) => `- **${g.term}**: ${g.simpleMeaning}`).join('\n')}\n`
      : '',
    ...lesson.diagrams.flatMap((d) => [
      `## Diagram: ${d.title}`,
      d.caption,
      '',
      '```mermaid',
      d.mermaidCode,
      '```',
      '',
    ]),
  ].join('\n');

  fs.writeFileSync(filePath, md, 'utf8');
  return { exported: true, filePath };
});
