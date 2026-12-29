import React, { useEffect, useRef, useState, useCallback } from 'react';
import mermaid from 'mermaid';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  Code2,
  Copy,
  Check,
  Plus,
  Loader2,
  GitBranch,
  Brain,
  ArrowRightLeft,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { DiagramRecord, DiagramType } from '../types';

interface DiagramCanvasProps {
  diagrams: DiagramRecord[];
  resolvedTheme: 'dark' | 'light';
  isAddingDiagram: boolean;
  onGenerateExtraDiagram: (type: DiagramType) => void;
}

const DIAGRAM_TYPES: Array<{ type: DiagramType; label: string; icon: React.ElementType }> = [
  { type: 'flowchart', label: 'Flowchart', icon: GitBranch },
  { type: 'mindmap', label: 'Mind Map', icon: Brain },
  { type: 'sequence', label: 'Sequence', icon: ArrowRightLeft },
  { type: 'timeline', label: 'Timeline', icon: Clock },
];

export const DiagramCanvas: React.FC<DiagramCanvasProps> = ({
  diagrams,
  resolvedTheme,
  isAddingDiagram,
  onGenerateExtraDiagram,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);

  // Pan & Zoom state
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0 });
  const stageRef = useRef<HTMLDivElement>(null);

  const activeDiagram = diagrams[activeIndex] || diagrams[0];

  useEffect(() => {
    if (activeIndex >= diagrams.length && diagrams.length > 0) {
      setActiveIndex(diagrams.length - 1);
    }
  }, [diagrams.length, activeIndex]);

  const resetView = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    resetView();
  }, [activeDiagram?.id, resetView]);

  useEffect(() => {
    if (!activeDiagram) return;
    let cancelled = false;

    const renderMermaid = async () => {
      setRenderError(null);
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'loose',
        theme: 'base',
        fontFamily: 'Plus Jakarta Sans, Segoe UI, system-ui, sans-serif',
        themeVariables:
          resolvedTheme === 'dark'
            ? {
                primaryColor: '#1f1e1b',
                primaryTextColor: '#f4f1e8',
                primaryBorderColor: '#f5e626',
                lineColor: '#4ecdc4',
                secondaryColor: '#252420',
                tertiaryColor: '#161614',
                background: '#161614',
                mainBkg: '#1f1e1b',
                nodeBorder: '#f5e626',
                clusterBkg: '#1a1916',
                clusterBorder: '#4ecdc4',
                titleColor: '#f5e626',
                edgeLabelBackground: '#161614',
              }
            : {
                primaryColor: '#fffde0',
                primaryTextColor: '#111111',
                primaryBorderColor: '#111111',
                lineColor: '#2a7b76',
                secondaryColor: '#f7f5ee',
                tertiaryColor: '#ffffff',
                background: '#ffffff',
                mainBkg: '#fffde0',
                nodeBorder: '#111111',
                clusterBkg: '#f7f5ee',
                clusterBorder: '#111111',
                titleColor: '#111111',
                edgeLabelBackground: '#ffffff',
              },
      });

      try {
        const uid = `mermaid_${activeDiagram.id.replace(/[^a-zA-Z0-9]/g, '')}_${Date.now()}`;
        const { svg } = await mermaid.render(uid, activeDiagram.mermaidCode);
        if (!cancelled) {
          setSvgMarkup(svg);
        }
      } catch (err) {
        if (!cancelled) {
          setSvgMarkup('');
          setRenderError(err instanceof Error ? err.message : 'Diagram syntax could not be rendered.');
        }
      }
    };

    renderMermaid();
    return () => {
      cancelled = true;
    };
  }, [activeDiagram, resolvedTheme]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    setScale((prev) => Math.min(3, Math.max(0.35, Number((prev + delta).toFixed(2)))));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsPanning(true);
    panStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning) return;
    setOffset({
      x: e.clientX - panStart.current.x,
      y: e.clientY - panStart.current.y,
    });
  };

  const handleMouseUp = () => setIsPanning(false);

  const handleCopyCode = async () => {
    if (!activeDiagram) return;
    await navigator.clipboard.writeText(activeDiagram.mermaidCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup || !activeDiagram) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDiagram.title.replace(/[^a-z0-9-_]+/gi, '_')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    if (!svgMarkup || !activeDiagram) return;
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const pad = 48;
      canvas.width = (img.width || 1000) * 2 + pad * 2;
      canvas.height = (img.height || 650) * 2 + pad * 2;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = resolvedTheme === 'dark' ? '#161614' : '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, pad, pad, canvas.width - pad * 2, canvas.height - pad * 2);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `${activeDiagram.title.replace(/[^a-z0-9-_]+/gi, '_')}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  if (!activeDiagram) return null;

  return (
    <div className="space-y-6">
      {/* Figure Switcher + Add Graphic Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {diagrams.map((d, idx) => (
            <button
              key={d.id}
              onClick={() => setActiveIndex(idx)}
              className={`px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider border transition-colors ${
                idx === activeIndex
                  ? 'bg-vox-ink text-vox-yellow border-vox-ink dark:bg-vox-yellowDark dark:text-vox-ink dark:border-vox-yellowDark'
                  : 'bg-vox-paperCard dark:bg-vox-studio border-vox-ink/20 dark:border-[#34332e] text-vox-ink dark:text-vox-bone hover:border-vox-ink dark:hover:border-vox-yellowDark'
              }`}
            >
              FIG.{String(idx + 1).padStart(2, '0')} · {d.diagramType}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-vox-muted dark:text-[#9c988c] mr-1 flex items-center gap-1">
            <Plus className="w-3 h-3" /> New Graphic:
          </span>
          {DIAGRAM_TYPES.map(({ type, label, icon: Icon }) => (
            <button
              key={type}
              disabled={isAddingDiagram}
              onClick={() => onGenerateExtraDiagram(type)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider border border-vox-ink/20 dark:border-[#34332e] bg-vox-paperCard dark:bg-vox-studio text-vox-ink dark:text-vox-bone hover:bg-vox-yellow dark:hover:bg-vox-yellowDark hover:text-vox-ink dark:hover:text-vox-ink disabled:opacity-45 transition-colors"
            >
              {isAddingDiagram ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Icon className="w-3 h-3" />
              )}
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Broadcast Graphic Frame */}
      <div className="border-2 border-vox-ink dark:border-[#34332e] bg-vox-paperCard dark:bg-vox-studio shadow-editorial dark:shadow-none overflow-hidden">
        {/* Figure Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-vox-ink/15 dark:border-[#2b2a26] bg-vox-paperAlt/60 dark:bg-[#1b1a17]">
          <div dir="auto" className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.5 bg-vox-yellow dark:bg-vox-yellowDark text-vox-ink font-mono text-[10px] font-bold uppercase tracking-widest">
                FIG. {String(activeIndex + 1).padStart(2, '0')}
              </span>
              <h3 className="font-serif text-base font-bold text-vox-ink dark:text-vox-bone">
                {activeDiagram.title}
              </h3>
            </div>
            <p className="text-xs text-vox-muted dark:text-[#9c988c]">{activeDiagram.caption}</p>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setScale((s) => Math.max(0.35, Number((s - 0.15).toFixed(2))))}
              title="Zoom out"
              className="p-1.5 border border-transparent hover:border-vox-ink/25 dark:hover:border-[#3a3933] text-vox-ink dark:text-vox-bone"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="font-mono text-[11px] w-11 text-center text-vox-muted dark:text-[#9c988c]">
              {Math.round(scale * 100)}%
            </span>
            <button
              onClick={() => setScale((s) => Math.min(3, Number((s + 0.15).toFixed(2))))}
              title="Zoom in"
              className="p-1.5 border border-transparent hover:border-vox-ink/25 dark:hover:border-[#3a3933] text-vox-ink dark:text-vox-bone"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={resetView}
              title="Reset view"
              className="p-1.5 border border-transparent hover:border-vox-ink/25 dark:hover:border-[#3a3933] text-vox-ink dark:text-vox-bone"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <div className="w-px h-4 bg-vox-ink/20 dark:bg-[#3a3933] mx-1" />

            <button
              onClick={() => setShowCode((v) => !v)}
              title="Inspect Mermaid source"
              className={`p-1.5 border transition-colors ${
                showCode
                  ? 'bg-vox-ink text-vox-yellow border-vox-ink dark:bg-vox-yellowDark dark:text-vox-ink'
                  : 'border-transparent hover:border-vox-ink/25 dark:hover:border-[#3a3933] text-vox-ink dark:text-vox-bone'
              }`}
            >
              <Code2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1 px-2 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-wider border border-vox-ink/20 dark:border-[#34332e] hover:bg-vox-yellow dark:hover:bg-vox-yellowDark hover:text-vox-ink dark:hover:text-vox-ink transition-colors"
            >
              <Download className="w-3 h-3" />
              SVG
            </button>
            <button
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1 px-2 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-wider border border-vox-ink/20 dark:border-[#34332e] hover:bg-vox-yellow dark:hover:bg-vox-yellowDark hover:text-vox-ink dark:hover:text-vox-ink transition-colors"
            >
              <Download className="w-3 h-3" />
              PNG
            </button>
          </div>
        </div>

        {/* Interactive Drafting Table */}
        <div
          ref={stageRef}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className={`relative h-[440px] overflow-hidden flex items-center justify-center vox-grid-bg ${
            isPanning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {renderError ? (
            <div className="max-w-md p-5 border-2 border-vox-vermilion bg-vox-paperCard dark:bg-vox-obsidian text-xs space-y-3">
              <div className="flex items-center gap-2 font-mono font-bold uppercase text-vox-vermilion">
                <AlertTriangle className="w-4 h-4" />
                Diagram Syntax Fix Needed
              </div>
              <p className="text-vox-muted dark:text-[#9c988c]">{renderError}</p>
              <button
                onClick={() => onGenerateExtraDiagram(activeDiagram.diagramType)}
                className="vox-btn-primary px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider"
              >
                Regenerate Clean Graphic
              </button>
            </div>
          ) : (
            <div
              className="mermaid-stage transition-transform duration-75 ease-out origin-center p-6"
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              }}
              dangerouslySetInnerHTML={{ __html: svgMarkup }}
            />
          )}

          <div className="absolute bottom-3 right-3 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider bg-vox-paper/90 dark:bg-vox-obsidian/90 border border-vox-ink/20 dark:border-[#34332e] text-vox-muted dark:text-[#9c988c] pointer-events-none">
            Scroll: Zoom · Drag: Pan
          </div>
        </div>

        {/* Optional Code Drawer */}
        {showCode && (
          <div className="border-t-2 border-vox-ink dark:border-[#34332e] bg-[#111110] text-[#f4f1e8] p-4 relative">
            <button
              onClick={handleCopyCode}
              className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wider bg-[#262520] hover:bg-vox-yellowDark hover:text-vox-ink transition-colors"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <pre className="text-xs font-mono overflow-x-auto leading-relaxed pr-24">
              {activeDiagram.mermaidCode}
            </pre>
          </div>
        )}
      </div>

      {/* Numbered Legend Cards */}
      {activeDiagram.nodeNotes.length > 0 && (
        <div className="space-y-3">
          <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-vox-muted dark:text-[#9c988c]">
            Figure Key · How Each Piece Fits
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeDiagram.nodeNotes.map((note, idx) => (
              <div
                key={idx}
                dir="auto"
                className="p-4 border border-vox-ink/20 dark:border-[#302f2a] bg-vox-paperCard dark:bg-vox-studio hover:border-vox-ink dark:hover:border-vox-yellowDark transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="px-1.5 py-0.5 bg-vox-yellow dark:bg-vox-yellowDark text-vox-ink font-mono text-[10.5px] font-bold shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="font-serif text-sm font-bold text-vox-ink dark:text-vox-bone">
                    {note.label}
                  </span>
                </div>
                <p className="text-xs text-vox-muted dark:text-[#a8a498] mt-2 leading-relaxed">
                  {note.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
