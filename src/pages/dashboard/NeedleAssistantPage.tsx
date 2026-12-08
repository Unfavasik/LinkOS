import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  History,
  Image as ImageIcon,
  Link2,
  Loader2,
  PackagePlus,
  Palette,
  Send,
  Sparkles,
  WandSparkles,
} from 'lucide-react';
import { runNeedle, runNeedleWithImage, NeedleRunResult } from '../../lib/needleApi';
import { fetchNeedleHistory, saveNeedleTurn, type NeedleChatTurn } from '../../lib/needleChat';
import { StorageService } from '../../lib/storage';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { LinkosBrand } from '../../components/common/LinkOsLogo';
import { ScrollReveal } from '../../components/landing/ScrollMotion';

const QUICK_ACTIONS: { label: string; prompt: string; icon: React.ElementType; color: IosIconColor }[] = [
  { label: 'Change my template', prompt: 'Show me the best available cafe template and apply it to my page.', icon: Palette, color: 'purple' },
  { label: 'Set my profile image', prompt: 'Set my avatar image.', icon: ImageIcon, color: 'teal' },
  { label: 'Add a product', prompt: 'Add a product called Masala Tea for 80 rupees.', icon: PackagePlus, color: 'green' },
  { label: 'Add a link', prompt: 'Add a link titled Instagram with URL https://instagram.com/mybusiness.', icon: Link2, color: 'blue' },
];

function prettyToolName(name: string) {
  return name.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export const NeedleAssistantPage: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [selectedImagePreview, setSelectedImagePreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [response, setResponse] = useState<NeedleRunResult | null>(null);
  const [history, setHistory] = useState<NeedleChatTurn[]>([]);

  useEffect(() => {
    let cancelled = false;
    const user = StorageService.getActiveUser();
    if (!user) return;
    fetchNeedleHistory(user.id, 12).then((turns) => {
      if (!cancelled) setHistory(turns);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const calls = useMemo(() => response?.result?.function_calls || [], [response]);
  const results = useMemo(() => response?.result?.results || [], [response]);

  const safeImageUrl = (value: unknown) => {
    if (typeof value !== 'string') return '';
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? value : '';
    } catch {
      return '';
    }
  };

  const imageUrlFromPrompt = (value: string) => {
    const match = value.match(/https?:\/\/[^\s"']+/i);
    return safeImageUrl(match?.[0] || '');
  };

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be 5MB or smaller.');
      return;
    }
    setError('');
    setSelectedImage(file);
    setSelectedImagePreview(URL.createObjectURL(file));
  };

  const submit = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt || loading) return;
    const requestedImageUrl = imageUrlFromPrompt(cleanPrompt);
    if (requestedImageUrl) setPreviewUrl(requestedImageUrl);
    setLoading(true);
    setError('');
    setResponse(null);
    try {
      const result = selectedImage
        ? await runNeedleWithImage(cleanPrompt, selectedImage)
        : await runNeedle(cleanPrompt);
      const imageCall = result.result.function_calls?.find((call) => call.name === 'set_profile_image');
      const completedImageUrl = safeImageUrl(imageCall?.arguments?.image_url);
      if (completedImageUrl) setPreviewUrl(completedImageUrl);
      if (result.uploaded_image?.url) setPreviewUrl(result.uploaded_image.url);
      setResponse(result);
      setPrompt('');
      setSelectedImage(null);
      setSelectedImagePreview('');
      const user = StorageService.getActiveUser();
      if (user) {
        await saveNeedleTurn(user.id, 'user', cleanPrompt, null);
        await saveNeedleTurn(user.id, 'assistant', null, result.result as Record<string, unknown>);
        fetchNeedleHistory(user.id, 12).then(setHistory);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Needle could not complete that request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="w-full max-w-5xl mx-auto space-y-6">
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <section className="rounded-2xl border border-[#E5E5EA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <IosIcon icon={Sparkles} color="purple" size="feature" />
          <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
            Needle Mode
          </span>
        </div>
        <h1 className="mt-3 text-[28px] sm:text-[30px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
          Tell <LinkosBrand /> what to do
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-[1.45] text-[#3C3C43]">
          Change your template, update profile details, attach an image, add products or manage links with one simple request. Needle only changes your own Linkos page.
        </p>
        <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Attach a photo and say: set avatar"
              className="min-h-12 flex-1 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] px-4 text-[15px] text-[#1C1C1E] outline-none placeholder:text-[#8E8E93] focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20"
              maxLength={4000}
              disabled={loading}
            />
            <label className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E5E5EA] bg-white px-4 text-[14px] font-medium text-[#1C1C1E] transition hover:bg-[#F2F2F7]">
              <IosIcon icon={ImageIcon} color="teal" size="compact" />
              {selectedImage ? 'Change image' : 'Attach image'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/bmp"
                onChange={handleImageSelect}
                className="sr-only"
                disabled={loading}
              />
            </label>
            <button
              type="submit"
              disabled={!prompt.trim() || loading}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-5 text-[14px] font-semibold text-white transition hover:bg-[#0066D6] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin text-white" /> : <Send className="h-4 w-4 text-white" />}
              {loading ? 'Working…' : 'Run Task'}
            </button>
          </div>
          {selectedImagePreview?.trim() ? (
            <div className="flex items-center gap-3 rounded-xl border border-[#007AFF]/30 bg-[#007AFF]/8 p-3">
              <img src={selectedImagePreview.trim()} alt="Selected upload preview" className="h-16 w-16 rounded-xl object-cover border border-[#E5E5EA]" />
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-[#1C1C1E]">Ready to upload as WebP</div>
                <div className="truncate text-[12px] text-[#3C3C43]">{selectedImage?.name}</div>
                <div className="text-[12px] text-[#6B7280]">Say “set avatar” or “set logo” in the request.</div>
              </div>
            </div>
          ) : null}
        </form>
        {previewUrl?.trim() ? (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] p-3">
            <img
              src={previewUrl.trim()}
              alt="Profile image preview"
              className="h-14 w-14 rounded-xl border border-[#E5E5EA] object-cover"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-[#1C1C1E]">Profile image preview · WebP uploaded</div>
              <div className="truncate text-[12px] text-[#6B7280]">{previewUrl}</div>
            </div>
          </div>
        ) : null}
        </section>
      </ScrollReveal>

      <section>
        <ScrollReveal direction="left" distance={24} amount={0.1} margin="0px 0px 0px 0px">
          <div className="mb-3 flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
            <IosIcon icon={WandSparkles} color="purple" size="compact" />
            Quick Actions
          </div>
        </ScrollReveal>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_ACTIONS.map(({ label, prompt: actionPrompt, icon, color }, idx) => (
            <ScrollReveal
              key={label}
              direction="down"
              distance={26}
              delay={idx * 0.05}
              amount={0.1}
              margin="0px 0px 0px 0px"
            >
              <button
                type="button"
                onClick={() => setPrompt(actionPrompt)}
                className="group w-full h-full rounded-2xl border border-[#E5E5EA] bg-white p-4 text-left transition hover:border-[#007AFF]/50"
              >
                <IosIcon icon={icon} color={color} size="feature" />
                <div className="mt-3 text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{label}</div>
                <div className="mt-1 text-[13px] leading-[1.45] text-[#6B7280]">Tap to prepare a request</div>
              </button>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {error && (
        <div className="flex items-center gap-3 rounded-2xl border border-[#FF3B30]/35 bg-white p-4 text-[14px] text-[#FF3B30]">
          <IosIcon icon={AlertCircle} color="red" size="compact" />
          <span>{error}</span>
        </div>
      )}

      {history.length > 0 && (
        <ScrollReveal direction="down" distance={28} amount={0.08} margin="0px 0px 0px 0px">
          <section>
            <div className="mb-3 flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
              <IosIcon icon={History} color="orange" size="compact" />
              Recent Activity
            </div>
            <div className="rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden divide-y divide-[#E5E5EA]">
              {history.slice(-6).reverse().map((turn) => (
                <div key={turn.id} className="px-4 py-3">
                  {turn.role === 'user' ? (
                    <p className="text-[14px] text-[#1C1C1E] leading-[1.45]">
                      <span className="mr-2 text-[12px] font-semibold text-[#007AFF]">You</span>
                      {turn.prompt}
                    </p>
                  ) : (
                    <p className="text-[14px] text-[#3C3C43] leading-[1.45]">
                      <span className="mr-2 text-[12px] font-semibold text-[#248A3D]">Needle</span>
                      {String(turn.response?.reasoning || 'Task completed.')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </ScrollReveal>
      )}

      {response && (
        <ScrollReveal direction="down" distance={24} amount={0.05} margin="0px 0px 0px 0px">
          <section className="rounded-2xl border border-[#34C759]/35 bg-white p-5">
          <div className="flex items-center gap-2.5 text-[15px] font-semibold text-[#1C1C1E]">
            <IosIcon icon={CheckCircle2} color="green" size="compact" />
            Task completed
            {typeof response.result.confidence === 'number' && (
              <span className="ml-auto text-[13px] font-medium text-[#248A3D] tabular-nums">
                Confidence {Math.round(response.result.confidence * 100)}%
              </span>
            )}
          </div>
          {calls.length > 0 || results.length > 0 ? (
            <div className="mt-4 space-y-2">
              {calls.map((call, index) => (
                <div key={`${call.name}-${index}`} className="rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] px-3.5 py-2.5">
                  <div className="text-[13px] font-semibold text-[#1C1C1E]">{prettyToolName(call.name)}</div>
                  <pre className="mt-1 overflow-x-auto whitespace-pre-wrap text-[12px] leading-5 text-[#3C3C43]">
                    {JSON.stringify(call.arguments, null, 2)}
                  </pre>
                </div>
              ))}
              {results.map((result, index) => (
                <div key={`result-${index}`} className="rounded-xl border border-[#34C759]/25 bg-[#34C759]/5 px-3.5 py-2.5">
                  <div className="text-[13px] font-semibold text-[#248A3D]">Result {index + 1}</div>
                  <pre className="mt-1 overflow-x-auto whitespace-pre-wrap text-[12px] leading-5 text-[#3C3C43]">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-[14px] text-[#3C3C43]">
              Needle could not find a matching page action. Try one of the quick actions above.
            </p>
          )}
          {response.result.reasoning && (
            <p className="mt-4 text-[13px] leading-[1.45] text-[#6B7280]">{response.result.reasoning}</p>
          )}
          </section>
        </ScrollReveal>
      )}

      <p className="text-center text-[12px] leading-[1.45] text-[#6B7280]">
        Needle only modifies data belonging to your signed-in Linkos account. Attached images are converted to WebP and saved to your profile storage.
      </p>
    </main>
  );
};
