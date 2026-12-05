'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check, ArrowRight, X, CheckCircle2 } from 'lucide-react';
import { Tip } from '@/components/ui/tooltip';
import { Reveal } from '@/components/ui/motion';

interface PlanFeature {
  text: string;
  badge?: string;
}

interface Plan {
  id: string;
  name: string;
  badge: string;
  description: string;
  features: PlanFeature[];
  ctaText: string;
  popular: boolean;
  isEnterpriseModal?: boolean;
}

// Matches founder/beta/BETA_OFFER.md exactly — this beta has no price, no paid tiers, and no
// committed trial period. These three columns are the beta's actual included / partial / excluded
// scope, not pricing tiers; do not reintroduce dollar amounts here without a real pricing decision.
const PLANS: Plan[] = [
  {
    id: 'live-verified',
    name: 'Live-Verified Today',
    badge: 'Included',
    description: 'What you can rely on in production during this beta.',
    features: [
      { text: 'Gemini gateway — streaming & non-streaming, Docker-verified' },
      { text: 'Per-client and per-project hard budget enforcement' },
      { text: 'Agency/client hierarchy, per-client spend reports, invoicing-evidence CSV export' },
      { text: 'MCP integration (read-only, 9 tools)' },
      { text: 'Tenant isolation — independently audited, 16 regression tests' },
    ],
    ctaText: 'Request Beta Access',
    popular: true,
  },
  {
    id: 'partial',
    name: 'Included, Not Yet Verified',
    badge: 'Use With Caution',
    description: "Implemented and adapter-tested, but not independently verified against the real provider the same way Gemini is.",
    features: [
      { text: 'OpenAI gateway support' },
      { text: 'Anthropic gateway support' },
      { text: 'Groq gateway support', badge: 'API-level tested' },
      { text: "Don't route production client traffic through these three expecting Gemini's verification level" },
    ],
    ctaText: 'Request Beta Access',
    popular: false,
  },
  {
    id: 'not-included',
    name: 'Not Included in This Beta',
    badge: 'Out of Scope',
    description: 'Stated plainly so there are no surprises.',
    features: [
      { text: 'No invoice generation or accounting-software integration — reporting only' },
      { text: 'No client-facing portal or client logins' },
      { text: 'No managed inference or SpendGuard credits — BYOK, you pay providers directly' },
      { text: 'No SpendGuard-hosted environment — self-hosted via Docker Compose only' },
    ],
    ctaText: 'Enterprise / High-Volume Interest',
    popular: false,
    isEnterpriseModal: true,
  },
];

export function PricingSection() {
  const [showSalesModal, setShowSalesModal] = useState(false);
  const [salesName, setSalesName] = useState('');
  const [salesEmail, setSalesEmail] = useState('');
  const [salesCompany, setSalesCompany] = useState('');
  const [salesSpend, setSalesSpend] = useState('$50,000+/mo');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSalesSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!salesName || !salesEmail) return;
    // No backend lead-capture endpoint exists yet — route through the same support address
    // already used elsewhere in the app (see HelpCenterModal) rather than silently dropping the
    // submission, and be honest below that this opens an email draft, not a guaranteed callback.
    const subject = `Enterprise / high-volume interest — ${salesCompany || 'SpendGuard beta'}`;
    const body = `Name: ${salesName}\nWork email: ${salesEmail}\nCompany: ${salesCompany}\nEstimated monthly AI spend: ${salesSpend}`;
    window.location.href = `mailto:support@dattreo.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setIsSubmitted(true);
  };

  return (
    <section id="pricing" className="w-full py-20 px-4 sm:px-6 lg:px-8 max-w-310 mx-auto border-t border-parchment-border">
      {/* Header — Editorial */}
      <Reveal>
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-label font-mono uppercase tracking-wider text-[#F97316] bg-[#FFF0E5] border border-[#FCD9B8] px-3 py-1 rounded-full">
            Free, Invitation-Only Beta
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-inversion-dark mt-3">
            No Price Set Yet — Free During This Beta
          </h2>
          <p className="mt-2 text-sm text-[#777B86] font-sans">
            BYOK — you keep your own provider keys and pay providers directly; SpendGuard charges
            nothing during this beta. A future paid tier is only a reasoned hypothesis, not a
            commitment. Here&apos;s exactly what&apos;s live-verified, what&apos;s partial, and what&apos;s out of scope.
          </p>
        </div>
      </Reveal>

      {/* Plan Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANS.map((plan, idx) => {
          return (
            <Reveal key={plan.id} delay={idx * 0.08} className="h-full">
            <div
              className={`flex flex-col justify-between p-7 rounded-field bg-white transition-all h-full ${
                plan.popular
                  ? 'border-2 border-[#F97316] shadow-[0_4px_20px_rgba(255,107,53,0.08)] relative'
                  : 'border border-parchment-border shadow-[0_2px_8px_rgba(0,0,0,0.02)]'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg font-normal text-inversion-dark">{plan.name}</h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-caption font-mono ${
                    plan.popular
                      ? 'bg-[#F97316] text-white font-semibold'
                      : 'bg-parchment-ivory text-[#666660] border border-parchment-border'
                  }`}>
                    {plan.badge}
                  </span>
                </div>

                <p className="text-xs text-[#777B86] leading-relaxed min-h-[32px] font-sans">
                  {plan.description}
                </p>

                <div className="pt-5 border-t border-[#F0ECE6] space-y-2.5">
                  {plan.features.map((feat, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-inversion-dark">
                      {plan.id === 'not-included' ? (
                        <X className="w-3.5 h-3.5 text-[#888882] shrink-0 mt-0.5" strokeWidth={2.5} />
                      ) : (
                        <Check className="w-3.5 h-3.5 text-[#0D9488] shrink-0 mt-0.5" strokeWidth={2.5} />
                      )}
                      <div className="flex items-center gap-1.5 font-sans">
                        <span>{feat.text}</span>
                        {feat.badge && (
                          <span className="text-micro px-1.5 py-0.2 rounded-full bg-parchment-ivory text-[#777B86] border border-parchment-border font-mono">
                            {feat.badge}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-[#F0ECE6]">
                {plan.isEnterpriseModal ? (
                  <button
                    type="button"
                    onClick={() => setShowSalesModal(true)}
                    className="w-full py-3 px-5 rounded-full text-center font-semibold text-xs bg-inversion-dark hover:bg-[#2A2A28] text-white transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span>{plan.ctaText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <Link
                    href="/register"
                    className={`w-full py-3 px-5 rounded-full text-center font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 ${
                      plan.popular
                        ? 'bg-[#F97316] hover:bg-[#EA580C] text-white shadow-2xs'
                        : 'bg-parchment-ivory hover:bg-[#F2F2F3] text-inversion-dark border border-parchment-border'
                    }`}
                  >
                    <span>{plan.ctaText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
            </Reveal>
          );
        })}
      </div>

      {/* Enterprise Qualification Modal */}
      {showSalesModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-parchment-ivory rounded-card max-w-lg w-full p-6 border border-parchment-border shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-parchment-border">
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-lg font-normal text-inversion-dark">Enterprise &amp; High-Volume Interest</h3>
              </div>
              <Tip label="Close">
                <button aria-label="Close"
                type="button"
                onClick={() => { setShowSalesModal(false); setIsSubmitted(false); }}
                className="p-1.5 text-[#888882] hover:text-inversion-dark rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
              </Tip>
            </div>

            {isSubmitted ? (
              <div className="p-6 text-center space-y-3 bg-[#F0FDF4] rounded-field border border-[#BBF7D0]">
                <CheckCircle2 className="w-7 h-7 text-[#0D9488] mx-auto" />
                <h4 className="font-serif text-base font-normal text-[#0D9488]">Email Draft Opened</h4>
                <p className="text-xs text-[#134E4A] leading-relaxed">
                  Your email client should have opened a draft to support@dattreo.com with your
                  details filled in — review it and hit send, and we&apos;ll get back to you.
                </p>
                <button
                  type="button"
                  onClick={() => { setShowSalesModal(false); setIsSubmitted(false); }}
                  className="px-5 py-2 bg-[#0D9488] text-white font-semibold text-xs rounded-full shadow-2xs"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSalesSubmit} className="space-y-4 text-xs">
                <p className="text-[#777B86] leading-relaxed">
                  This beta is self-hosted via Docker Compose only — no hosted deployment exists
                  yet. If you&apos;re evaluating this for high-volume or enterprise use (dedicated
                  deployment, SSO/directory sync, a custom SLA), tell us about your use case below
                  and we&apos;ll follow up as those capabilities are prioritized.
                </p>

                <div>
                  <label className="font-semibold text-inversion-dark block mb-1.5">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={salesName}
                    onChange={(e) => setSalesName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-field border border-parchment-border text-xs text-inversion-dark bg-white focus:outline-none focus:border-[#F97316]"
                    placeholder="e.g. Alex Rivera"
                  />
                </div>

                <div>
                  <label className="font-semibold text-inversion-dark block mb-1.5">Work Email *</label>
                  <input
                    type="email"
                    required
                    value={salesEmail}
                    onChange={(e) => setSalesEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-field border border-parchment-border text-xs text-inversion-dark bg-white focus:outline-none focus:border-[#F97316]"
                    placeholder="alex@company.com"
                  />
                </div>

                <div>
                  <label className="font-semibold text-inversion-dark block mb-1.5">Company & Domain *</label>
                  <input
                    type="text"
                    required
                    value={salesCompany}
                    onChange={(e) => setSalesCompany(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-field border border-parchment-border text-xs text-inversion-dark bg-white focus:outline-none focus:border-[#F97316]"
                    placeholder="e.g. Acme Corp"
                  />
                </div>

                <div>
                  <label className="font-semibold text-inversion-dark block mb-1.5">Monthly AI Spend Estimate</label>
                  <select
                    value={salesSpend}
                    onChange={(e) => setSalesSpend(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-field border border-parchment-border text-xs text-inversion-dark bg-white focus:outline-none focus:border-[#F97316]"
                  >
                    <option>$10,000 – $50,000 / month</option>
                    <option>$50,000 – $250,000 / month</option>
                    <option>$250,000+ / month</option>
                  </select>
                </div>

                <div className="pt-3 border-t border-parchment-border flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowSalesModal(false)}
                    className="px-4 py-2 rounded-full font-semibold text-[#777B86] hover:bg-[#F2F2F3] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] shadow-2xs transition-colors"
                  >
                    Submit Request
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
