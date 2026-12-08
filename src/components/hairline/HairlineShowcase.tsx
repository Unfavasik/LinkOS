import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Copy, Search } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Slider } from '@astryxdesign/core/Slider';
import { Switch } from '@astryxdesign/core/Switch';
import {
  FEATURED_HAIRLINE_FIGURES,
  HAIRLINE_CATALOG,
  HAIRLINE_CATEGORIES,
  type HairlineCategory,
  type HairlineFigureEntry,
} from './hairlineCatalog';

interface HairlineCardProps {
  item: HairlineFigureEntry;
  intensity: number;
  autoPlay: boolean;
  surface: 'light' | 'dark';
  compact?: boolean;
  onInspect?: (item: HairlineFigureEntry) => void;
  isInspected?: boolean;
}

const HairlineFigureCard: React.FC<HairlineCardProps> = ({
  item,
  intensity,
  autoPlay,
  surface,
  compact = false,
  onInspect,
  isInspected = false,
}) => {
  const [readout, setReadout] = useState<string>('');
  const Figure = item.Component;
  const isDark = surface === 'dark';

  return (
    <article
      className={`group rounded-2xl border transition-colors overflow-hidden flex flex-col ${
        isDark
          ? isInspected
            ? 'bg-[#101318] border-[#007AFF] text-[#F5F5F7]'
            : 'bg-[#101318] border-white/12 hover:border-white/25 text-[#F5F5F7]'
          : isInspected
            ? 'bg-white border-[#007AFF] text-[#1C1C1E]'
            : 'bg-white border-[#E5E5EA] hover:border-[#C7C7CC] text-[#1C1C1E]'
      }`}
    >
      <div
        className={`relative px-4 pt-4 pb-2 ${
          isDark ? 'hairline-surface-dark bg-[#101318]' : 'hairline-surface-white bg-white'
        }`}
      >
        <Figure
          intensity={intensity}
          play={autoPlay}
          theme={isDark ? 'dark' : 'light'}
          label={`${item.componentName}: ${item.summary}`}
          onRead={setReadout}
          className="w-full select-none"
        />
      </div>

      <div
        className={`px-4 pt-3 pb-4 border-t flex-1 flex flex-col justify-between ${
          isDark ? 'border-white/10' : 'border-[#E5E5EA]'
        }`}
      >
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <h3
              className={`text-[15px] font-semibold tracking-[-0.01em] ${
                isDark ? 'text-white' : 'text-[#1C1C1E]'
              }`}
            >
              {compact ? item.linkosRole : item.componentName}
            </h3>
            <span
              className={`font-mono text-[11px] tabular-nums shrink-0 ${
                isDark ? 'text-zinc-400' : 'text-[#6B7280]'
              }`}
              aria-live="polite"
            >
              {readout || 'ready'}
            </span>
          </div>

          <p
            className={`mt-1 text-[13px] leading-[1.45] ${
              isDark ? 'text-zinc-400' : 'text-[#6B7280]'
            }`}
          >
            {item.summary}
          </p>
        </div>

        <div
          className={`mt-3 pt-2.5 border-t flex items-center justify-between gap-2 text-[12px] ${
            isDark ? 'border-white/10 text-zinc-400' : 'border-[#F2F2F7] text-[#6B7280]'
          }`}
        >
          <span className="truncate">
            {compact ? `${item.componentName} · ${item.category}` : `${item.category} · ${item.linkosRole}`}
          </span>
          {onInspect && (
            <button
              type="button"
              onClick={() => onInspect(item)}
              className={`shrink-0 font-medium transition-colors ${
                isDark
                  ? 'text-[#5AC8FA] hover:text-white'
                  : 'text-[#007AFF] hover:text-[#005CC5]'
              }`}
            >
              {isInspected ? 'Inspecting' : 'Code'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

interface HairlineShowcaseProps {
  mode: 'compact' | 'full';
}

export const HairlineShowcase: React.FC<HairlineShowcaseProps> = ({ mode }) => {
  const [intensityPct, setIntensityPct] = useState<number>(60);
  const [autoPlay, setAutoPlay] = useState<boolean>(true);
  const [surface, setSurface] = useState<'light' | 'dark'>('light');
  const [category, setCategory] = useState<HairlineCategory>('All');
  const [query, setQuery] = useState<string>('');
  const [selected, setSelected] = useState<HairlineFigureEntry>(HAIRLINE_CATALOG[0]);
  const [snippetTab, setSnippetTab] = useState<'react' | 'dom'>('react');
  const [copied, setCopied] = useState<boolean>(false);

  const intensity = Number((intensityPct / 100).toFixed(2));

  const visibleFigures = useMemo(() => {
    if (mode === 'compact') {
      return FEATURED_HAIRLINE_FIGURES;
    }
    const q = query.trim().toLowerCase();
    return HAIRLINE_CATALOG.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.componentName.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.linkosRole.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [mode, category, query]);

  const codeSnippet = useMemo(() => {
    if (snippetTab === 'react') {
      return `import { ${selected.componentName} } from "@lucasmarkes/hairline/react";\n\nexport function Figure() {\n  return <${selected.componentName} intensity={${intensity}} play={${autoPlay}} theme="${surface}" />;\n}`;
    }
    return `import { ${selected.fnName} } from "@lucasmarkes/hairline";\n\nconst figure = ${selected.fnName}(document.getElementById("figure")!, {\n  intensity: ${intensity},\n  play: ${autoPlay},\n  theme: "${surface}",\n});`;
  }, [selected, snippetTab, intensity, autoPlay, surface]);

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(codeSnippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div>
      {/* Interactive Astryx control bar */}
      <div className="rounded-2xl border border-[#E5E5EA] bg-white p-4 sm:p-5">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-center">
          <div className="min-w-0 max-w-md">
            <Slider
              label={`Pointer intensity (${intensity.toFixed(2)})`}
              min={0}
              max={100}
              step={5}
              value={intensityPct}
              onChange={(val: number) => setIntensityPct(val)}
              formatValue={(val: number) => (val / 100).toFixed(2)}
              valueDisplay="none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Switch
              label="Auto-play loop"
              value={autoPlay}
              onChange={(checked) => setAutoPlay(checked)}
            />

            <SegmentedControl
              label="Figure surface theme"
              value={surface}
              onChange={(val) => setSurface(val === 'dark' ? 'dark' : 'light')}
              size="sm"
            >
              <SegmentedControlItem value="light" label="Light plate" />
              <SegmentedControlItem value="dark" label="Dark plate" />
            </SegmentedControl>
          </div>

          {mode === 'compact' ? (
            <div className="flex lg:justify-end">
              <Link
                to="/studio"
                className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-[#F2F2F7] hover:bg-[#E5E5EA]/80 border border-[#E5E5EA] text-[14px] font-semibold text-[#1C1C1E] transition-colors whitespace-nowrap shrink-0"
              >
                Explore all 33 figures
                <ArrowRight className="w-4 h-4 text-[#007AFF]" />
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[13px] text-[#6B7280] tabular-nums lg:justify-end">
              <span>{visibleFigures.length} of 33 figures</span>
            </div>
          )}
        </div>

        {mode === 'full' && (
          <div className="mt-4 pt-4 border-t border-[#E5E5EA] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="overflow-x-auto pb-1 md:pb-0">
              <SegmentedControl
                label="Filter figures by category"
                value={category}
                onChange={(val) => setCategory(val as HairlineCategory)}
                size="sm"
              >
                {HAIRLINE_CATEGORIES.map((cat) => (
                  <SegmentedControlItem key={cat} value={cat} label={cat} />
                ))}
              </SegmentedControl>
            </div>

            <label className="relative flex items-center w-full md:w-64">
              <Search className="w-4 h-4 text-[#8E8E93] absolute left-3 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 33 figures..."
                aria-label="Search figures"
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#E5E5EA] bg-[#F7F7FA] text-[13px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:border-[#007AFF] focus:bg-white transition-colors"
              />
            </label>
          </div>
        )}
      </div>

      {/* Live code inspector in full studio mode */}
      {mode === 'full' && (
        <div className="mt-5 rounded-2xl border border-[#E5E5EA] bg-white p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[13px] text-[#6B7280]">
                {selected.componentName} · {selected.category} · {selected.intensityEffect}
              </p>
              <h2 className="mt-0.5 text-[18px] font-semibold tracking-[-0.01em] text-[#111827]">
                Live usage snippet
              </h2>
            </div>

            <div className="flex items-center gap-2.5">
              <SegmentedControl
                label="Snippet format"
                value={snippetTab}
                onChange={(val) => setSnippetTab(val === 'dom' ? 'dom' : 'react')}
                size="sm"
              >
                <SegmentedControlItem value="react" label="React" />
                <SegmentedControlItem value="dom" label="DOM" />
              </SegmentedControl>

              <Button
                label={copied ? 'Copied' : 'Copy'}
                icon={copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                variant="secondary"
                size="sm"
                onClick={handleCopySnippet}
              />
            </div>
          </div>

          <pre className="mt-3 rounded-xl bg-[#101318] text-[#F5F5F7] p-4 text-[12px] leading-relaxed font-mono overflow-x-auto">
            <code>{codeSnippet}</code>
          </pre>
        </div>
      )}

      {/* Figures grid */}
      {visibleFigures.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#E5E5EA] bg-white p-10 text-center">
          <p className="text-[15px] font-semibold text-[#1C1C1E]">No figures match “{query}”</p>
          <p className="mt-1 text-[13px] text-[#6B7280]">
            Try clearing your search or switching back to All categories.
          </p>
          <div className="mt-4 inline-flex">
            <Button
              label="Reset filters"
              variant="secondary"
              size="sm"
              onClick={() => {
                setQuery('');
                setCategory('All');
              }}
            />
          </div>
        </div>
      ) : (
        <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleFigures.map((item) => (
            <HairlineFigureCard
              key={item.id}
              item={item}
              intensity={intensity}
              autoPlay={autoPlay}
              surface={surface}
              compact={mode === 'compact'}
              onInspect={mode === 'full' ? setSelected : undefined}
              isInspected={mode === 'full' && selected.id === item.id}
            />
          ))}
        </div>
      )}
    </div>
  );
};
