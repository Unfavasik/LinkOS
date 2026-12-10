import React, { useEffect, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { ChevronDown, ChevronUp, Plus, Save, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { DEFAULT_PLAN_CATALOG, fetchAllPlans, type PlanCatalogEntry } from '../../lib/plans';
import { PANEL } from './AdminShared';

const inputClass = 'w-full rounded-lg border border-[#D1D1D6] bg-white px-3 py-2 text-[13px] text-[#1C1C1E] outline-none focus:border-[#007AFF]';
const fieldLabelClass = 'mb-1 block text-[12px] font-medium text-[#6B7280]';

export const PlanCatalogEditor: React.FC = () => {
  const { data: plans = DEFAULT_PLAN_CATALOG, mutate } = useSWR('admin-plan-catalog', fetchAllPlans);
  const { mutate: globalMutate } = useSWRConfig();
  const [drafts, setDrafts] = useState<Record<string, PlanCatalogEntry>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [featureRemoveMode, setFeatureRemoveMode] = useState(false);
  const [selectedFeatureIndices, setSelectedFeatureIndices] = useState<number[]>([]);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setDrafts(Object.fromEntries(plans.map((plan) => [plan.id, { ...plan, features: [...plan.features] }])));
  }, [plans]);

  useEffect(() => {
    setFeatureRemoveMode(false);
    setSelectedFeatureIndices([]);
  }, [selectedId]);

  const updateDraft = (plan: PlanCatalogEntry, patch: Partial<PlanCatalogEntry>) => {
    setDrafts((current) => ({ ...current, [plan.id]: { ...(current[plan.id] || plan), ...patch } }));
  };

  const savePlan = async (plan: PlanCatalogEntry) => {
    if (!supabase) return;
    const draft = drafts[plan.id] || plan;
    setSavingId(plan.id);
    setMessage(null);
    const { error } = await supabase.from('plan_catalog').upsert({
      slug: draft.id,
      name: draft.name.trim(),
      description: draft.tagline.trim(),
      monthly_price: draft.monthly_price,
      yearly_price: draft.yearly_price,
      discount_percent: draft.discount_percent,
      website_limit: draft.website_limit,
      product_limit: draft.product_limit,
      data_limit_mb: draft.storage_limit_mb,
      features: draft.features.map((feature) => feature.trim()).filter(Boolean),
      is_active: draft.is_active,
      sort_order: draft.sort_order,
      updated_at: new Date().toISOString(),
    });
    setSavingId(null);
    if (error) {
      setMessage({ kind: 'error', text: `Couldn't save ${draft.name}: ${error.message}` });
      return;
    }
    await Promise.all([mutate(), globalMutate('public-plan-catalog')]);
    setMessage({ kind: 'success', text: `${draft.name} plan saved.` });
  };

  return (
    <section className={`${PANEL} mb-5 overflow-hidden`} aria-label="Plan catalog settings">
      <header className="border-b border-[#E5E5EA] px-4 py-3.5">
        <h2 className="text-[15px] font-semibold text-[#1C1C1E]">Plan catalog</h2>
        <p className="mt-0.5 text-[12px] text-[#6B7280]">Choose a plan to open its settings.</p>
      </header>
      {message && <p role="status" className={`mx-4 mt-3 rounded-lg px-3 py-2 text-[13px] ${message.kind === 'success' ? 'bg-[#ECFDF3] text-[#15803D]' : 'bg-[#FEF2F2] text-[#B91C1C]'}`}>{message.text}</p>}

      <section className="grid gap-2 p-3 sm:grid-cols-3" aria-label="Choose a plan to edit">
        {plans.map((plan) => {
          const draft = drafts[plan.id] || plan;
          const isSelected = selectedId === plan.id;
          return (
            <button
              key={plan.id}
              type="button"
              aria-expanded={isSelected}
              aria-controls="plan-editor-panel"
              onClick={() => setSelectedId((current) => current === plan.id ? null : plan.id)}
              className={`rounded-xl border p-3 text-left transition-colors ${isSelected ? 'border-[#007AFF] bg-[#F2F8FF] ring-1 ring-[#007AFF]/20' : 'border-[#E5E5EA] bg-white hover:border-[#C7C7CC]'}`}
            >
              <span className="flex items-start justify-between gap-2">
                <span>
                  <span className="block text-[14px] font-semibold text-[#1C1C1E]">{draft.name}</span>
                  <span className="mt-0.5 block text-[12px] text-[#6B7280]">{draft.monthly_price === 0 ? 'Free forever' : `₹${draft.monthly_price.toLocaleString('en-IN')} / month`}</span>
                  <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${draft.is_active ? 'bg-[#ECFDF3] text-[#15803D]' : 'bg-[#F2F2F7] text-[#6B7280]'}`}>{draft.is_active ? 'Active' : 'Inactive'}</span>
                </span>
                {isSelected ? <ChevronUp className="mt-0.5 h-4 w-4 shrink-0 text-[#007AFF]" aria-hidden="true" /> : <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-[#6B7280]" aria-hidden="true" />}
              </span>
            </button>
          );
        })}
      </section>

      {selectedId && plans.find((plan) => plan.id === selectedId) && (() => {
        const plan = plans.find((entry) => entry.id === selectedId)!;
        const draft = drafts[plan.id] || plan;
        return (
          <fieldset id="plan-editor-panel" className="mx-3 mb-3 rounded-xl border border-[#E5E5EA] p-4 sm:mx-4 sm:mb-4">
            <legend className="px-1 text-[14px] font-semibold text-[#1C1C1E]">Edit {draft.name}</legend>
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label={`${draft.name} plan fields`}>
              <label className="sm:col-span-2"><span className={fieldLabelClass}>Plan name</span><input className={inputClass} value={draft.name} onChange={(event) => updateDraft(plan, { name: event.target.value })} /></label>
              <label className="sm:col-span-2"><span className={fieldLabelClass}>Tagline</span><input className={inputClass} value={draft.tagline} onChange={(event) => updateDraft(plan, { tagline: event.target.value })} /></label>
              <label><span className={fieldLabelClass}>Monthly price (₹)</span><input className={inputClass} type="number" min="0" value={draft.monthly_price} onChange={(event) => updateDraft(plan, { monthly_price: Number(event.target.value) || 0 })} /></label>
              <label><span className={fieldLabelClass}>Annual price (₹/year)</span><input className={inputClass} type="number" min="0" value={draft.yearly_price} onChange={(event) => { const yearly = Number(event.target.value) || 0; const discount = draft.monthly_price > 0 ? Math.max(0, Math.min(100, Math.round((1 - yearly / (draft.monthly_price * 12)) * 10000) / 100)) : 0; updateDraft(plan, { yearly_price: yearly, discount_percent: discount }); }} /></label>
              <label><span className={fieldLabelClass}>Discount (%)</span><input className={inputClass} type="number" min="0" max="100" value={draft.discount_percent} onChange={(event) => { const discount = Math.max(0, Math.min(100, Number(event.target.value) || 0)); updateDraft(plan, { discount_percent: discount, yearly_price: Math.round(draft.monthly_price * 12 * (1 - discount / 100)) }); }} /></label>
              <label><span className={fieldLabelClass}>Website limit (blank = unlimited)</span><input className={inputClass} type="number" min="0" value={draft.website_limit ?? ''} onChange={(event) => updateDraft(plan, { website_limit: event.target.value === '' ? null : Number(event.target.value) })} /></label>
              <label><span className={fieldLabelClass}>Product/catalog limit (blank = unlimited)</span><input className={inputClass} type="number" min="0" value={draft.product_limit ?? ''} onChange={(event) => updateDraft(plan, { product_limit: event.target.value === '' ? null : Number(event.target.value) })} /></label>
              <label><span className={fieldLabelClass}>Storage limit (MB, blank = unlimited)</span><input className={inputClass} type="number" min="0" value={draft.storage_limit_mb ?? ''} onChange={(event) => updateDraft(plan, { storage_limit_mb: event.target.value === '' ? null : Number(event.target.value) })} /></label>
              <div className="sm:col-span-2">
                <span className={fieldLabelClass}>Features</span>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateDraft(plan, { features: [...draft.features, ''] })}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#007AFF] px-3 py-1.5 text-[12px] font-medium text-[#007AFF] hover:bg-[#F2F8FF]"
                  ><Plus className="h-3.5 w-3.5" />Add feature</button>
                  <button
                    type="button"
                    aria-pressed={featureRemoveMode}
                    onClick={() => { setFeatureRemoveMode((current) => !current); setSelectedFeatureIndices([]); }}
                    className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[12px] font-medium ${featureRemoveMode ? 'border-[#D92D20] bg-[#FEF2F2] text-[#B91C1C]' : 'border-[#D1D1D6] text-[#4B5563] hover:bg-[#F9FAFB]'}`}
                  ><Trash2 className="h-3.5 w-3.5" />{featureRemoveMode ? 'Exit remove mode' : 'Remove mode'}</button>
                  {featureRemoveMode && selectedFeatureIndices.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        updateDraft(plan, { features: draft.features.filter((_, index) => !selectedFeatureIndices.includes(index)) });
                        setSelectedFeatureIndices([]);
                      }}
                      className="rounded-lg bg-[#D92D20] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#B91C1C]"
                    >Remove selected ({selectedFeatureIndices.length})</button>
                  )}
                </div>
                <div className="space-y-2" role="group" aria-label={`${draft.name} features`}>
                  {draft.features.map((feature, index) => (
                    <div key={`${plan.id}-feature-${index}`} className="flex items-center gap-2">
                      {featureRemoveMode && (
                        <input
                          type="checkbox"
                          aria-label={`Select feature ${feature || index + 1} for removal`}
                          checked={selectedFeatureIndices.includes(index)}
                          onChange={(event) => setSelectedFeatureIndices((current) => event.target.checked ? [...current, index] : current.filter((selected) => selected !== index))}
                        />
                      )}
                      <input
                        className={inputClass}
                        aria-label={`Feature ${index + 1}`}
                        placeholder="Enter a feature"
                        value={feature}
                        onChange={(event) => updateDraft(plan, { features: draft.features.map((current, featureIndex) => featureIndex === index ? event.target.value : current) })}
                      />
                    </div>
                  ))}
                  {draft.features.length === 0 && <p className="text-[12px] text-[#6B7280]">No features yet. Select Add feature to create one.</p>}
                </div>
              </div>
              <label className="sm:col-span-2 flex items-center gap-2 text-[13px] text-[#3C3C43]"><input type="checkbox" checked={draft.is_active} onChange={(event) => updateDraft(plan, { is_active: event.target.checked })} />Active on public pricing</label>
            </section>
            <button type="button" onClick={() => savePlan(draft)} disabled={savingId === plan.id} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#007AFF] px-3 py-2 text-[13px] font-semibold text-white hover:bg-[#0066D6] disabled:opacity-50"><Save className="h-4 w-4" />{savingId === plan.id ? 'Saving…' : 'Save plan'}</button>
          </fieldset>
        );
      })()}
    </section>
  );
};
