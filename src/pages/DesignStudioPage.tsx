import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Layers, Sliders, Sparkles } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Slider } from '@astryxdesign/core/Slider';
import { Switch } from '@astryxdesign/core/Switch';
import { Theme } from '@astryxdesign/core/theme';
import { Terrain } from '@lucasmarkes/hairline/react';
import { themes, defaultThemeSlug } from '../astryx-themes';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { HairlineShowcase } from '../components/hairline/HairlineShowcase';
import { LinkOsLogo } from '../components/common/LinkOsLogo';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';

export const DesignStudioPage: React.FC = () => {
  const [heroReadout, setHeroReadout] = useState<string>('');
  const [previewMode, setPreviewMode] = useState<'light' | 'dark'>('light');
  const [previewDensity, setPreviewDensity] = useState<number>(64);
  const [previewCompact, setPreviewCompact] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const handleSaveDemo = () => {
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans overflow-x-clip">
      <PublicNavbar />
      <ScrollProgressBar />

      {/* Hero */}
      <section className="bg-white border-b border-[#E5E5EA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-14 grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,420px)] gap-10 items-center">
          <ScrollReveal direction="left" distance={48}>
            <p className="text-[13px] text-[#6B7280]">
              Interactive Motion &amp; UI System · Hairline + Astryx + Hallmark Craft
            </p>
            <h1 className="mt-3 text-[30px] sm:text-[38px] md:text-[44px] font-bold tracking-[-0.025em] leading-[1.1] text-[#111827] text-balance">
              Pointer-reactive isometric figures and accessible UI primitives.
            </h1>
            <p className="mt-4 text-[15px] text-[#3C3C43] leading-[1.55] max-w-xl">
              Every figure below runs live on <span className="font-mono text-[13px]">@lucasmarkes/hairline</span>,
              sharing one animation loop with reduced-motion support. Every control runs on Meta&apos;s{' '}
              <span className="font-mono text-[13px]">@astryxdesign/core</span> with{' '}
              <span className="font-mono text-[13px]">@astryxdesign/theme-neutral</span>.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#figures-catalog"
                className="inline-flex items-center gap-2 px-5 h-11 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Browse all 33 figures
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#astryx-workbench"
                className="inline-flex items-center gap-2 px-5 h-11 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 text-[#1C1C1E] text-[14px] font-medium transition-colors whitespace-nowrap shrink-0"
              >
                Astryx UI Workbench
              </a>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#6B7280] tabular-nums">
              <span>33 interactive figures</span>
              <span aria-hidden="true">·</span>
              <span>React 19 + StyleX tokens</span>
              <span aria-hidden="true">·</span>
              <span>Shared rAF loop</span>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" distance={48} delay={0.08}>
            <div className="rounded-2xl border border-[#E5E5EA] bg-[#101318] p-5 text-white">
              <div className="flex items-center justify-between text-[12px] text-zinc-400">
                <span className="font-medium text-zinc-200">Terrain · 81 pillars</span>
                <span className="font-mono tabular-nums">{heroReadout || 'move pointer'}</span>
              </div>
              <div className="mt-2 hairline-surface-dark bg-[#101318]">
                <Terrain
                  intensity={0.65}
                  play
                  theme="dark"
                  label="Terrain: eighty-one pillars rising around the pointer"
                  onRead={setHeroReadout}
                  className="w-full"
                />
              </div>
              <p className="mt-2 text-[12px] text-zinc-400">
                Move your pointer across the plinth to raise nearby pillars, or leave it still to watch the idle tour.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* All 33 Hairline Figures */}
      <section id="figures-catalog" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <ScrollReveal distance={38}>
          <div className="max-w-2xl">
            <p className="text-[13px] text-[#6B7280]">Hairline Catalog · 33 Live Components</p>
            <h2 className="mt-1.5 text-[26px] sm:text-[32px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827] text-balance">
              Every figure answers the pointer.
            </h2>
            <p className="mt-2 text-[15px] text-[#3C3C43] leading-[1.5]">
              Adjust intensity, toggle auto-play, switch light or dark plates, and click Code on any figure to copy its React or DOM snippet.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-6">
          <HairlineShowcase mode="full" />
        </div>
      </section>

      {/* Astryx Design System Live Workbench */}
      <section id="astryx-workbench" className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
        <ScrollReveal distance={44} amount={0.14} margin="0px 0px 0px 0px">
          <div className="rounded-2xl border border-[#E5E5EA] bg-white p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E5E5EA]">
            <div>
              <p className="text-[13px] text-[#6B7280]">Astryx Design System · Theme-Neutral</p>
              <h2 className="mt-1 text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-[#111827]">
                Live Astryx theme and primitive preview
              </h2>
              <p className="mt-1.5 text-[14px] text-[#3C3C43] max-w-xl">
                Nested <span className="font-mono text-[12px]">&lt;Theme&gt;</span> scoping lets any surface switch between Light and Dark mode cleanly without breaking surrounding pages.
              </p>
            </div>
            <SegmentedControl
              label="Astryx preview color mode"
              value={previewMode}
              onChange={(val) => setPreviewMode(val === 'dark' ? 'dark' : 'light')}
              size="sm"
            >
              <SegmentedControlItem value="light" label="Light mode" />
              <SegmentedControlItem value="dark" label="Dark mode" />
            </SegmentedControl>
          </div>

          <Theme theme={themes[defaultThemeSlug]} mode={previewMode}>
            <div
              className={`mt-6 rounded-xl border p-6 transition-colors ${
                previewMode === 'dark'
                  ? 'bg-[#101318] border-white/12 text-[#F5F5F7]'
                  : 'bg-[#F7F7FA] border-[#E5E5EA] text-[#1C1C1E]'
              }`}
            >
              <div className="grid md:grid-cols-2 gap-6 items-start">
                <div className="space-y-5">
                  <div className="flex items-center gap-2 text-[13px] font-semibold">
                    <Sliders className="w-4 h-4 text-[#007AFF]" />
                    <span>Interactive Controls</span>
                  </div>

                  <Slider
                    label={`Card spacing density (${previewDensity}%)`}
                    min={20}
                    max={100}
                    step={4}
                    value={previewDensity}
                    onChange={(v: number) => setPreviewDensity(v)}
                    valueDisplay="none"
                  />

                  <Switch
                    label="Compact button sizing"
                    description="Applies Astryx sm size token across action controls."
                    value={previewCompact}
                    onChange={(checked) => setPreviewCompact(checked)}
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-[13px] font-semibold">
                    <Layers className="w-4 h-4 text-[#007AFF]" />
                    <span>Button Variants &amp; Actions</span>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <Button
                      label={savedNotice ? 'Saved to workspace' : 'Save changes'}
                      icon={savedNotice ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                      variant="primary"
                      size={previewCompact ? 'sm' : 'md'}
                      onClick={handleSaveDemo}
                    />
                    <Button
                      label="Reset defaults"
                      variant="secondary"
                      size={previewCompact ? 'sm' : 'md'}
                      onClick={() => {
                        setPreviewDensity(64);
                        setPreviewCompact(false);
                      }}
                    />
                    <Button
                      label="Ghost action"
                      variant="ghost"
                      size={previewCompact ? 'sm' : 'md'}
                      onClick={() => setPreviewMode((m) => (m === 'light' ? 'dark' : 'light'))}
                    />
                  </div>

                  <p
                    className={`text-[12px] leading-relaxed ${
                      previewMode === 'dark' ? 'text-zinc-400' : 'text-[#6B7280]'
                    }`}
                  >
                    Active token theme: <span className="font-mono">@astryxdesign/theme-neutral</span> · Mode:{' '}
                    <span className="font-mono">{previewMode}</span> · Density:{' '}
                    <span className="font-mono tabular-nums">{previewDensity}%</span>
                  </p>
                </div>
              </div>
            </div>
          </Theme>
        </div>
        </ScrollReveal>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E5E5EA] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <LinkOsLogo size="sm" tone="dark" />
          <div className="flex items-center gap-5 text-[13px] text-[#6B7280]">
            <Link to="/" className="hover:text-[#1C1C1E] transition-colors">Home</Link>
            <Link to="/features" className="hover:text-[#1C1C1E] transition-colors">Features</Link>
            <Link to="/templates" className="hover:text-[#1C1C1E] transition-colors">Templates</Link>
            <Link to="/signup" className="font-semibold text-[#007AFF] hover:text-[#0066D6] transition-colors">Create your page</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default DesignStudioPage;
