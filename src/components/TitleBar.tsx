import React from 'react';
import { Monitor, Moon, Sun, SlidersHorizontal } from 'lucide-react';
import { HeliumConnectionStatus } from '../types';

interface TitleBarProps {
  themeMode: 'system' | 'light' | 'dark';
  onChangeTheme: (mode: 'system' | 'light' | 'dark') => void;
  connection: HeliumConnectionStatus | null;
  onOpenSettings: () => void;
  onRecheckConnection: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  themeMode,
  onChangeTheme,
  connection,
  onOpenSettings,
  onRecheckConnection,
}) => {
  return (
    <header className="titlebar-drag h-[46px] shrink-0 flex items-center justify-between px-4 border-b border-vox-ink/15 dark:border-[#2b2a26] bg-vox-paper dark:bg-vox-obsidian select-none">
      {/* Vox-style Editorial Masthead */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="px-1.5 py-0.5 bg-vox-yellow dark:bg-vox-yellowDark text-vox-ink font-serif font-extrabold italic text-sm leading-none border border-vox-ink shadow-editorialSm dark:shadow-none tracking-tight">
            Vox·CL
          </div>
          <span className="font-serif font-bold text-[15px] tracking-tight text-vox-ink dark:text-vox-bone">
            ClarityLearn
          </span>
        </div>
        <span className="hidden sm:inline-block h-3.5 w-px bg-vox-ink/20 dark:bg-vox-bone/20" />
        <span className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-[0.14em] text-vox-muted dark:text-[#9c988c]">
          Explainer &amp; Diagram Desk
        </span>
      </div>

      {/* Right controls (leave room for Windows native min/max/close overlay ~136px) */}
      <div className="titlebar-no-drag flex items-center gap-2 mr-[138px]">
        {/* Connection status pill */}
        <button
          onClick={onRecheckConnection}
          title={
            connection?.connected
              ? `Active engines: ${[
                  connection.providers?.geminiHelium ? 'Gemini Helium' : null,
                  connection.providers?.codexGateway ? 'Codex Gateway' : null,
                  connection.providers?.claudeGateway ? 'Claude Gateway' : null,
                ]
                  .filter(Boolean)
                  .join(', ')}`
              : connection?.error || 'Checking local AI engines...'
          }
          className={`flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-wider px-2.5 py-1 border transition-colors ${
            connection?.connected
              ? 'bg-vox-paperCard dark:bg-vox-studio border-vox-ink/20 dark:border-[#34332e] text-vox-ink dark:text-vox-bone hover:border-vox-ink dark:hover:border-vox-yellowDark'
              : 'bg-vox-vermilion/10 border-vox-vermilion/40 text-vox-vermilion hover:bg-vox-vermilion/15'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              connection?.connected ? 'bg-vox-teal dark:bg-vox-tealBright' : 'bg-vox-vermilion'
            }`}
          />
          <span>
            {connection?.connected
              ? `${
                  [
                    connection.providers?.geminiHelium,
                    connection.providers?.codexGateway,
                    connection.providers?.claudeGateway,
                  ].filter(Boolean).length
                } ENGINES // LIVE`
              : connection
                ? 'CHECK AUTH'
                : 'SYNCING'}
          </span>
        </button>

        {/* 3-way Editorial Theme Switcher */}
        <div className="flex items-center border border-vox-ink/20 dark:border-[#34332e] bg-vox-paperAlt/80 dark:bg-vox-studio p-0.5">
          {(
            [
              { id: 'system', icon: Monitor, label: 'System theme' },
              { id: 'light', icon: Sun, label: 'Paper Light' },
              { id: 'dark', icon: Moon, label: 'Studio Dark' },
            ] as const
          ).map(({ id, icon: Icon, label }) => {
            const active = themeMode === id;
            return (
              <button
                key={id}
                onClick={() => onChangeTheme(id)}
                title={label}
                className={`p-1.5 transition-colors ${
                  active
                    ? 'bg-vox-ink text-vox-yellow dark:bg-vox-yellowDark dark:text-vox-ink'
                    : 'text-vox-muted dark:text-[#9c988c] hover:text-vox-ink dark:hover:text-vox-bone'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
        </div>

        {/* Settings */}
        <button
          onClick={onOpenSettings}
          title="Desk Settings & SQLite Archive"
          className="p-1.5 border border-vox-ink/20 dark:border-[#34332e] bg-vox-paperCard dark:bg-vox-studio text-vox-ink dark:text-vox-bone hover:bg-vox-yellow dark:hover:bg-vox-yellowDark hover:text-vox-ink dark:hover:text-vox-ink transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
