import React, { useState } from 'react';
import {
  X,
  Database,
  FolderOpen,
  Download,
  RefreshCw,
  Monitor,
  Sun,
  Moon,
} from 'lucide-react';
import { AppSettings, DbStats, HeliumConnectionStatus } from '../types';

interface SettingsModalProps {
  settings: AppSettings;
  dbStats: DbStats | null;
  connection: HeliumConnectionStatus | null;
  onClose: () => void;
  onSaveSettings: (partial: Partial<AppSettings>) => void;
  onRecheckConnection: () => void;
  onOpenDbFolder: () => void;
  onExportBackup: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  dbStats,
  connection,
  onClose,
  onSaveSettings,
  onRecheckConnection,
  onOpenDbFolder,
  onExportBackup,
}) => {
  const [agyPath, setAgyPath] = useState(settings.agyPath);

  const models = connection?.availableHeliumModels?.length
    ? connection.availableHeliumModels
    : [
        { id: 'claude-gateway:claude-sonnet-5-6', label: 'Claude Sonnet 5.6', provider: 'claude-gateway' as const, providerLabel: 'Claude Gateway' },
        { id: 'gemini-helium-medium', label: 'Gemini Helium (Medium)', provider: 'gemini-helium' as const, providerLabel: 'Gemini Helium' },
      ];

  const groupedModels = models.reduce<Record<string, typeof models>>((acc, m) => {
    const group = m.providerLabel || 'Models';
    if (!acc[group]) acc[group] = [];
    acc[group].push(m);
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-lg border-2 border-vox-ink dark:border-[#3b3a34] bg-vox-paper dark:bg-vox-studio shadow-[6px_6px_0px_#111111] dark:shadow-[6px_6px_0px_#F5E626] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-vox-ink/15 dark:border-[#2b2a26] bg-vox-paperCard dark:bg-vox-obsidian">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-vox-muted dark:text-[#9c988c]">
              Desk Configuration
            </div>
            <h2 className="font-serif text-lg font-bold text-vox-ink dark:text-vox-bone">
              Settings &amp; SQLite Archive
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 border border-vox-ink/20 dark:border-[#34332e] text-vox-ink dark:text-vox-bone hover:bg-vox-yellow dark:hover:bg-vox-yellowDark hover:text-vox-ink dark:hover:text-vox-ink transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Theme */}
          <div className="space-y-2">
            <label className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-vox-muted dark:text-[#9c988c]">
              Edition Theme
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'system', label: 'System', icon: Monitor },
                  { id: 'light', label: 'Paper Light', icon: Sun },
                  { id: 'dark', label: 'Studio Dark', icon: Moon },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => onSaveSettings({ theme: id })}
                  className={`flex items-center justify-center gap-2 py-2.5 border font-mono text-xs font-medium transition-colors ${
                    settings.theme === id
                      ? 'bg-vox-ink text-vox-yellow border-vox-ink dark:bg-vox-yellowDark dark:text-vox-ink dark:border-vox-yellowDark'
                      : 'bg-vox-paperCard dark:bg-vox-obsidian border-vox-ink/20 dark:border-[#302f2a] text-vox-ink dark:text-vox-bone hover:border-vox-ink dark:hover:border-vox-yellowDark'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Default AI Model */}
          <div className="space-y-2">
            <label className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-vox-muted dark:text-[#9c988c]">
              Default AI Model Engine
            </label>
            <select
              value={settings.defaultModel}
              onChange={(e) => onSaveSettings({ defaultModel: e.target.value })}
              className="w-full px-3 py-2.5 text-xs font-mono bg-vox-paperCard dark:bg-vox-obsidian border border-vox-ink/25 dark:border-[#34332e] text-vox-ink dark:text-vox-bone focus:outline-none focus:border-vox-ink dark:focus:border-vox-yellowDark"
            >
              {Object.entries(groupedModels).map(([groupLabel, items]) => (
                <optgroup key={groupLabel} label={groupLabel}>
                  {items.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {/* Connected Gateways & Account */}
          <div className="p-4 border border-vox-ink/20 dark:border-[#302f2a] bg-vox-paperCard dark:bg-vox-obsidian space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-vox-ink dark:text-vox-bone">
                Detected Local Engines
              </div>
              <button
                onClick={onRecheckConnection}
                className="inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-wider text-vox-teal dark:text-vox-tealBright hover:underline"
              >
                <RefreshCw className="w-3 h-3" />
                Recheck
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Gemini Helium', active: Boolean(connection?.providers?.geminiHelium) },
                { label: 'Codex Gateway', active: Boolean(connection?.providers?.codexGateway) },
                { label: 'Claude Gateway', active: Boolean(connection?.providers?.claudeGateway) },
              ].map((p) => (
                <div
                  key={p.label}
                  className="p-2 border border-vox-ink/15 dark:border-[#2b2a26] bg-vox-paper dark:bg-vox-studio flex items-center gap-1.5"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      p.active ? 'bg-vox-teal dark:bg-vox-tealBright' : 'bg-vox-muted/40'
                    }`}
                  />
                  <span className="font-mono text-[10px] font-semibold truncate text-vox-ink dark:text-vox-bone">
                    {p.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-[10px] uppercase tracking-wider text-vox-muted dark:text-[#8c887d]">
                Custom agy.exe Path (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={agyPath}
                  onChange={(e) => setAgyPath(e.target.value)}
                  placeholder={connection?.agyPath || 'Auto-detected agy.exe'}
                  className="flex-1 px-3 py-1.5 text-xs font-mono bg-vox-paper dark:bg-vox-studio border border-vox-ink/20 dark:border-[#302f2a] text-vox-ink dark:text-vox-bone focus:outline-none"
                />
                <button
                  onClick={() => {
                    onSaveSettings({ agyPath: agyPath.trim() });
                    setTimeout(onRecheckConnection, 150);
                  }}
                  className="px-3.5 py-1.5 bg-vox-ink text-vox-yellow dark:bg-vox-yellowDark dark:text-vox-ink font-mono text-xs font-semibold uppercase tracking-wider"
                >
                  Save
                </button>
              </div>
            </div>
          </div>

          {/* SQLite Archive */}
          <div className="p-4 border border-vox-ink/20 dark:border-[#302f2a] bg-vox-paperCard dark:bg-vox-obsidian space-y-3">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-vox-ink dark:text-vox-bone">
              <Database className="w-3.5 h-3.5 text-vox-teal dark:text-vox-tealBright" />
              Local SQLite Database
            </div>
            {dbStats && (
              <>
                <div className="grid grid-cols-3 border border-vox-ink/15 dark:border-[#2b2a26] divide-x divide-vox-ink/15 dark:divide-[#2b2a26]">
                  <div className="p-2.5 text-center">
                    <div className="font-serif text-lg font-bold text-vox-ink dark:text-vox-bone">
                      {dbStats.lessonCount}
                    </div>
                    <div className="font-mono text-[9.5px] uppercase tracking-wider text-vox-muted">
                      Issues
                    </div>
                  </div>
                  <div className="p-2.5 text-center">
                    <div className="font-serif text-lg font-bold text-vox-ink dark:text-vox-bone">
                      {dbStats.diagramCount}
                    </div>
                    <div className="font-mono text-[9.5px] uppercase tracking-wider text-vox-muted">
                      Diagrams
                    </div>
                  </div>
                  <div className="p-2.5 text-center">
                    <div className="font-serif text-lg font-bold text-vox-ink dark:text-vox-bone">
                      {formatBytes(dbStats.sizeBytes)}
                    </div>
                    <div className="font-mono text-[9.5px] uppercase tracking-wider text-vox-muted">
                      Size
                    </div>
                  </div>
                </div>
                <div className="font-mono text-[10.5px] text-vox-muted dark:text-[#9c988c] break-all bg-vox-paper dark:bg-vox-studio p-2 border border-vox-ink/10 dark:border-[#2b2a26]">
                  {dbStats.dbPath}
                </div>
              </>
            )}
            <div className="flex items-center gap-2">
              <button
                onClick={onOpenDbFolder}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 border border-vox-ink/25 dark:border-[#34332e] bg-vox-paper dark:bg-vox-studio font-mono text-[11px] font-semibold uppercase tracking-wider text-vox-ink dark:text-vox-bone hover:border-vox-ink dark:hover:border-vox-yellowDark transition-colors"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Open Folder
              </button>
              <button
                onClick={onExportBackup}
                className="vox-btn-primary flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 font-mono text-[11px] font-semibold uppercase tracking-wider"
              >
                <Download className="w-3.5 h-3.5" />
                Backup .db
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
