import React from 'react';
import { Plus, Search, Bookmark, Database, ArrowUpRight } from 'lucide-react';
import { DbStats, LessonSummaryItem } from '../types';

interface SidebarProps {
  lessons: LessonSummaryItem[];
  selectedId: string | null;
  search: string;
  onlyFavorites: boolean;
  dbStats: DbStats | null;
  onSearchChange: (value: string) => void;
  onToggleFavoritesFilter: () => void;
  onSelectLesson: (id: string) => void;
  onNewLesson: () => void;
  onOpenSettings: () => void;
}

function formatEditorialDate(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'NOW';
  if (mins < 60) return `${mins}M AGO`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}H AGO`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }).toUpperCase();
}

export const Sidebar: React.FC<SidebarProps> = ({
  lessons,
  selectedId,
  search,
  onlyFavorites,
  dbStats,
  onSearchChange,
  onToggleFavoritesFilter,
  onSelectLesson,
  onNewLesson,
  onOpenSettings,
}) => {
  return (
    <aside className="w-[300px] shrink-0 h-full flex flex-col border-r border-vox-ink/15 dark:border-[#2b2a26] bg-vox-paperAlt/55 dark:bg-[#121210]">
      {/* Top Action Desk */}
      <div className="p-4 space-y-3 border-b border-vox-ink/10 dark:border-[#2b2a26]">
        <button
          onClick={onNewLesson}
          className="vox-btn-primary w-full flex items-center justify-between py-2.5 px-3.5 font-mono text-xs font-semibold uppercase tracking-wider"
        >
          <span className="flex items-center gap-2">
            <Plus className="w-4 h-4 stroke-[2.5]" />
            New Explainer
          </span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>

        {/* Search + Saved Filter */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-vox-muted dark:text-[#8c887d] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search archive..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-vox-paperCard dark:bg-vox-studio border border-vox-ink/20 dark:border-[#302f2a] text-vox-ink dark:text-vox-bone placeholder:text-vox-muted/70 focus:outline-none focus:border-vox-ink dark:focus:border-vox-yellowDark"
            />
          </div>
          <button
            onClick={onToggleFavoritesFilter}
            title={onlyFavorites ? 'Show all explainers' : 'Saved bookmarks only'}
            className={`p-1.5 border transition-colors ${
              onlyFavorites
                ? 'bg-vox-ink text-vox-yellow border-vox-ink dark:bg-vox-yellowDark dark:text-vox-ink dark:border-vox-yellowDark'
                : 'bg-vox-paperCard dark:bg-vox-studio border-vox-ink/20 dark:border-[#302f2a] text-vox-muted hover:text-vox-ink dark:hover:text-vox-bone'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Section Kicker */}
      <div className="px-4 py-2 flex items-center justify-between border-b border-vox-ink/10 dark:border-[#242320]">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-vox-muted dark:text-[#8c887d]">
          {onlyFavorites ? 'Bookmarked Issues' : 'Explainer Archive'}
        </span>
        <span className="font-mono text-[10px] text-vox-muted dark:text-[#8c887d]">
          {String(lessons.length).padStart(2, '0')}
        </span>
      </div>

      {/* Issue List */}
      <div className="flex-1 overflow-y-auto divide-y divide-vox-ink/10 dark:divide-[#242320]">
        {lessons.length === 0 ? (
          <div className="px-5 py-14 text-left space-y-2">
            <div className="inline-block px-2 py-0.5 bg-vox-yellow dark:bg-vox-yellowDark text-vox-ink font-mono text-[10px] font-semibold uppercase tracking-widest">
              Issue 00
            </div>
            <p className="font-serif text-base font-bold text-vox-ink dark:text-vox-bone">
              {search || onlyFavorites ? 'No matching explainers.' : 'Your desk is clean.'}
            </p>
            <p className="text-xs text-vox-muted dark:text-[#9c988c] leading-relaxed">
              {search || onlyFavorites
                ? 'Clear your search query or bookmark filter to see all saved explainers.'
                : 'Paste any long article, doc, or chapter to publish your first visual explainer.'}
            </p>
          </div>
        ) : (
          lessons.map((item, index) => {
            const active = item.id === selectedId;
            const issueNum = String(lessons.length - index).padStart(2, '0');
            return (
              <button
                key={item.id}
                onClick={() => onSelectLesson(item.id)}
                className={`w-full text-left px-4 py-3.5 transition-colors relative group ${
                  active
                    ? 'bg-vox-paperCard dark:bg-vox-studio'
                    : 'hover:bg-vox-paperCard/70 dark:hover:bg-vox-studio/60'
                }`}
              >
                {/* Signature Vox Yellow active left bar */}
                {active && (
                  <span className="absolute left-0 top-0 bottom-0 w-1 bg-vox-ink dark:bg-vox-yellowDark" />
                )}

                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className={`font-mono text-[10px] font-semibold tracking-wider px-1.5 py-0.5 ${
                      active
                        ? 'bg-vox-yellow text-vox-ink dark:bg-vox-yellowDark dark:text-vox-ink'
                        : 'text-vox-muted dark:text-[#8c887d]'
                    }`}
                  >
                    NO. {issueNum}
                  </span>
                  <div className="flex items-center gap-1.5 font-mono text-[10px] text-vox-muted dark:text-[#8c887d]">
                    {item.isFavorite && (
                      <Bookmark className="w-3 h-3 text-vox-ink dark:text-vox-yellowDark fill-current" />
                    )}
                    <span>{formatEditorialDate(item.createdAt)}</span>
                  </div>
                </div>

                <h3
                  dir="auto"
                  className="font-serif text-[14.5px] font-bold leading-snug text-vox-ink dark:text-vox-bone line-clamp-2"
                >
                  {item.title}
                </h3>
                <p
                  dir="auto"
                  className="text-[11.5px] text-vox-muted dark:text-[#9c988c] line-clamp-2 mt-1 leading-relaxed"
                >
                  {item.tldr}
                </p>

                <div className="flex items-center gap-2.5 mt-2 font-mono text-[10px] uppercase tracking-wider text-vox-muted dark:text-[#7c786e]">
                  {item.partCount > 1 && (
                    <>
                      <span className="text-vox-teal dark:text-vox-tealBright font-bold">
                        {item.partCount} PARTS
                      </span>
                      <span>·</span>
                    </>
                  )}
                  <span>{item.diagramCount} FIG</span>
                  <span>·</span>
                  <span>{item.wordCount} WORDS</span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* SQLite Footer */}
      <button
        onClick={onOpenSettings}
        className="px-4 py-3 border-t border-vox-ink/15 dark:border-[#2b2a26] bg-vox-paper dark:bg-vox-obsidian flex items-center justify-between font-mono text-[10.5px] text-vox-muted dark:text-[#9c988c] hover:text-vox-ink dark:hover:text-vox-yellowDark transition-colors"
      >
        <span className="flex items-center gap-2 font-semibold uppercase tracking-wider text-vox-ink dark:text-vox-bone">
          <Database className="w-3.5 h-3.5 text-vox-teal dark:text-vox-tealBright" />
          SQLite DB
        </span>
        <span>
          {dbStats ? `${dbStats.lessonCount} ISSUES · ${dbStats.diagramCount} FIGS` : 'READY'}
        </span>
      </button>
    </aside>
  );
};
