import React, { useEffect, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { Check, ChevronDown, ChevronUp, Plus, Save, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { DEFAULT_PLAN_CATALOG, fetchAllPlans, type PlanCatalogEntry } from '../../lib/plans';
import { PANEL } from './AdminShared';

const inputClass = 'w-full rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15';
const labelClass = 'mb-1.5 block text-[12px] font-semibold text-[#374151]';
const helperClass = 'mt-1.5 text-[11px] leading-4 text-[#6B7280]';
const formatINR = (amount: number) => `₹${Math.round(amount).toLocaleString('en-IN')}`;

export const PlanCatalogEditor: React.FC = () => {
  const { data: plans = DEFAULT_PLAN_CATALOG, mutate } = useSWR('admin-plan-catalog', fetchAllPlans);
  const { mutate: globalMutate } = useSWRConfig();
  const [drafts, setDrafts] = useState<Record<string, PlanCatalogEntry>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setDrafts(Object.fromEntries(plans.map((plan) => [plan.id, { ...plan, features: [...plan.features] }])));
  }, [plans]);

  const updateDraft = (plan: PlanCatalogEntry, patch: Partial<PlanCatalogEntry>) => {
    setDrafts((current) => ({ ...current, [plan.id]: { ...(current[plan.id] || plan), ...patch } }));
  };

  const setMonthlyPrice = (plan: PlanCatalogEntry, rawValue: string) => {
    const draft = drafts[plan.id] || plan;
    const monthly = Math.max(0, Number(rawValue) || 0);
    const annual = Math.round(monthly * 12 * (1 - draft.discount_percent / 100));
    updateDraft(plan, { monthly_price: monthly, yearly_price: annual });
  };

  const setMonthlyDiscount = (plan: PlanCatalogEntry, rawValue: string) => {
    const discount = Math.max(0, Math.min(100, Number(rawValue) || 0));
    updateDraft(plan, { monthly_discount_percent: discount });
  };

  const setYearlyPrice = (plan: PlanCatalogEntry, rawValue: string) => {
    const draft = drafts[plan.id] || plan;
    const yearly = Math.max(0, Number(rawValue) || 0);
    const listTotal = draft.monthly_price * 12;
    const discount = listTotal > 0 ? Math.max(0, Math.min(100, Math.round((1 - yearly / listTotal) * 10000) / 100)) : 0;
    updateDraft(plan, { yearly_price: yearly, discount_percent: discount });
  };

  const setYearlyDiscount = (plan: PlanCatalogEntry, rawValue: string) => {
    const draft = drafts[plan.id] || plan;
    const discount = Math.max(0, Math.min(100, Number(rawValue) || 0));
    updateDraft(plan, {
      discount_percent: discount,
      yearly_price: Math.round(draft.monthly_price * 12 * (1 - discount / 100)),
    });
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
      monthly_discount_percent: draft.monthly_discount_percent,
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

  const selectedPlan = plans.find((plan) => plan.id === selectedId);
  const selectedDraft = selectedPlan ? drafts[selectedPlan.id] || selectedPlan : null;
  const annualListPrice = selectedDraft ? selectedDraft.monthly_price * 12 : 0;
  const annualSavings = selectedDraft ? Math.max(0, annualListPrice - selectedDraft.yearly_price) : 0;

  return (
    <section className={`${PANEL} mb-5 overflow-hidden`} aria-label="Plan catalog settings">
      <header className="border-b border-[#E5E7EB] px-4 py-4 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-[#111827]">Plan catalog</h2>
            <p className="mt-1 text-[12px] text-[#6B7280]">Choose a plan to manage its pricing, limits, and benefits.</p>
          </div>
          <span className="rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-medium text-[#4B5563]">{plans.length} plans</span>
        </div>
      </header>

      {message && <p role="status" className={`mx-4 mt-3 rounded-xl px-3.5 py-2.5 text-[13px] sm:mx-5 ${message.kind === 'success' ? 'bg-[#ECFDF3] text-[#15803D]' : 'bg-[#FEF2F2] text-[#B91C1C]'}`}>{message.text}</p>}

      <section className="grid gap-2.5 p-3 sm:grid-cols-3 sm:p-4" aria-label="Choose a plan to edit">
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
              className={`rounded-xl border p-3.5 text-left transition-all ${isSelected ? 'border-[#2563EB] bg-[#EFF6FF] shadow-sm ring-1 ring-[#2563EB]/15' : 'border-[#E5E7EB] bg-white hover:border-[#C7CDD6] hover:bg-[#FAFAFB]'}`}
            >
              <span className="flex items-start justify-between gap-2">
                <span>
                  <span className="block text-[14px] font-semibold text-[#111827]">{draft.name}</span>
                  <span className="mt-1 block text-[12px] text-[#6B7280]">{draft.monthly_price === 0 ? 'Free forever' : `${formatINR(Math.round(draft.monthly_price * (1 - draft.monthly_discount_percent / 100)))} / month`}</span>
                  <span className={`mt-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${draft.is_active ? 'bg-[#ECFDF3] text-[#15803D]' : 'bg-[#F3F4F6] text-[#6B7280]'}`}><span className={`h-1.5 w-1.5 rounded-full ${draft.is_active ? 'bg-[#16A34A]' : 'bg-[#9CA3AF]'}`} />{draft.is_active ? 'Active' : 'Inactive'}</span>
                </span>
                {isSelected ? <ChevronUp className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" /> : <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-[#6B7280]" aria-hidden="true" />}
              </span>
            </button>
          );
        })}
      </section>

      {selectedPlan && selectedDraft && (
        <fieldset id="plan-editor-panel" className="mx-3 mb-3 rounded-2xl border border-[#E5E7EB] bg-[#FAFAFB] p-4 sm:mx-4 sm:mb-4 sm:p-5">
          <legend className="px-1 text-[14px] font-semibold text-[#111827]">Edit {selectedDraft.name}</legend>
          <div className="space-y-5">
            <section className="rounded-xl border border-[#E5E7EB] bg-white p-4" aria-label="Plan details">
              <div className="mb-3">
                <h3 className="text-[13px] font-semibold text-[#111827]">Plan details</h3>
                <p className={helperClass}>Set the name customers see and whether this plan is available.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label><span className={labelClass}>Plan name</span><input className={inputClass} value={selectedDraft.name} onChange={(event) => updateDraft(selectedPlan, { name: event.target.value })} /></label>
                <label><span className={labelClass}>Short description</span><input className={inputClass} value={selectedDraft.tagline} onChange={(event) => updateDraft(selectedPlan, { tagline: event.target.value })} /></label>
                <label className="sm:col-span-2 flex items-center justify-between rounded-xl border border-[#E5E7EB] px-3.5 py-3">
                  <span><span className="block text-[13px] font-medium text-[#111827]">Show on public pricing</span><span className="mt-0.5 block text-[11px] text-[#6B7280]">Inactive plans stay hidden from customers.</span></span>
                  <input className="h-4 w-4 accent-[#2563EB]" type="checkbox" checked={selectedDraft.is_active} onChange={(event) => updateDraft(selectedPlan, { is_active: event.target.checked })} aria-label="Show plan on public pricing" />
                </label>
              </div>
            </section>

            <section className="rounded-xl border border-[#E5E7EB] bg-white p-4" aria-label="Plan billing and pricing">
              <div className="mb-3">
                <h3 className="text-[13px] font-semibold text-[#111827]">Billing & pricing</h3>
                <p className={helperClass}>Enter the monthly rate. The annual list total is calculated automatically; change the yearly price or discount to set the offer.</p>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] p-3.5">
                  <div className="mb-3 flex items-center justify-between"><span className="text-[12px] font-semibold uppercase tracking-wide text-[#4B5563]">Monthly billing</span><span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[#6B7280]">Billed monthly</span></div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label><span className={labelClass}>Monthly list price</span><span className="relative block"><span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-[#6B7280]">₹</span><input className={`${inputClass} pl-8`} type="number" min="0" step="1" value={selectedDraft.monthly_price} onChange={(event) => setMonthlyPrice(selectedPlan, event.target.value)} /></span></label>
                    <label><span className={labelClass}>Monthly discount</span><span className="relative block"><input className={`${inputClass} pr-8`} type="number" min="0" max="100" step="0.5" value={selectedDraft.monthly_discount_percent} onChange={(event) => setMonthlyDiscount(selectedPlan, event.target.value)} /><span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[14px] text-[#6B7280]">%</span></span></label>
                  </div>
                  <p className="mt-3 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2.5 text-[12px] text-[#374151]">Monthly charge: <strong>{formatINR(selectedDraft.monthly_price * (1 - selectedDraft.monthly_discount_percent / 100))}</strong>{selectedDraft.monthly_discount_percent > 0 && <span className="ml-1 text-[#15803D]">({selectedDraft.monthly_discount_percent}% off)</span>}</p>
                </div>

                <div className="rounded-xl border border-[#BFDBFE] bg-[#F8FBFF] p-3.5">
                  <div className="mb-3 flex items-center justify-between"><span className="text-[12px] font-semibold uppercase tracking-wide text-[#1D4ED8]">Annual billing</span><span className="rounded-full bg-[#DBEAFE] px-2 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">Billed yearly</span></div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label><span className={labelClass}>Yearly total</span><span className="relative block"><span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-[#6B7280]">₹</span><input className={`${inputClass} pl-8`} type="number" min="0" step="1" value={selectedDraft.yearly_price} onChange={(event) => setYearlyPrice(selectedPlan, event.target.value)} /></span></label>
                    <label><span className={labelClass}>Yearly discount</span><span className="relative block"><input className={`${inputClass} pr-8`} type="number" min="0" max="100" step="0.5" value={selectedDraft.discount_percent} onChange={(event) => setYearlyDiscount(selectedPlan, event.target.value)} /><span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[14px] text-[#6B7280]">%</span></span></label>
                  </div>
                  <div className="mt-3 rounded-lg border border-[#DBEAFE] bg-white px-3 py-2.5">
                    <p className="text-[11px] text-[#6B7280]">{formatINR(selectedDraft.monthly_price)} × 12 months = <span className="font-medium text-[#374151]">{formatINR(annualListPrice)}</span> before discount</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[12px] font-semibold text-[#15803D]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />Customer saves {formatINR(annualSavings)}{annualSavings > 0 ? ` (${selectedDraft.discount_percent}%)` : ''} per year
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-[#E5E7EB] bg-white p-4" aria-label="Plan usage limits">
              <div className="mb-3">
                <h3 className="text-[13px] font-semibold text-[#111827]">Usage limits</h3>
                <p className={helperClass}>Leave a limit blank for unlimited usage. Use 0 to block that resource.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] p-3"><span className={labelClass}>Business pages</span><input className={inputClass} type="number" min="0" placeholder="Unlimited" value={selectedDraft.website_limit ?? ''} onChange={(event) => updateDraft(selectedPlan, { website_limit: event.target.value === '' ? null : Number(event.target.value) })} /><span className={helperClass}>Number of websites/pages</span></label>
                <label className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] p-3"><span className={labelClass}>Products & services</span><input className={inputClass} type="number" min="0" placeholder="Unlimited" value={selectedDraft.product_limit ?? ''} onChange={(event) => updateDraft(selectedPlan, { product_limit: event.target.value === '' ? null : Number(event.target.value) })} /><span className={helperClass}>Maximum catalog items</span></label>
                <label className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] p-3"><span className={labelClass}>Storage</span><span className="relative block"><input className={`${inputClass} pr-12`} type="number" min="0" placeholder="Unlimited" value={selectedDraft.storage_limit_mb ?? ''} onChange={(event) => updateDraft(selectedPlan, { storage_limit_mb: event.target.value === '' ? null : Number(event.target.value) })} /><span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] text-[#6B7280]">MB</span></span><span className={helperClass}>Maximum uploaded data</span></label>
              </div>
            </section>

            <section className="rounded-xl border border-[#E5E7EB] bg-white p-4" aria-label="Plan features">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div><h3 className="text-[13px] font-semibold text-[#111827]">Included features</h3><p className={helperClass}>Each feature appears as a separate benefit on the pricing page.</p></div>
                <button type="button" onClick={() => updateDraft(selectedPlan, { features: [...selectedDraft.features, ''] })} className="inline-flex items-center gap-1.5 rounded-lg border border-[#2563EB] bg-white px-3 py-2 text-[12px] font-semibold text-[#1D4ED8] transition hover:bg-[#EFF6FF]"><Plus className="h-3.5 w-3.5" />Add feature</button>
              </div>
              <div className="space-y-2">
                {selectedDraft.features.map((feature, index) => (
                  <div key={`${selectedPlan.id}-feature-${index}`} className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] p-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[11px] font-semibold text-[#6B7280]">{String(index + 1).padStart(2, '0')}</span>
                    <input className={`${inputClass} border-transparent bg-transparent px-2 py-2 focus:border-[#2563EB] focus:bg-white`} aria-label={`Feature ${index + 1}`} placeholder="Type a plan benefit" value={feature} onChange={(event) => updateDraft(selectedPlan, { features: selectedDraft.features.map((item, itemIndex) => itemIndex === index ? event.target.value : item) })} />
                    <button type="button" aria-label={`Remove feature ${index + 1}`} onClick={() => updateDraft(selectedPlan, { features: selectedDraft.features.filter((_, itemIndex) => itemIndex !== index) })} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#9CA3AF] transition hover:bg-[#FEF2F2] hover:text-[#B91C1C]"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
                {selectedDraft.features.length === 0 && <p className="rounded-xl border border-dashed border-[#D1D5DB] px-4 py-6 text-center text-[12px] text-[#6B7280]">No features yet. Add a feature to start the list.</p>}
              </div>
            </section>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4">
            <p className="text-[11px] text-[#6B7280]">Remember to save your changes to publish them.</p>
            <button type="button" onClick={() => savePlan(selectedDraft)} disabled={savingId === selectedPlan.id} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"><Save className="h-4 w-4" />{savingId === selectedPlan.id ? 'Saving…' : 'Save changes'}</button>
          </div>
        </fieldset>
      )}
    </section>
  );
};
