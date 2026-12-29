import React, { useEffect, useState, useCallback } from 'react';
import { TitleBar } from './components/TitleBar';
import { Sidebar } from './components/Sidebar';
import { InputStudio } from './components/InputStudio';
import { LessonView } from './components/LessonView';
import { SettingsModal } from './components/SettingsModal';
import {
  AppSettings,
  DbStats,
  DiagramType,
  HeliumConnectionStatus,
  LessonRecord,
  LessonSummaryItem,
  ProgressPayload,
} from './types';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>({
    theme: 'system',
    defaultModel: 'claude-gateway:claude-sonnet-5-6',
    defaultReadingLevel: 'eli5',
    defaultDiagramType: 'auto',
    agyPath: '',
  });
  const [resolvedTheme, setResolvedTheme] = useState<'dark' | 'light'>('dark');
  const [connection, setConnection] = useState<HeliumConnectionStatus | null>(null);
  const [dbStats, setDbStats] = useState<DbStats | null>(null);

  const [lessons, setLessons] = useState<LessonSummaryItem[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<LessonRecord | null>(null);
  const [search, setSearch] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isAddingPart, setIsAddingPart] = useState(false);
  const [isAddingDiagram, setIsAddingDiagram] = useState(false);
  const [isAskingFollowUp, setIsAskingFollowUp] = useState(false);
  const [progress, setProgress] = useState<ProgressPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const applyThemeClass = useCallback((resolved: 'dark' | 'light') => {
    setResolvedTheme(resolved);
    document.documentElement.classList.toggle('dark', resolved === 'dark');
  }, []);

  const refreshLessons = useCallback(async (q = search, fav = onlyFavorites) => {
    const [list, stats] = await Promise.all([
      window.clarityApi.listLessons(q, fav),
      window.clarityApi.getDbStats(),
    ]);
    setLessons(list);
    setDbStats(stats);
  }, [search, onlyFavorites]);

  const checkConnection = useCallback(async () => {
    try {
      const status = await window.clarityApi.checkConnection();
      setConnection(status);
    } catch (err) {
      setConnection({
        connected: false,
        agyPath: 'agy',
        providers: { geminiHelium: false, codexGateway: false, claudeGateway: false },
        availableHeliumModels: [],
        error: err instanceof Error ? err.message : 'Connection failed',
      });
    }
  }, []);

  useEffect(() => {
    (async () => {
      const [loadedSettings, sysTheme] = await Promise.all([
        window.clarityApi.getSettings(),
        window.clarityApi.getSystemTheme(),
      ]);
      setSettings(loadedSettings);
      applyThemeClass(sysTheme);
      await refreshLessons('', false);
      checkConnection();
    })();

    const offTheme = window.clarityApi.onSystemThemeChanged((resolved) => {
      applyThemeClass(resolved);
    });
    const offProgress = window.clarityApi.onHeliumProgress((payload) => {
      setProgress(payload);
    });

    return () => {
      offTheme();
      offProgress();
    };
  }, [applyThemeClass, checkConnection]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    refreshLessons(search, onlyFavorites);
  }, [search, onlyFavorites, refreshLessons]);

  const handleChangeTheme = async (mode: 'system' | 'light' | 'dark') => {
    setSettings((prev) => ({ ...prev, theme: mode }));
    const resolved = await window.clarityApi.setThemeMode(mode);
    applyThemeClass(resolved);
  };

  const handleSaveSettings = async (partial: Partial<AppSettings>) => {
    const updated = await window.clarityApi.saveSettings(partial);
    setSettings(updated);
    if (partial.theme) {
      const resolved = await window.clarityApi.getSystemTheme();
      applyThemeClass(resolved);
    }
  };

  const handleSelectLesson = async (id: string) => {
    setError(null);
    const full = await window.clarityApi.getLesson(id);
    setSelectedLesson(full);
  };

  const handleGenerateLesson = async (req: {
    text: string;
    readingLevel: 'eli5' | 'everyday' | 'visual_deep';
    diagramType: 'auto' | DiagramType;
    modelId: string;
    customFocus?: string;
  }) => {
    setIsGenerating(true);
    setError(null);
    setProgress({ phase: 'Sending text to Gemini Helium...' });
    try {
      const created = await window.clarityApi.generateLesson(req);
      setSelectedLesson(created);
      await refreshLessons();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate explanation.');
    } finally {
      setIsGenerating(false);
      setProgress(null);
    }
  };

  const handleAppendPart = async (req: {
    text: string;
    readingLevel: 'eli5' | 'everyday' | 'visual_deep';
    diagramType: 'auto' | DiagramType;
    modelId: string;
    customFocus?: string;
  }): Promise<boolean> => {
    if (!selectedLesson) return false;
    setIsAddingPart(true);
    setError(null);
    setProgress({ phase: 'Explaining and connecting new text to this thread...' });
    try {
      const updated = await window.clarityApi.appendToLesson(selectedLesson.id, req);
      setSelectedLesson(updated);
      await refreshLessons();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add text to this thread.');
      return false;
    } finally {
      setIsAddingPart(false);
      setProgress(null);
    }
  };

  const handleGenerateExtraDiagram = async (type: DiagramType) => {
    if (!selectedLesson) return;
    setIsAddingDiagram(true);
    try {
      const newDiagram = await window.clarityApi.generateExtraDiagram(
        selectedLesson.id,
        type,
        settings.defaultModel
      );
      setSelectedLesson((prev) =>
        prev ? { ...prev, diagrams: [...prev.diagrams, newDiagram] } : prev
      );
      await refreshLessons();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate diagram.');
    } finally {
      setIsAddingDiagram(false);
    }
  };

  const handleAskFollowUp = async (question: string) => {
    if (!selectedLesson) return;
    setIsAskingFollowUp(true);
    try {
      const { userMsg, assistantMsg } = await window.clarityApi.askFollowUp(
        selectedLesson.id,
        question,
        settings.defaultModel
      );
      setSelectedLesson((prev) =>
        prev ? { ...prev, followups: [...prev.followups, userMsg, assistantMsg] } : prev
      );
      await refreshLessons();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not answer follow-up question.');
    } finally {
      setIsAskingFollowUp(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (!selectedLesson) return;
    const isFav = await window.clarityApi.toggleFavorite(selectedLesson.id);
    setSelectedLesson((prev) => (prev ? { ...prev, isFavorite: isFav } : prev));
    await refreshLessons();
  };

  const handleDeleteLesson = async () => {
    if (!selectedLesson) return;
    await window.clarityApi.deleteLesson(selectedLesson.id);
    setSelectedLesson(null);
    await refreshLessons();
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      <TitleBar
        themeMode={settings.theme}
        onChangeTheme={handleChangeTheme}
        connection={connection}
        onOpenSettings={() => setShowSettings(true)}
        onRecheckConnection={checkConnection}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          lessons={lessons}
          selectedId={selectedLesson?.id ?? null}
          search={search}
          onlyFavorites={onlyFavorites}
          dbStats={dbStats}
          onSearchChange={setSearch}
          onToggleFavoritesFilter={() => setOnlyFavorites((v) => !v)}
          onSelectLesson={handleSelectLesson}
          onNewLesson={() => {
            setSelectedLesson(null);
            setError(null);
          }}
          onOpenSettings={() => setShowSettings(true)}
        />

        <main className="flex-1 min-w-0 h-full overflow-hidden">
          {selectedLesson ? (
            <LessonView
              lesson={selectedLesson}
              resolvedTheme={resolvedTheme}
              defaultModel={settings.defaultModel}
              connection={connection}
              isAddingPart={isAddingPart}
              isAddingDiagram={isAddingDiagram}
              isAskingFollowUp={isAskingFollowUp}
              progress={progress}
              error={error}
              onToggleFavorite={handleToggleFavorite}
              onDelete={handleDeleteLesson}
              onExportMarkdown={() => window.clarityApi.exportLessonMarkdown(selectedLesson.id)}
              onAppendPart={handleAppendPart}
              onGenerateExtraDiagram={handleGenerateExtraDiagram}
              onAskFollowUp={handleAskFollowUp}
            />
          ) : (
            <InputStudio
              defaultModel={settings.defaultModel}
              defaultReadingLevel={settings.defaultReadingLevel}
              defaultDiagramType={settings.defaultDiagramType}
              connection={connection}
              isGenerating={isGenerating}
              progress={progress}
              error={error}
              onGenerate={handleGenerateLesson}
            />
          )}
        </main>
      </div>

      {showSettings && (
        <SettingsModal
          settings={settings}
          dbStats={dbStats}
          connection={connection}
          onClose={() => setShowSettings(false)}
          onSaveSettings={handleSaveSettings}
          onRecheckConnection={checkConnection}
          onOpenDbFolder={() => window.clarityApi.openDbFolder()}
          onExportBackup={() => window.clarityApi.exportDbBackup()}
        />
      )}
    </div>
  );
}
