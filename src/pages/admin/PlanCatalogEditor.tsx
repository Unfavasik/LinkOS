import React, { useEffect, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { DEFAULT_PLAN_CATALOG, fetchAllPlans, type PlanCatalogEntry } from '../../lib/plans';
import { PANEL } from './AdminShared';

const inputClass = 'w-full rounded-lg border border-[#D1D1D6] bg-white px-3 py-2 text-[13px] text-[#1C1C1E] outline-none focus:border-[#007AFF]';
const fieldLabelClass = 'mb-1 block text-[12px] font-medium text-[#6B7280]';

export const PlanCatalogEditor: React.FC = () => {
  const { data: plans = DEFAULT_PLAN_CATALOG, mutate } = useSWR('admin-plan-catalog', fetchAllPlans);
  const { mutate: globalMutate } = useSWRConfig();
  const [drafts, setDrafts] = useState<Record<string, PlanCatalogEntry>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setDrafts(Object.fromEntries(plans.map((plan) => [plan.id, { ...plan, features: [...plan.features] }])));
  }, [plans]);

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
      features: draft.features,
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
      <div className="border-b border-[#E5E5EA] px-4 py-3.5">
        <h2 className="text-[15px] font-semibold text-[#1C1C1E]">Plan catalog settings</h2>
        <p className="mt-0.5 text-[12px] text-[#6B7280]">Edit public plan details, limits, feature bullets, and availability.</p>
      </div>
      {message && <p role="status" className={`mx-4 mt-3 rounded-lg px-3 py-2 text-[13px] ${message.kind === 'success' ? 'bg-[#ECFDF3] text-[#15803D]' : 'bg-[#FEF2F2] text-[#B91C1C]'}`}>{message.text}</p>}
      <div className="grid gap-4 p-4 xl:grid-cols-3">
        {plans.map((plan) => {
          const draft = drafts[plan.id] || plan;
          return (
            <fieldset key={plan.id} className="rounded-xl border border-[#E5E5EA] p-4">
              <legend className="px-1 text-[14px] font-semibold text-[#1C1C1E]">{plan.id.toUpperCase()} plan</legend>
              <div className="grid grid-cols-2 gap-3">
                <label className="col-span-2"><span className={fieldLabelClass}>Plan name</span><input className={inputClass} value={draft.name} onChange={(event) => updateDraft(plan, { name: event.target.value })} /></label>
                <label className="col-span-2"><span className={fieldLabelClass}>Tagline</span><input className={inputClass} value={draft.tagline} onChange={(event) => updateDraft(plan, { tagline: event.target.value })} /></label>
                <label><span className={fieldLabelClass}>Monthly price (₹)</span><input className={inputClass} type="number" min="0" value={draft.monthly_price} onChange={(event) => updateDraft(plan, { monthly_price: Number(event.target.value) || 0 })} /></label>
                <label><span className={fieldLabelClass}>Annual price (₹/year)</span><input className={inputClass} type="number" min="0" value={draft.yearly_price} onChange={(event) => { const yearly = Number(event.target.value) || 0; const discount = draft.monthly_price > 0 ? Math.max(0, Math.min(100, Math.round((1 - yearly / (draft.monthly_price * 12)) * 10000) / 100)) : 0; updateDraft(plan, { yearly_price: yearly, discount_percent: discount }); }} /></label>
                <label><span className={fieldLabelClass}>Discount (%)</span><input className={inputClass} type="number" min="0" max="100" value={draft.discount_percent} onChange={(event) => { const discount = Math.max(0, Math.min(100, Number(event.target.value) || 0)); updateDraft(plan, { discount_percent: discount, yearly_price: Math.round(draft.monthly_price * 12 * (1 - discount / 100)) }); }} /></label>
                <label><span className={fieldLabelClass}>Website limit (blank = unlimited)</span><input className={inputClass} type="number" min="0" value={draft.website_limit ?? ''} onChange={(event) => updateDraft(plan, { website_limit: event.target.value === '' ? null : Number(event.target.value) })} /></label>
                <label><span className={fieldLabelClass}>Product/catalog limit (blank = unlimited)</span><input className={inputClass} type="number" min="0" value={draft.product_limit ?? ''} onChange={(event) => updateDraft(plan, { product_limit: event.target.value === '' ? null : Number(event.target.value) })} /></label>
                <label><span className={fieldLabelClass}>Storage limit (MB, blank = unlimited)</span><input className={inputClass} type="number" min="0" value={draft.storage_limit_mb ?? ''} onChange={(event) => updateDraft(plan, { storage_limit_mb: event.target.value === '' ? null : Number(event.target.value) })} /></label>
                <label className="col-span-2"><span className={fieldLabelClass}>Features (one per line)</span><textarea className={`${inputClass} min-h-28 resize-y`} value={draft.features.join('\n')} onChange={(event) => updateDraft(plan, { features: event.target.value.split('\n').map((feature) => feature.trim()).filter(Boolean) })} /></label>
                <label className="col-span-2 flex items-center gap-2 text-[13px] text-[#3C3C43]"><input type="checkbox" checked={draft.is_active} onChange={(event) => updateDraft(plan, { is_active: event.target.checked })} />Active on public pricing</label>
              </div>
              <button type="button" onClick={() => savePlan(draft)} disabled={savingId === plan.id} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#007AFF] px-3 py-2 text-[13px] font-semibold text-white hover:bg-[#0066D6] disabled:opacity-50"><Save className="h-4 w-4" />{savingId === plan.id ? 'Saving…' : 'Save plan'}</button>
            </fieldset>
          );
        })}
      </div>
    </section>
  );
};
