'use client';

import { getUsageColor } from '@/lib/usage-color';
import { useState } from 'react';
import { Plus, Settings2, Archive, ArchiveRestore, X, Building2 } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { authFetch, readApiError } from '@/lib/auth-fetch';
import { useEscapeToClose, ConfirmDialog, useToast } from '@/components/ui/feedback';
import { Badge } from '@/components/ui/Badge';
import { NumberInput } from '@/components/ui/NumberInput';
import { BUDGET_USD, MARKUP_PERCENT, isNumberInRange } from '@/lib/limits';
import { Tip } from '@/components/ui/tooltip';

export interface ClientItem {
  id: string;
  name: string;
  slug: string;
  budgetMonthly: number | null;
  markupPercent: number | null;
  isActive: boolean;
  projectCount: number;
  requestCount: number;
  currentMonthlySpend: number;
  currentMonthlyBillable: number;
  utilizationPct: number | null;
}

interface ClientsViewProps {
  clients: ClientItem[];
  onRefresh: () => void;
}

export function ClientsView({ clients, onRefresh }: ClientsViewProps) {
  const toast = useToast();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientItem | null>(null);
  useEscapeToClose(showCreateModal, () => setShowCreateModal(false));
  useEscapeToClose(editingClient !== null, () => setEditingClient(null));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [hasBudget, setHasBudget] = useState(false);
  const [budgetMonthly, setBudgetMonthly] = useState('1000');
  const [hasMarkup, setHasMarkup] = useState(false);
  const [markupPercent, setMarkupPercent] = useState('20');

  const [pendingArchive, setPendingArchive] = useState<ClientItem | null>(null);

  const totalSpend = clients.reduce((acc, c) => acc + Number(c.currentMonthlySpend || 0), 0);
  const totalBillable = clients.reduce((acc, c) => acc + Number(c.currentMonthlyBillable || 0), 0);
  const activeCount = clients.filter((c) => c.isActive).length;

  const handleCreateClient = async () => {
    if (!name) return;
    setIsSubmitting(true);
    setFormError(null);
    try {
      const res = await authFetch('/api/v1/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          slug: slug || undefined,
          budgetMonthly: hasBudget ? Number(budgetMonthly) : undefined,
          markupPercent: hasMarkup ? Number(markupPercent) : undefined,
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res, 'The client could not be created.'));
      setShowCreateModal(false);
      setName('');
      setSlug('');
      setHasBudget(false);
      setHasMarkup(false);
      toast.success(`${name} created`);
      onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'The client could not be created.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateClient = async () => {
    if (!editingClient) return;
    setIsSubmitting(true);
    setFormError(null);
    try {
      const res = await authFetch('/api/v1/clients', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingClient.id,
          budgetMonthly: hasBudget ? Number(budgetMonthly) : null,
          markupPercent: hasMarkup ? Number(markupPercent) : null,
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res, 'The client could not be updated.'));
      setEditingClient(null);
      toast.success('Client updated');
      onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'The client could not be updated.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const setArchived = async (client: ClientItem, isActive: boolean) => {
    const res = await authFetch('/api/v1/clients', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: client.id, isActive }),
    });
    if (!res.ok) throw new Error(await readApiError(res, 'The client could not be updated.'));
    onRefresh();
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-normal text-fg tracking-tight">Agency Clients</h2>
          <p className="text-xs text-fg-secondary mt-1">
            Assign projects to end clients, set optional per-client budgets, and track attributed spend.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-accent hover:bg-accent-hover text-white font-semibold text-xs shadow-2xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Client</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-surface p-5 rounded-card border border-line shadow-2xs">
        <div>
          <span className="text-caption font-mono font-medium uppercase tracking-wider text-fg-secondary">Active Clients</span>
          <p className="font-serif text-2xl font-normal text-fg tabular-nums mt-1">{activeCount}</p>
        </div>
        <div>
          <span className="text-caption font-mono font-medium uppercase tracking-wider text-fg-secondary">Total Clients</span>
          <p className="font-serif text-2xl font-normal text-fg tabular-nums mt-1">{clients.length}</p>
        </div>
        <div>
          <span className="text-caption font-mono font-medium uppercase tracking-wider text-fg-secondary">Provider Cost (MTD)</span>
          <p className="font-serif text-2xl font-normal text-success tabular-nums mt-1">${totalSpend.toFixed(2)}</p>
        </div>
        <div>
          <span className="text-caption font-mono font-medium uppercase tracking-wider text-fg-secondary">Billable to Clients (MTD)</span>
          <p className="font-serif text-2xl font-normal text-accent tabular-nums mt-1">${totalBillable.toFixed(2)}</p>
        </div>
      </div>

      {clients.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No clients yet"
          description="Create a client and assign projects to it to start tracking per-client spend."
          actionText="Create First Client"
          onAction={() => setShowCreateModal(true)}
        />
      ) : (
        <div className="bg-surface rounded-card border border-line shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle text-fg-secondary font-semibold border-b border-line">
                <tr>
                  <th className="py-3 px-4 font-mono text-label uppercase tracking-wider">Client</th>
                  <th className="py-3 px-4 font-mono text-label uppercase tracking-wider">Status</th>
                  <th className="py-3 px-4 font-mono text-label uppercase tracking-wider">MTD Spend vs Budget</th>
                  <th className="py-3 px-4 font-mono text-label uppercase tracking-wider text-right">Billable (MTD)</th>
                  <th className="py-3 px-4 font-mono text-label uppercase tracking-wider text-right">Projects</th>
                  <th className="py-3 px-4 font-mono text-label uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-fg">
                {clients.map((c) => {
                  const budget = c.budgetMonthly;
                  const currentSpend = Number(c.currentMonthlySpend || 0);
                  const rawPercent = budget && budget > 0 ? (currentSpend / budget) * 100 : 0;
                  const utilization = Math.min(100, Math.round(rawPercent));
                  const usage = getUsageColor(rawPercent, { blocked: false });

                  return (
                    <tr key={c.id} className="hover:bg-surface-subtle transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-xs text-fg wrap-break-word max-w-xs">{c.name}</div>
                        <div className="text-label font-mono text-fg-muted max-w-56 truncate select-all" title={c.id}>
                          id: {c.id}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {!c.isActive ? (
                          <Badge tone="neutral" icon={Archive}>Archived</Badge>
                        ) : budget != null ? (
                          <Badge tone={usage.tone} icon={usage.icon}>{usage.label}</Badge>
                        ) : (
                          <span className="text-label text-fg-muted">No budget cap</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 min-w-50">
                        {budget != null ? (
                          <>
                            <div className="flex items-center justify-between text-label font-mono tabular-nums mb-1.5">
                              <span className="font-semibold text-fg">${currentSpend.toFixed(2)}</span>
                              <span className="text-fg-muted">/ ${budget.toLocaleString()}</span>
                            </div>
                            <div className="w-full h-1.5 bg-surface-muted rounded-full overflow-hidden">
                              <div style={{ width: `${utilization}%` }} className={`h-full transition-all duration-300 ${usage.bar}`} />
                            </div>
                          </>
                        ) : (
                          <span className="text-label font-mono tabular-nums text-fg-secondary">${currentSpend.toFixed(2)} spent</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs">
                        <span className="font-semibold text-fg">${c.currentMonthlyBillable.toFixed(2)}</span>
                        {c.markupPercent ? <span className="block text-label text-fg-muted">+{c.markupPercent}% markup</span> : null}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs">{c.projectCount}</td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Tip label="Edit budget">
                            <button
                              aria-label="Edit budget"
                              type="button"
                              onClick={() => {
                                setEditingClient(c);
                                setHasBudget(c.budgetMonthly != null);
                                setBudgetMonthly(String(c.budgetMonthly ?? 1000));
                                setHasMarkup(c.markupPercent != null);
                                setMarkupPercent(String(c.markupPercent ?? 20));
                                setFormError(null);
                              }}
                              className="p-1.5 text-fg-secondary hover:text-fg hover:bg-surface-muted rounded-full transition-colors"
                            >
                              <Settings2 className="w-3.5 h-3.5" />
                            </button>
                          </Tip>
                          <button
                            type="button"
                            onClick={() => setPendingArchive(c)}
                            aria-label={c.isActive ? `Archive ${c.name}` : `Restore ${c.name}`}
                            title={c.isActive ? 'Archive client (cannot be assigned to new projects)' : 'Restore client'}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-label font-semibold border border-line text-fg-secondary hover:bg-surface-muted transition-colors"
                          >
                            {c.isActive ? <Archive className="w-3.5 h-3.5" /> : <ArchiveRestore className="w-3.5 h-3.5" />}
                            <span>{c.isActive ? 'Archive' : 'Restore'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 bg-overlay backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-card p-6 max-w-md w-full border border-line shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h3 className="font-serif text-lg font-normal text-fg">Create Client</h3>
              <Tip label="Close">
                <button aria-label="Close" type="button" onClick={() => setShowCreateModal(false)} className="p-1.5 text-fg-muted hover:text-fg rounded-full">
                  <X className="w-4 h-4" />
                </button>
              </Tip>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-fg block mb-1.5">Client Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Northwind Traders"
                  value={name}
                  maxLength={120}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slug) setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                  }}
                  className="w-full px-3.5 py-2.5 rounded-field border border-line text-xs text-fg focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="font-semibold text-fg block mb-1.5">Slug Identifier</label>
                <input
                  type="text"
                  placeholder="northwind-traders"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-field border border-line font-mono text-xs text-fg focus:outline-none focus:border-accent"
                />
              </div>
              <div className="pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={hasBudget} onChange={(e) => setHasBudget(e.target.checked)} className="rounded-control text-accent mt-0.5" />
                  <div>
                    <span className="font-semibold text-fg block">Set a monthly budget cap</span>
                    <span className="text-fg-secondary text-label block mt-0.5">Without one, this client has no spend limit of its own.</span>
                  </div>
                </label>
              </div>
              {hasBudget && (
                <div>
                  <label className="font-semibold text-fg block mb-1.5">Monthly Budget Limit (USD) *</label>
                  <NumberInput value={budgetMonthly} onValueChange={setBudgetMonthly} range={BUDGET_USD} step={100} prefix="$" aria-label="Monthly budget in USD" />
                </div>
              )}
              <div className="pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={hasMarkup} onChange={(e) => setHasMarkup(e.target.checked)} className="rounded-control text-accent mt-0.5" />
                  <div>
                    <span className="font-semibold text-fg block">Apply an agency markup</span>
                    <span className="text-fg-secondary text-label block mt-0.5">Billable amount = actual provider cost + this %. Without one, you bill at cost.</span>
                  </div>
                </label>
              </div>
              {hasMarkup && (
                <div>
                  <label className="font-semibold text-fg block mb-1.5">Markup (%) *</label>
                  <NumberInput value={markupPercent} onValueChange={setMarkupPercent} range={MARKUP_PERCENT} step={5} aria-label="Markup percent" />
                </div>
              )}
              {formError && <p className="text-critical text-label">{formError}</p>}
            </div>

            <div className="pt-3 border-t border-line flex justify-end gap-2.5">
              <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 rounded-full text-xs font-semibold text-fg-secondary hover:bg-surface-muted transition-colors">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateClient}
                disabled={isSubmitting || !name || (hasBudget && !isNumberInRange(budgetMonthly, BUDGET_USD)) || (hasMarkup && !isNumberInRange(markupPercent, MARKUP_PERCENT))}
                className="px-5 py-2 rounded-full text-xs font-semibold text-white bg-accent hover:bg-accent-hover disabled:opacity-50 transition-colors shadow-2xs"
              >
                {isSubmitting ? 'Creating...' : 'Create Client'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingClient && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 bg-overlay backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-card p-6 max-w-md w-full border border-line shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h3 className="font-serif text-lg font-normal text-fg">Edit Budget — {editingClient.name}</h3>
              <Tip label="Close">
                <button aria-label="Close" type="button" onClick={() => setEditingClient(null)} className="p-1.5 text-fg-muted hover:text-fg rounded-full">
                  <X className="w-4 h-4" />
                </button>
              </Tip>
            </div>

            <div className="space-y-4 text-xs">
              <div className="pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={hasBudget} onChange={(e) => setHasBudget(e.target.checked)} className="rounded-control text-accent mt-0.5" />
                  <div>
                    <span className="font-semibold text-fg block">Monthly budget cap configured</span>
                    <span className="text-fg-secondary text-label block mt-0.5">Uncheck to remove the cap entirely (no client-level limit).</span>
                  </div>
                </label>
              </div>
              {hasBudget && (
                <div>
                  <label className="font-semibold text-fg block mb-1.5">Monthly Allocation (USD) *</label>
                  <NumberInput value={budgetMonthly} onValueChange={setBudgetMonthly} range={BUDGET_USD} step={100} prefix="$" aria-label="Monthly budget in USD" />
                </div>
              )}
              <div className="pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={hasMarkup} onChange={(e) => setHasMarkup(e.target.checked)} className="rounded-control text-accent mt-0.5" />
                  <div>
                    <span className="font-semibold text-fg block">Agency markup configured</span>
                    <span className="text-fg-secondary text-label block mt-0.5">Uncheck to bill this client at actual cost.</span>
                  </div>
                </label>
              </div>
              {hasMarkup && (
                <div>
                  <label className="font-semibold text-fg block mb-1.5">Markup (%) *</label>
                  <NumberInput value={markupPercent} onValueChange={setMarkupPercent} range={MARKUP_PERCENT} step={5} aria-label="Markup percent" />
                </div>
              )}
              {formError && <p className="text-critical text-label">{formError}</p>}
            </div>

            <div className="pt-3 border-t border-line flex justify-end gap-2.5">
              <button type="button" onClick={() => setEditingClient(null)} className="px-4 py-2 rounded-full text-xs font-semibold text-fg-secondary hover:bg-surface-muted transition-colors">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateClient}
                disabled={isSubmitting || (hasBudget && !isNumberInRange(budgetMonthly, BUDGET_USD)) || (hasMarkup && !isNumberInRange(markupPercent, MARKUP_PERCENT))}
                className="px-5 py-2 rounded-full text-xs font-semibold text-white bg-accent hover:bg-accent-hover disabled:opacity-50 transition-colors shadow-2xs"
              >
                {isSubmitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={pendingArchive !== null}
        tone="sensitive"
        title={`${pendingArchive?.isActive ? 'Archive' : 'Restore'} Client — ${pendingArchive?.name ?? ''}`}
        description={
          pendingArchive?.isActive
            ? 'An archived client cannot be assigned to new projects. Already-assigned projects and historical spend reporting are unaffected.'
            : 'Restores this client so it can be assigned to projects again.'
        }
        consequences={
          pendingArchive?.isActive
            ? ['Projects already assigned to this client keep that assignment.', 'Historical spend attribution is never changed.']
            : []
        }
        reversible="Reversible at any time from this table."
        confirmLabel={pendingArchive?.isActive ? 'Archive client' : 'Restore client'}
        onConfirm={async () => {
          if (!pendingArchive) return;
          const client = pendingArchive;
          await setArchived(client, !client.isActive);
          toast.success(client.isActive ? `${client.name} archived` : `${client.name} restored`);
        }}
        onClose={() => setPendingArchive(null)}
      />
    </div>
  );
}
