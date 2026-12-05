'use client';

import React from 'react';
import { Key, Terminal, ShieldCheck } from 'lucide-react';
import { Reveal } from '@/components/ui/motion';

const STEPS = [
  {
    step: '01',
    title: 'Connect Keys, Add Clients, Set Budgets',
    description: 'Add your provider keys to the envelope encryption vault, create a client and project for each engagement, and assign a hard monthly spending cap per client.',
    icon: Key,
    snippet: 'spendguard client create --name "acme-corp" --budget 3000',
  },
  {
    step: '02',
    title: 'Drop In 1-Line Base URL',
    description: 'Change the baseURL in your existing OpenAI or Anthropic SDK to the SpendGuard gateway endpoint. No code refactoring or schema migrations required.',
    icon: Terminal,
    snippet: 'const client = new OpenAI({ baseURL: "https://gateway.spendguard.ai/v1" });',
  },
  {
    step: '03',
    title: 'Enforce Atomic Governance',
    description: 'Every inference call executes an atomic Lua reservation, token costs are calculated in real time, and overage requests fail closed before bills happen.',
    icon: ShieldCheck,
    snippet: '✓ Sub-5ms check · Warning at 80% · Fail-closed at 100%',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="w-full py-16 px-4 sm:px-6 lg:px-8 max-w-310 mx-auto">
      <div className="bg-white rounded-field border border-parchment-border p-8 sm:p-12 shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
        {/* Header — Editorial */}
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-label font-mono uppercase tracking-wider text-[#F97316] bg-[#FFF0E5] border border-[#FCD9B8] px-3 py-1 rounded-full">
              Integration Workflow
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-inversion-dark mt-3">
              3-Step Developer Integration
            </h2>
            <p className="mt-2 text-sm text-[#777B86] font-sans">
              Zero infrastructure rewrites. Swap your API base URL and gain immediate enterprise FinOps controls.
            </p>
          </div>
        </Reveal>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            return (
              <Reveal key={idx} delay={idx * 0.08}>
                <div className="bg-parchment-ivory rounded-menu p-6 border border-parchment-border flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-2xl font-serif font-normal text-[#F97316]">
                        {s.step}
                      </span>
                      <div className="w-9 h-9 rounded-control bg-white border border-parchment-border text-inversion-dark flex items-center justify-center">
                        <Icon className="w-4 h-4 text-[#F97316]" strokeWidth={2} />
                      </div>
                    </div>

                    <h3 className="font-serif text-base font-normal text-inversion-dark mb-2">
                      {s.title}
                    </h3>

                    <p className="text-xs text-[#777B86] leading-relaxed mb-4 font-sans">
                      {s.description}
                    </p>
                  </div>

                  <div className="p-3 bg-inversion-dark rounded-control border border-[#2A2A28] text-label font-mono text-[#D6D6D0] overflow-x-auto">
                    <code>{s.snippet}</code>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
