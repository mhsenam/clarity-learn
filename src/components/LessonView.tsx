import React, { useState, useEffect } from 'react';
import {
  Bookmark,
  Trash2,
  Download,
  CheckCircle2,
  XCircle,
  Plus,
  X,
  ClipboardPaste,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  DiagramType,
  HeliumConnectionStatus,
  LessonRecord,
  ProgressPayload,
} from '../types';
import { DiagramCanvas } from './DiagramCanvas';
import { FollowUpChat } from './FollowUpChat';
import { MarkdownView } from './MarkdownView';

interface LessonViewProps {
  lesson: LessonRecord;
  resolvedTheme: 'dark' | 'light';
  defaultModel: string;
  connection: HeliumConnectionStatus | null;
  isAddingPart: boolean;
  isAddingDiagram: boolean;
  isAskingFollowUp: boolean;
  progress: ProgressPayload | null;
  error: string | null;
  onToggleFavorite: () => void;
  onDelete: () => void;
  onExportMarkdown: () => void;
  onAppendPart: (req: {
    text: string;
    readingLevel: 'eli5' | 'everyday' | 'visual_deep';
    diagramType: 'auto' | DiagramType;
    modelId: string;
    customFocus?: string;
  }) => Promise<boolean>;
  onGenerateExtraDiagram: (type: DiagramType) => void;
  onAskFollowUp: (question: string) => void;
}

type TabId = 'explain' | 'diagram' | 'summary' | 'quiz' | 'chat' | 'source';

export const LessonView: React.FC<LessonViewProps> = ({
  lesson,
  resolvedTheme,
  defaultModel,
  connection,
  isAddingPart,
  isAddingDiagram,
  isAskingFollowUp,
  progress,
  error,
  onToggleFavorite,
  onDelete,
  onExportMarkdown,
  onAppendPart,
  onGenerateExtraDiagram,
  onAskFollowUp,
}) => {
  const [tab, setTab] = useState<TabId>('explain');
  const [activePartIndex, setActivePartIndex] = useState(0); // 0 = Part 1, 1 = additions[0], etc.
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Inline "Add Text to Thread" composer state
  const [showAddComposer, setShowAddComposer] = useState(false);
  const [addText, setAddText] = useState('');
  const [addReadingLevel, setAddReadingLevel] = useState<'eli5' | 'everyday' | 'visual_deep'>(
    lesson.readingLevel || 'eli5'
  );
  const [addDiagramType, setAddDiagramType] = useState<'auto' | DiagramType>('auto');
  const [addModelId, setAddModelId] = useState(defaultModel);
  const [addFocus, setAddFocus] = useState('');

  useEffect(() => {
    setAddModelId(defaultModel);
  }, [defaultModel]);

  // Reset part index when switching to a different lesson
  useEffect(() => {
    setActivePartIndex(0);
    setShowAddComposer(false);
    setAddText('');
    setAddFocus('');
  }, [lesson.id]);

  // Unified parts array (Part 1 + additions)
  const parts = [
    {
      partNumber: 1,
      title: lesson.title,
      tldr: lesson.tldr,
      originalText: lesson.originalText,
      modelId: lesson.modelId,
      simpleExplanation: lesson.simpleExplanation,
      summaryPoints: lesson.summaryPoints,
      keyTakeaways: lesson.keyTakeaways,
      glossary: lesson.glossary,
      quiz: lesson.quiz,
      wordCount: lesson.wordCount,
    },
    ...(lesson.additions || []).map((a) => ({
      partNumber: a.partNumber,
      title: a.title,
      tldr: a.tldr,
      originalText: a.originalText,
      modelId: a.modelId,
      simpleExplanation: a.simpleExplanation,
      summaryPoints: a.summaryPoints,
      keyTakeaways: a.keyTakeaways,
      glossary: a.glossary,
      quiz: a.quiz,
      wordCount: a.wordCount,
    })),
  ];

  const activePart = parts[activePartIndex] || parts[0];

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

  const handlePasteToComposer = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setAddText(clip);
    } catch {
      // Ignore clipboard block
    }
  };

  const handleSubmitAddition = async () => {
    if (!addText.trim() || isAddingPart) return;
    const ok = await onAppendPart({
      text: addText.trim(),
      readingLevel: addReadingLevel,
      diagramType: addDiagramType,
      modelId: addModelId,
      customFocus: addFocus.trim() || undefined,
    });
    if (ok) {
      setAddText('');
      setAddFocus('');
      setShowAddComposer(false);
      setActivePartIndex(parts.length); // Jump straight to the newly added part!
      setTab('explain');
    }
  };

  const tabs: Array<{ id: TabId; num: string; label: string; badge?: number }> = [
    { id: 'explain', num: '01', label: 'Explainer' },
    { id: 'diagram', num: '02', label: 'Diagrams', badge: lesson.diagrams.length },
    { id: 'summary', num: '03', label: 'Brief & Glossary' },
    { id: 'quiz', num: '04', label: 'Quick Check', badge: activePart.quiz.length || undefined },
    {
      id: 'chat',
      num: '05',
      label: 'Ask Desk',
      badge: lesson.followups.length ? Math.ceil(lesson.followups.length / 2) : undefined,
    },
    { id: 'source', num: '06', label: 'Source' },
  ];

  return (
    <div className="h-full flex flex-col bg-vox-paper dark:bg-vox-obsidian">
      <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-6 md:px-10 py-8 space-y-6">
        {/* Vox Explainer Feature Cover */}
        <header className="space-y-5">
          {/* Kicker + Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-vox-ink/15 dark:border-[#2b2a26]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 bg-vox-yellow dark:bg-vox-yellowDark text-vox-ink font-mono text-[10.5px] font-bold uppercase tracking-[0.16em]">
                {parts.length > 1 ? `Thread · ${parts.length} Parts` : 'Explainer'}
              </span>
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-vox-muted dark:text-[#9c988c]">
                {activePart.modelId}
              </span>
              <span className="text-vox-muted/40">·</span>
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-vox-muted dark:text-[#9c988c]">
                {lesson.wordCount.toLocaleString()} total words
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {/* Primary "Add Text to This Thread" CTA */}
              <button
                onClick={() => setShowAddComposer((v) => !v)}
                className="vox-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider"
              >
                {showAddComposer ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 stroke-[2.5]" />}
                <span>{showAddComposer ? 'Close Composer' : 'Add Text Here'}</span>
              </button>

              <button
                onClick={onToggleFavorite}
                title={lesson.isFavorite ? 'Remove bookmark' : 'Bookmark issue'}
                className={`p-2 border transition-colors ${
                  lesson.isFavorite
                    ? 'bg-vox-ink text-vox-yellow border-vox-ink dark:bg-vox-yellowDark dark:text-vox-ink dark:border-vox-yellowDark'
                    : 'bg-vox-paperCard dark:bg-vox-studio border-vox-ink/20 dark:border-[#34332e] text-vox-ink dark:text-vox-bone hover:border-vox-ink'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${lesson.isFavorite ? 'fill-current' : ''}`} />
              </button>
              <button
                onClick={onExportMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-vox-ink/20 dark:border-[#34332e] bg-vox-paperCard dark:bg-vox-studio font-mono text-[10.5px] font-semibold uppercase tracking-wider text-vox-ink dark:text-vox-bone hover:bg-vox-yellow dark:hover:bg-vox-yellowDark hover:text-vox-ink dark:hover:text-vox-ink hover:border-vox-ink dark:hover:border-vox-yellowDark transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export .md
              </button>
              {confirmDelete ? (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setConfirmDelete(false);
                      onDelete();
                    }}
                    className="px-2.5 py-2 bg-vox-vermilion text-white font-mono text-[10.5px] font-bold uppercase tracking-wider"
                  >
                    Delete
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-2 font-mono text-[10.5px] uppercase text-vox-muted hover:text-vox-ink dark:hover:text-vox-bone"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmDelete(true)}
                  title="Delete thread"
                  className="p-2 border border-vox-ink/20 dark:border-[#34332e] bg-vox-paperCard dark:bg-vox-studio text-vox-muted hover:text-vox-vermilion hover:border-vox-vermilion transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Inline "Add Text to Current Thread" Drawer */}
          {showAddComposer && (
            <div className="border-2 border-vox-ink dark:border-vox-yellowDark bg-vox-paperCard dark:bg-vox-studio shadow-editorial dark:shadow-none overflow-hidden">
              <div className="px-4 py-2.5 border-b border-vox-ink/15 dark:border-[#2b2a26] bg-vox-yellow/25 dark:bg-vox-yellowDark/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 bg-vox-ink text-vox-yellow dark:bg-vox-yellowDark dark:text-vox-ink font-mono text-[10px] font-bold uppercase tracking-widest">
                    PART {String(parts.length + 1).padStart(2, '0')}
                  </span>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-vox-ink dark:text-vox-bone">
                    Add New Text Into This Thread
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handlePasteToComposer}
                  className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider px-2.5 py-1 border border-vox-ink/25 dark:border-[#3a3933] bg-vox-paperCard dark:bg-vox-obsidian text-vox-ink dark:text-vox-bone hover:bg-vox-yellow dark:hover:bg-vox-yellowDark hover:text-vox-ink dark:hover:text-vox-ink transition-colors"
                >
                  <ClipboardPaste className="w-3 h-3" />
                  Paste Clipboard
                </button>
              </div>

              <textarea
                dir="auto"
                value={addText}
                onChange={(e) => setAddText(e.target.value)}
                disabled={isAddingPart}
                rows={5}
                placeholder="Paste the next section, article, or follow-up text here — ClarityLearn will explain it simply in context of this thread and add a new diagram..."
                className="w-full p-4 bg-transparent text-sm leading-relaxed text-vox-ink dark:text-vox-bone placeholder:text-vox-muted/60 focus:outline-none resize-y"
              />

              <div className="px-4 py-2 border-t border-vox-ink/10 dark:border-[#2b2a26] bg-vox-paper/60 dark:bg-vox-obsidian/60 flex items-center gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-vox-muted shrink-0">
                  Angle //
                </span>
                <input
                  dir="auto"
                  type="text"
                  value={addFocus}
                  onChange={(e) => setAddFocus(e.target.value)}
                  disabled={isAddingPart}
                  placeholder="Optional focus (e.g. 'How does this connect to Part 1?')"
                  className="w-full bg-transparent text-xs text-vox-ink dark:text-vox-bone placeholder:text-vox-muted/60 focus:outline-none"
                />
              </div>

              <div className="p-3 border-t border-vox-ink/15 dark:border-[#2b2a26] bg-vox-paperAlt/50 dark:bg-[#1b1a17] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={addReadingLevel}
                    onChange={(e) =>
                      setAddReadingLevel(e.target.value as 'eli5' | 'everyday' | 'visual_deep')
                    }
                    className="px-2.5 py-1.5 font-mono text-[11px] bg-vox-paperCard dark:bg-vox-obsidian border border-vox-ink/25 dark:border-[#34332e] text-vox-ink dark:text-vox-bone"
                  >
                    <option value="eli5">Super Simple (ELI5)</option>
                    <option value="everyday">Clear &amp; Everyday</option>
                    <option value="visual_deep">First Principles</option>
                  </select>

                  <select
                    value={addDiagramType}
                    onChange={(e) => setAddDiagramType(e.target.value as 'auto' | DiagramType)}
                    className="px-2.5 py-1.5 font-mono text-[11px] bg-vox-paperCard dark:bg-vox-obsidian border border-vox-ink/25 dark:border-[#34332e] text-vox-ink dark:text-vox-bone"
                  >
                    <option value="auto">Diagram: Auto</option>
                    <option value="flowchart">Diagram: Flowchart</option>
                    <option value="mindmap">Diagram: Mind Map</option>
                    <option value="sequence">Diagram: Sequence</option>
                    <option value="timeline">Diagram: Timeline</option>
                  </select>

                  <select
                    value={addModelId}
                    onChange={(e) => setAddModelId(e.target.value)}
                    className="px-2.5 py-1.5 font-mono text-[11px] bg-vox-paperCard dark:bg-vox-obsidian border border-vox-ink/25 dark:border-[#34332e] text-vox-ink dark:text-vox-bone"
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

                <button
                  type="button"
                  disabled={!addText.trim() || isAddingPart}
                  onClick={handleSubmitAddition}
                  className="vox-btn-primary inline-flex items-center gap-2 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider disabled:opacity-40"
                >
                  {isAddingPart ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Adding Part...</span>
                    </>
                  ) : (
                    <>
                      <span>Add to Thread</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </>
                  )}
                </button>
              </div>

              {isAddingPart && (
                <div className="px-4 py-2.5 border-t border-vox-ink/15 dark:border-[#2b2a26] bg-vox-yellow/15 dark:bg-vox-yellowDark/10 font-mono text-[11px] text-vox-ink dark:text-vox-yellowDark flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span className="truncate">
                    {progress?.phase || 'Explaining and connecting new text to this thread...'}
                  </span>
                </div>
              )}

              {error && (
                <div className="px-4 py-2.5 border-t border-vox-vermilion bg-vox-vermilion/10 text-vox-vermilion text-xs flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          )}

          {/* Thread Part Switcher (shown whenever thread has 2+ texts) */}
          {parts.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {parts.map((p, idx) => {
                const active = idx === activePartIndex;
                return (
                  <button
                    key={p.partNumber}
                    onClick={() => setActivePartIndex(idx)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 border text-left transition-colors ${
                      active
                        ? 'bg-vox-ink text-vox-yellow border-vox-ink dark:bg-vox-yellowDark dark:text-vox-ink dark:border-vox-yellowDark'
                        : 'bg-vox-paperCard dark:bg-vox-studio border-vox-ink/20 dark:border-[#34332e] text-vox-ink dark:text-vox-bone hover:border-vox-ink dark:hover:border-vox-yellowDark'
                    }`}
                  >
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest">
                      PT.{String(p.partNumber).padStart(2, '0')}
                    </span>
                    <span className="text-xs font-semibold max-w-[180px] truncate">{p.title}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Headline + Tags */}
          <div dir="auto" className="space-y-3">
            <h1 className="font-serif text-3xl md:text-[40px] font-bold tracking-tight leading-[1.12] text-vox-ink dark:text-vox-bone">
              {activePart.title}
            </h1>
            {lesson.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {lesson.tags.map((tag) => (
                  <span
                    key={tag}
                    className="font-mono text-[10.5px] uppercase tracking-wider px-2 py-0.5 border border-vox-ink/15 dark:border-[#302f2a] text-vox-muted dark:text-[#9c988c]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Vox Signature "The Big Idea" Pull-Out Box */}
          <div
            dir="auto"
            className="p-5 border-2 border-vox-ink dark:border-[#3a3933] border-t-[6px] border-t-vox-yellow dark:border-t-vox-yellowDark bg-vox-paperCard dark:bg-vox-studio shadow-editorial dark:shadow-none"
          >
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.18em] text-vox-teal dark:text-vox-tealBright mb-1.5">
              {parts.length > 1
                ? `Part ${String(activePart.partNumber).padStart(2, '0')} · The Big Idea (TL;DR)`
                : 'The Big Idea (TL;DR)'}
            </div>
            <p className="font-serif text-lg md:text-[19px] font-semibold leading-snug text-vox-ink dark:text-vox-bone">
              {activePart.tldr}
            </p>
          </div>
        </header>

        {/* Architectural Section Tabs */}
        <nav className="flex items-center gap-1 overflow-x-auto border-b-2 border-vox-ink/15 dark:border-[#2b2a26]">
          {tabs.map(({ id, num, label, badge }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-2 px-4 py-3 font-mono text-[11px] font-bold uppercase tracking-wider whitespace-nowrap border-b-[3px] -mb-[2px] transition-colors ${
                  active
                    ? 'border-vox-ink dark:border-vox-yellowDark text-vox-ink dark:text-vox-yellowDark bg-vox-yellow/25 dark:bg-vox-yellowDark/10'
                    : 'border-transparent text-vox-muted dark:text-[#9c988c] hover:text-vox-ink dark:hover:text-vox-bone'
                }`}
              >
                <span className="opacity-55">{num}</span>
                <span>{label}</span>
                {badge !== undefined && badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 text-[9.5px] ${
                      active
                        ? 'bg-vox-ink text-vox-yellow dark:bg-vox-yellowDark dark:text-vox-ink'
                        : 'bg-vox-paperAlt dark:bg-[#252420] text-vox-muted dark:text-[#a8a498]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* TAB 01: Simple Explanation (Vox Card Stack) */}
        {tab === 'explain' && (
          <div className="space-y-6">
            {activePart.simpleExplanation.intro && (
              <div
                dir="auto"
                className="p-6 border-l-4 border-vox-ink dark:border-vox-yellowDark bg-vox-paperCard dark:bg-vox-studio text-base md:text-[17px] leading-[1.75] text-vox-ink dark:text-vox-bone"
              >
                <MarkdownView content={activePart.simpleExplanation.intro} />
              </div>
            )}

            <div className="space-y-4">
              {activePart.simpleExplanation.sections.map((sec, idx) => (
                <article
                  key={idx}
                  dir="auto"
                  className="p-6 border border-vox-ink/20 dark:border-[#302f2a] bg-vox-paperCard dark:bg-vox-studio space-y-3.5"
                >
                  <div className="flex items-baseline gap-3">
                    <span className="px-2 py-0.5 bg-vox-yellow dark:bg-vox-yellowDark text-vox-ink font-mono text-xs font-bold shrink-0">
                      CARD {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h3 className="font-serif text-xl font-bold text-vox-ink dark:text-vox-bone leading-snug">
                      {sec.heading}
                    </h3>
                  </div>

                  <div className="text-[15px] leading-[1.8] text-vox-ink/90 dark:text-vox-bone/90">
                    <MarkdownView content={sec.body} />
                  </div>

                  {sec.analogy && (
                    <div className="p-4 bg-vox-yellow/20 dark:bg-vox-yellowDark/10 border-l-4 border-vox-ink dark:border-vox-yellowDark text-[13.5px] leading-relaxed text-vox-ink dark:text-vox-bone">
                      <span className="font-mono text-[10.5px] font-bold uppercase tracking-widest block mb-1 text-vox-ink dark:text-vox-yellowDark">
                        Think Of It Like →
                      </span>
                      <MarkdownView content={sec.analogy} />
                    </div>
                  )}
                </article>
              ))}
            </div>

            {activePart.simpleExplanation.steps.length > 0 && (
              <div
                dir="auto"
                className="p-6 border-2 border-vox-ink dark:border-[#34332e] bg-vox-paperCard dark:bg-vox-studio space-y-4"
              >
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-vox-teal dark:text-vox-tealBright">
                  How It Unfolds · Step by Step
                </div>
                <ol className="divide-y divide-vox-ink/10 dark:divide-[#2b2a26]">
                  {activePart.simpleExplanation.steps.map((step, i) => (
                    <li key={i} className="py-3 first:pt-0 last:pb-0 flex items-start gap-4">
                      <span className="font-serif text-2xl font-bold text-vox-ink dark:text-vox-yellowDark leading-none w-8 shrink-0">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="text-[14.5px] leading-relaxed text-vox-ink dark:text-vox-bone">
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {activePart.simpleExplanation.realWorldExample && (
              <div
                dir="auto"
                className="p-6 border border-vox-teal/40 dark:border-vox-tealBright/30 bg-vox-teal/[0.06] dark:bg-vox-tealBright/[0.06] space-y-2"
              >
                <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-vox-teal dark:text-vox-tealBright">
                  In The Real World
                </div>
                <p className="text-[15px] leading-[1.75] text-vox-ink dark:text-vox-bone">
                  {activePart.simpleExplanation.realWorldExample}
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 02: Interactive Diagrams */}
        {tab === 'diagram' && (
          <DiagramCanvas
            diagrams={lesson.diagrams}
            resolvedTheme={resolvedTheme}
            isAddingDiagram={isAddingDiagram}
            onGenerateExtraDiagram={onGenerateExtraDiagram}
          />
        )}

        {/* TAB 03: Brief & Glossary */}
        {tab === 'summary' && (
          <div className="space-y-6">
            <div
              dir="auto"
              className="p-6 border-2 border-vox-ink dark:border-[#34332e] bg-vox-paperCard dark:bg-vox-studio space-y-4"
            >
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-vox-ink dark:text-vox-yellowDark">
                Executive Brief
              </div>
              <ul className="space-y-3">
                {activePart.summaryPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-3 text-[15px] text-vox-ink dark:text-vox-bone">
                    <span className="w-2 h-2 bg-vox-yellow dark:bg-vox-yellowDark border border-vox-ink dark:border-vox-yellowDark mt-2 shrink-0" />
                    <span className="leading-relaxed">{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {activePart.keyTakeaways.length > 0 && (
              <div dir="auto" className="space-y-3">
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-vox-muted dark:text-[#9c988c]">
                  Three Things To Remember
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {activePart.keyTakeaways.map((tk, i) => (
                    <div
                      key={i}
                      className="p-5 border border-vox-ink/20 dark:border-[#34332e] border-t-4 border-t-vox-ink dark:border-t-vox-yellowDark bg-vox-paperCard dark:bg-vox-studio space-y-2"
                    >
                      <div className="font-serif text-2xl font-bold text-vox-teal dark:text-vox-tealBright">
                        0{i + 1}
                      </div>
                      <p className="text-sm leading-relaxed text-vox-ink dark:text-vox-bone">{tk}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activePart.glossary.length > 0 && (
              <div
                dir="auto"
                className="p-6 border border-vox-ink/20 dark:border-[#302f2a] bg-vox-paperCard dark:bg-vox-studio space-y-4"
              >
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-vox-muted dark:text-[#9c988c]">
                  Plain-English Glossary
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activePart.glossary.map((item, i) => (
                    <div
                      key={i}
                      className="p-4 bg-vox-paper dark:bg-vox-obsidian border border-vox-ink/15 dark:border-[#2b2a26]"
                    >
                      <div className="font-serif text-sm font-bold text-vox-ink dark:text-vox-yellowDark">
                        {item.term}
                      </div>
                      <p className="text-xs text-vox-muted dark:text-[#a8a498] mt-1.5 leading-relaxed">
                        {item.simpleMeaning}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 04: Quick Check */}
        {tab === 'quiz' && (
          <div className="space-y-4">
            {activePart.quiz.length === 0 ? (
              <div className="p-8 text-center border border-vox-ink/20 dark:border-[#302f2a] text-sm text-vox-muted">
                No check questions were generated for this part.
              </div>
            ) : (
              activePart.quiz.map((q, qIdx) => {
                const qKey = `${activePart.partNumber}-${qIdx}`;
                const chosen = quizAnswers[qKey];
                const answered = chosen !== undefined;
                const isCorrect = chosen === q.answerIndex;
                return (
                  <div
                    key={qKey}
                    dir="auto"
                    className="p-6 border border-vox-ink/20 dark:border-[#302f2a] bg-vox-paperCard dark:bg-vox-studio space-y-3.5"
                  >
                    <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-vox-muted">
                      Question {String(qIdx + 1).padStart(2, '0')}
                    </div>
                    <h4 className="font-serif text-lg font-bold text-vox-ink dark:text-vox-bone">
                      {q.question}
                    </h4>
                    <div className="space-y-2">
                      {q.options.map((opt, oIdx) => {
                        let style =
                          'border-vox-ink/20 dark:border-[#34332e] hover:border-vox-ink dark:hover:border-vox-yellowDark bg-vox-paper dark:bg-vox-obsidian text-vox-ink dark:text-vox-bone';
                        if (answered) {
                          if (oIdx === q.answerIndex) {
                            style =
                              'border-vox-teal dark:border-vox-tealBright bg-vox-teal/15 text-vox-ink dark:text-vox-bone font-semibold';
                          } else if (oIdx === chosen) {
                            style =
                              'border-vox-vermilion bg-vox-vermilion/10 text-vox-vermilion';
                          } else {
                            style = 'border-vox-ink/10 dark:border-[#252420] opacity-50';
                          }
                        }
                        return (
                          <button
                            key={oIdx}
                            onClick={() => setQuizAnswers((prev) => ({ ...prev, [qKey]: oIdx }))}
                            className={`w-full text-left px-4 py-3 border text-sm transition-colors flex items-center justify-between ${style}`}
                          >
                            <span>{opt}</span>
                            {answered && oIdx === q.answerIndex && (
                              <CheckCircle2 className="w-4 h-4 text-vox-teal dark:text-vox-tealBright shrink-0" />
                            )}
                            {answered && oIdx === chosen && oIdx !== q.answerIndex && (
                              <XCircle className="w-4 h-4 text-vox-vermilion shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <div className="p-3.5 border-l-4 border-vox-ink dark:border-vox-yellowDark bg-vox-paper dark:bg-vox-obsidian text-xs leading-relaxed text-vox-ink dark:text-vox-bone">
                        <strong className="font-mono uppercase mr-1.5">
                          {isCorrect ? 'Correct —' : 'Note —'}
                        </strong>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 05: Ask Desk */}
        {tab === 'chat' && (
          <FollowUpChat
            messages={lesson.followups}
            isAsking={isAskingFollowUp}
            onAsk={onAskFollowUp}
          />
        )}

        {/* TAB 06: Original Source */}
        {tab === 'source' && (
          <div
            dir="auto"
            className="p-6 border border-vox-ink/20 dark:border-[#302f2a] bg-vox-paperCard dark:bg-vox-studio text-sm leading-8 text-vox-ink/90 dark:text-vox-bone/90"
          >
            <MarkdownView content={activePart.originalText} />
          </div>
        )}
      </div>
      </div>

      {/* Persistent Bottom "Continue This Chat" Dock */}
      <div className="shrink-0 border-t-2 border-vox-ink dark:border-[#34332e] bg-vox-paperCard dark:bg-vox-studio px-6 py-3">
        <div className="max-w-5xl mx-auto flex items-center gap-2.5">
          <span className="hidden sm:inline-block px-2 py-1 bg-vox-yellow dark:bg-vox-yellowDark text-vox-ink font-mono text-[10px] font-bold uppercase tracking-widest shrink-0">
            PT.{String(parts.length + 1).padStart(2, '0')}
          </span>
          <input
            dir="auto"
            type="text"
            value={addText}
            onChange={(e) => setAddText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && addText.trim()) {
                e.preventDefault();
                handleSubmitAddition();
              }
            }}
            disabled={isAddingPart}
            placeholder="Paste or type your next text here to add it to this same chat..."
            className="flex-1 px-3.5 py-2 text-sm bg-vox-paper dark:bg-vox-obsidian border border-vox-ink/25 dark:border-[#34332e] text-vox-ink dark:text-vox-bone placeholder:text-vox-muted/70 focus:outline-none focus:border-vox-ink dark:focus:border-vox-yellowDark"
          />
          <button
            type="button"
            onClick={handlePasteToComposer}
            title="Paste from clipboard"
            className="p-2 border border-vox-ink/25 dark:border-[#34332e] bg-vox-paper dark:bg-vox-obsidian text-vox-ink dark:text-vox-bone hover:bg-vox-yellow dark:hover:bg-vox-yellowDark hover:text-vox-ink dark:hover:text-vox-ink transition-colors"
          >
            <ClipboardPaste className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowAddComposer((v) => !v)}
            className="px-3 py-2 border border-vox-ink/25 dark:border-[#34332e] bg-vox-paper dark:bg-vox-obsidian font-mono text-[10.5px] font-semibold uppercase tracking-wider text-vox-ink dark:text-vox-bone hover:border-vox-ink dark:hover:border-vox-yellowDark transition-colors"
          >
            {showAddComposer ? 'Hide Options' : 'Options'}
          </button>
          <button
            type="button"
            disabled={!addText.trim() || isAddingPart}
            onClick={handleSubmitAddition}
            className="vox-btn-primary inline-flex items-center gap-1.5 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider disabled:opacity-40 shrink-0"
          >
            {isAddingPart ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Adding...</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add to Chat</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
