'use client';

import React from 'react';
import {
  Users,
  Layers,
  Key,
  FileText,
  Activity,
  Plug,
} from 'lucide-react';
import { Reveal } from '@/components/ui/motion';

const FEATURES = [
  {
    icon: Users,
    badge: 'Per-Client Attribution',
    title: 'Bill Every Client Accurately',
    description: "Every request is attributed to its client and project server-side — never from a header a caller could forge — so you can invoice each client for exactly what they used, not an estimate.",
    highlight: 'CSV export filtered per client, ready to invoice',
  },
  {
    icon: Layers,
    badge: 'Atomic Pre-Flight Guardrails',
    title: 'Fail-Closed Budget Protection',
    description: 'Enforce a hard spending limit per client, per project, or per API key using atomic Redis Lua scripts — checked before the provider call goes out, not reported after the bill arrives.',
    highlight: 'Deterministic overage prevention under concurrent load',
  },
  {
    icon: Plug,
    badge: 'One Endpoint, Four Providers',
    title: 'OpenAI, Claude, Gemini & Groq',
    description: 'Route traffic across all four providers via a single, drop-in OpenAI-compatible proxy with sub-5ms latency overhead. BYOK — you keep your own keys.',
    highlight: '100% drop-in OpenAI SDK compatibility',
  },
  {
    icon: Key,
    badge: 'Envelope Key Vault',
    title: 'Encrypted Key Vault (AES-256-GCM)',
    description: 'Store master provider credentials encrypted at rest with two-tier envelope encryption. Issue virtual scoped keys without exposing upstream credentials.',
    highlight: 'Zero plaintext provider keys stored or leaked',
  },
  {
    icon: FileText,
    badge: 'Compliance Audit',
    title: 'Cryptographic Request Ledger',
    description: 'Every inference request is immutably recorded with client identity, project identity, model version, exact token counts, and verified dollar cost. Instant CSV export.',
    highlight: 'CSV export for internal and client audits',
  },
  {
    icon: Activity,
    badge: 'MCP · 9 Read-Only Tools',
    title: 'Ask Your Spend Data Directly',
    description: "Connect Claude Desktop or any MCP client to SpendGuard's MCP endpoint and query budget utilization, client spend, and usage trends live — no dashboard click-through required.",
    highlight: 'Read-only, organization-scoped, revocable keys',
  },
];

export function FeaturesGrid() {
  return (
    <section id="features" className="w-full py-20 px-4 sm:px-6 lg:px-8 max-w-310 mx-auto border-t border-parchment-border">
      {/* Section Header — Editorial */}
      <Reveal>
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-label font-mono uppercase tracking-wider text-[#F97316] bg-[#FFF0E5] border border-[#FCD9B8] px-3 py-1 rounded-full">
            Platform Architecture
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-inversion-dark mt-3">
            Built for Agencies Billing Multiple Clients
          </h2>
          <p className="mt-2 text-sm text-[#777B86] font-sans">
            Per-client attribution and budget enforcement, backed by multi-provider flexibility and complete cryptographic accountability.
          </p>
        </div>
      </Reveal>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {FEATURES.map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <Reveal key={idx} delay={(idx % 3) * 0.06}>
              <div className="bg-white rounded-field p-6 border border-parchment-border shadow-[0_1px_4px_rgba(0,0,0,0.02)] flex flex-col justify-between transition-colors hover:border-[#CDC7BC] h-full">
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-menu bg-parchment-ivory text-inversion-dark border border-parchment-border flex items-center justify-center">
                      <Icon className="w-4 h-4 text-[#F97316]" strokeWidth={2} />
                    </div>
                    <span className="text-caption font-mono text-[#666660] bg-parchment-ivory px-2.5 py-0.5 rounded-full border border-parchment-border">
                      {feat.badge}
                    </span>
                  </div>

                  <h3 className="font-serif text-base font-normal text-inversion-dark">{feat.title}</h3>

                  <p className="text-xs text-[#777B86] leading-relaxed font-sans">
                    {feat.description}
                  </p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-[#F0ECE6] text-label font-mono text-[#0D9488] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488]" />
                  <span>{feat.highlight}</span>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
