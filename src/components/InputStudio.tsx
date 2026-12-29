import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  ArrowRight,
  GitBranch,
  Brain,
  Clock,
  ArrowRightLeft,
  Layers,
  Loader2,
  ClipboardPaste,
  AlertCircle,
} from 'lucide-react';
import { DiagramType, HeliumConnectionStatus, ProgressPayload } from '../types';

interface InputStudioProps {
  defaultModel: string;
  defaultReadingLevel: 'eli5' | 'everyday' | 'visual_deep';
  defaultDiagramType: 'auto' | DiagramType;
  connection: HeliumConnectionStatus | null;
  isGenerating: boolean;
  progress: ProgressPayload | null;
  error: string | null;
  onGenerate: (req: {
    text: string;
    readingLevel: 'eli5' | 'everyday' | 'visual_deep';
    diagramType: 'auto' | DiagramType;
    modelId: string;
    customFocus?: string;
  }) => void;
}

const SAMPLE_TEXT = `Transformer neural networks revolutionized artificial intelligence by replacing sequential recurrence with a mechanism called self-attention. In older models like RNNs, text had to be processed one word at a time, making long documents slow to train and causing early context to fade away. A Transformer instead reads all tokens in parallel and computes attention scores between every pair of tokens. Each token generates three vectors: a Query (what I am looking for), a Key (what I contain), and a Value (the information I can share). By comparing Queries against Keys, the model assigns weights that determine how much attention each word should pay to every other word in the sentence. Multiple attention heads run side-by-side so one head can track grammar while another tracks meaning or coreference. Finally, positional encodings are added to token embeddings so the network still knows word order despite processing everything at once.`;

export const InputStudio: React.FC<InputStudioProps> = ({
  defaultModel,
  defaultReadingLevel,
  defaultDiagramType,
  connection,
  isGenerating,
  progress,
  error,
  onGenerate,
}) => {
  const [text, setText] = useState('');
  const [readingLevel, setReadingLevel] = useState<'eli5' | 'everyday' | 'visual_deep'>(
    defaultReadingLevel
  );
  const [diagramType, setDiagramType] = useState<'auto' | DiagramType>(defaultDiagramType);
  const [modelId, setModelId] = useState(defaultModel);
  const [customFocus, setCustomFocus] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setModelId(defaultModel);
  }, [defaultModel]);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;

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

  const handlePasteClipboard = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setText(clip);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  const handleFileLoad = async (file: File) => {
    const content = await file.text();
    setText(content);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileLoad(file);
  };

  const handleSubmit = () => {
    if (!text.trim() || isGenerating) return;
    onGenerate({
      text: text.trim(),
      readingLevel,
      diagramType,
      modelId,
      customFocus: customFocus.trim() || undefined,
    });
  };

  return (
    <div className="h-full overflow-y-auto bg-vox-paper dark:bg-vox-obsidian">
      <div className="max-w-5xl mx-auto px-6 md:px-10 py-8 md:py-10 space-y-7">
        {/* Editorial Cover Header */}
        <div className="border-b-2 border-vox-ink dark:border-[#2f2e29] pb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <span className="px-2 py-0.5 bg-vox-yellow dark:bg-vox-yellowDark text-vox-ink font-mono text-[10.5px] font-bold uppercase tracking-[0.16em]">
                Explainer Studio
              </span>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-vox-muted dark:text-[#9c988c]">
                Gemini Helium · Local SQLite Archive
              </span>
            </div>
            <span className="font-mono text-[10.5px] uppercase tracking-widest text-vox-muted dark:text-[#7c786e]">
              EDITION // 2027
            </span>
          </div>

          <h1 className="font-serif text-3xl md:text-[42px] font-bold tracking-tight leading-[1.1] text-vox-ink dark:text-vox-bone max-w-3xl">
            Paste anything dense. Read it{' '}
            <span className="vox-highlight">super simply</span> and see how it works.
          </h1>
          <p className="text-sm md:text-[15px] text-vox-muted dark:text-[#a8a498] max-w-2xl leading-relaxed">
            Drop in a long article, paper, or technical chapter. ClarityLearn breaks it down in plain everyday
            words, writes a tight executive brief, and draws an interactive Vox-style diagram.
          </p>
        </div>

        {/* Manuscript Input Box */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 bg-vox-paperCard dark:bg-vox-studio transition-all ${
            isDragging
              ? 'border-vox-teal dark:border-vox-yellowDark shadow-editorial dark:shadow-editorialDark'
              : 'border-vox-ink dark:border-[#34332e] shadow-editorial dark:shadow-none'
          }`}
        >
          {/* Manuscript Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-vox-ink/15 dark:border-[#2b2a26] bg-vox-paperAlt/60 dark:bg-[#1b1a17]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePasteClipboard}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 border border-vox-ink/25 dark:border-[#3a3933] bg-vox-paperCard dark:bg-vox-obsidian text-vox-ink dark:text-vox-bone hover:bg-vox-yellow dark:hover:bg-vox-yellowDark hover:text-vox-ink dark:hover:text-vox-ink transition-colors"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                Paste
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 border border-vox-ink/25 dark:border-[#3a3933] bg-vox-paperCard dark:bg-vox-obsidian text-vox-ink dark:text-vox-bone hover:bg-vox-yellow dark:hover:bg-vox-yellowDark hover:text-vox-ink dark:hover:text-vox-ink transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Load File
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.markdown,.csv,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileLoad(file);
                }}
              />
              {!text && (
                <button
                  type="button"
                  onClick={() => setText(SAMPLE_TEXT)}
                  className="font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 text-vox-teal dark:text-vox-tealBright hover:underline"
                >
                  Load Sample →
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 font-mono text-[11px] text-vox-muted dark:text-[#9c988c]">
              <span>{wordCount.toLocaleString()} WORDS</span>
              <span>/</span>
              <span>{charCount.toLocaleString()} CHARS</span>
              {text && (
                <button
                  type="button"
                  onClick={() => setText('')}
                  className="text-vox-vermilion hover:underline uppercase font-semibold"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Textarea */}
          <textarea
            dir="auto"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste your long text here, or drag and drop a .txt / .md file onto this desk..."
            rows={8}
            disabled={isGenerating}
            className="w-full p-5 bg-transparent text-[15px] leading-relaxed text-vox-ink dark:text-vox-bone placeholder:text-vox-muted/60 focus:outline-none resize-y min-h-[190px]"
          />

          {/* Optional Focus Strip */}
          <div className="px-4 py-2.5 border-t border-vox-ink/15 dark:border-[#2b2a26] bg-vox-paper/70 dark:bg-vox-obsidian/60 flex items-center gap-3">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-vox-muted dark:text-[#8c887d] shrink-0">
              Angle //
            </span>
            <input
              dir="auto"
              type="text"
              value={customFocus}
              onChange={(e) => setCustomFocus(e.target.value)}
              disabled={isGenerating}
              placeholder="Optional: Tell the desk what to zoom in on (e.g., 'Explain the math with a cooking analogy')"
              className="w-full bg-transparent text-xs text-vox-ink dark:text-vox-bone placeholder:text-vox-muted/60 focus:outline-none"
            />
          </div>
        </div>

        {/* 2027 Editorial Control Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 border border-vox-ink/20 dark:border-[#302f2a] bg-vox-paperCard dark:bg-vox-studio divide-y md:divide-y-0 md:divide-x divide-vox-ink/15 dark:divide-[#2b2a26]">
          {/* Column 1: Explanation Voice */}
          <div className="md:col-span-4 p-4 space-y-2.5">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-vox-muted dark:text-[#9c988c]">
              01 · Voice &amp; Depth
            </div>
            <div className="space-y-1.5">
              {(
                [
                  { id: 'eli5', title: 'Super Simple (ELI5)', desc: 'Zero jargon, vivid analogies' },
                  { id: 'everyday', title: 'Clear & Everyday', desc: 'Vox-style plain language' },
                  { id: 'visual_deep', title: 'First Principles', desc: 'Full mental model, zero fluff' },
                ] as const
              ).map((opt) => {
                const active = readingLevel === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setReadingLevel(opt.id)}
                    className={`w-full text-left px-3 py-2 border transition-colors ${
                      active
                        ? 'bg-vox-ink text-vox-bone border-vox-ink dark:bg-vox-yellowDark dark:text-vox-ink dark:border-vox-yellowDark'
                        : 'bg-vox-paper/60 dark:bg-vox-obsidian/60 border-vox-ink/10 dark:border-[#2b2a26] text-vox-ink dark:text-vox-bone hover:border-vox-ink/40 dark:hover:border-vox-yellowDark/50'
                    }`}
                  >
                    <div className="text-xs font-bold">{opt.title}</div>
                    <div className={`text-[11px] ${active ? 'opacity-80' : 'text-vox-muted dark:text-[#9c988c]'}`}>
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Column 2: Visual Graphic */}
          <div className="md:col-span-4 p-4 space-y-2.5">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-vox-muted dark:text-[#9c988c]">
              02 · Learning Diagram
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'auto', label: 'Auto Best Fit', icon: Layers },
                  { id: 'flowchart', label: 'Flowchart', icon: GitBranch },
                  { id: 'mindmap', label: 'Mind Map', icon: Brain },
                  { id: 'sequence', label: 'Sequence', icon: ArrowRightLeft },
                  { id: 'timeline', label: 'Timeline', icon: Clock },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = diagramType === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDiagramType(id)}
                    className={`flex items-center gap-2 px-2.5 py-2 border font-mono text-[11px] font-semibold transition-colors ${
                      id === 'auto' ? 'col-span-2' : ''
                    } ${
                      active
                        ? 'bg-vox-ink text-vox-yellow border-vox-ink dark:bg-vox-yellowDark dark:text-vox-ink dark:border-vox-yellowDark'
                        : 'bg-vox-paper/60 dark:bg-vox-obsidian/60 border-vox-ink/10 dark:border-[#2b2a26] text-vox-ink dark:text-vox-bone hover:border-vox-ink/40 dark:hover:border-vox-yellowDark/50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Column 3: Helium Model + Primary CTA */}
          <div className="md:col-span-4 p-4 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-vox-muted dark:text-[#9c988c]">
                03 · AI Model Engine
              </div>
              <select
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                className="w-full px-3 py-2 font-mono text-xs bg-vox-paper dark:bg-vox-obsidian border border-vox-ink/25 dark:border-[#34332e] text-vox-ink dark:text-vox-bone focus:outline-none focus:border-vox-ink dark:focus:border-vox-yellowDark"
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
              <p className="text-[11.5px] text-vox-muted dark:text-[#9c988c] leading-relaxed">
                Switch freely between Gemini Helium, Codex Gateway &amp; Claude Gateway.
              </p>
            </div>

            <button
              type="button"
              disabled={!text.trim() || isGenerating}
              onClick={handleSubmit}
              className="vox-btn-primary w-full flex items-center justify-between py-3 px-4 font-mono text-xs font-bold uppercase tracking-wider disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Drafting Issue...
                </span>
              ) : (
                <>
                  <span>Explain &amp; Visualize</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Broadcast-style Live Progress Strip */}
        {isGenerating && (
          <div className="p-4 border-2 border-vox-ink dark:border-vox-yellowDark bg-vox-yellow/25 dark:bg-vox-yellowDark/10 space-y-1.5">
            <div className="flex items-center gap-2.5 font-mono text-xs font-bold uppercase tracking-wider text-vox-ink dark:text-vox-yellowDark">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>{progress?.phase || 'Gemini Helium is simplifying and mapping your text...'}</span>
            </div>
            {progress?.preview && (
              <p className="text-[11px] font-mono text-vox-muted dark:text-[#b3afa3] truncate">
                {progress.preview}
              </p>
            )}
          </div>
        )}

        {/* Error Banner */}
        {error && (
          <div className="p-4 border-2 border-vox-vermilion bg-vox-vermilion/10 flex items-start gap-3 text-vox-vermilion text-xs leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-mono font-bold uppercase tracking-wider">Generation Error</div>
              <div className="mt-1 text-vox-ink dark:text-vox-bone">{error}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
