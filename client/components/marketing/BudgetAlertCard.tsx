'use client';

import React from 'react';
import { BellRing, CheckCircle2 } from 'lucide-react';

interface BudgetAlertCardProps {
  className?: string;
}

export function BudgetAlertCard({ className = '' }: BudgetAlertCardProps) {
  return (
    <div
      className={`w-full max-w-[340px] bg-white rounded-field border border-[#FFE0D2] p-4 shadow-[0_16px_36px_rgba(255,107,53,0.12),0_4px_12px_rgba(0,0,0,0.04)] animate-float-slow transition-all hover:border-[#F97316] ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-[#FFF0EA]">
        <div className="flex items-center gap-1.5 text-[#F97316]">
          <div className="w-5 h-5 rounded-control bg-[#FFF1EA] flex items-center justify-center">
            <BellRing className="w-3.5 h-3.5 text-[#F97316]" />
          </div>
          <span className="text-label font-extrabold tracking-wider uppercase">
            Budget Alert
          </span>
        </div>
        <span className="text-caption font-medium text-[#999999]">Just now</span>
      </div>

      {/* Body */}
      <div className="py-2.5">
        <p className="text-[12.5px] font-medium text-[#111111] leading-snug">
          <span className="font-semibold text-[#F97316]">Marketing Project</span> has used{' '}
          <span className="font-bold text-[#111111]">82%</span> of its monthly budget ($4,100 / $5,000).
        </p>

        {/* Progress bar visual */}
        <div className="w-full h-1.5 bg-[#FFF1EA] rounded-full mt-2 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-[#FF8A4C] to-[#F97316] rounded-full w-[82%]" />
        </div>
      </div>

      {/* Footer Row */}
      <div className="pt-2 border-t border-[#FFF0EA] flex items-center justify-between text-[10.5px]">
        <span className="text-[#777777] font-medium">Threshold: 80%</span>
        <span className="text-[#F97316] font-semibold flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3" />
          <span>Auto-synced</span>
        </span>
      </div>
    </div>
  );
}
