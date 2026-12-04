'use client';

import { useState, useEffect, useCallback } from 'react';
import { KeyRound, Plus, Copy, Check, X, Archive } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { TableRowSkeleton } from '@/components/ui/LoadingSkeleton';
import { authFetch, readApiError } from '@/lib/auth-fetch';
import { useEscapeToClose, ConfirmDialog, InlineAlert, useToast } from '@/components/ui/feedback';
import { Badge } from '@/components/ui/Badge';
import { Tip } from '@/components/ui/tooltip';

interface McpKey {
  id: string;
  name: string;
  keyPrefix: string;
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
  revokedAt: string | null;
}

/**
 * MCP API keys: org-scoped (no project/rate-limit selection, unlike a gateway key), so this is a
 * standalone panel rather than threading more state through KeyVaultView's own large component.
 * Mirrors that file's generate/one-time-reveal/revoke pattern exactly (same modal shape, same
 * ConfirmDialog usage) so the two key types feel like one system to the user.
 */
export function McpKeysPanel() {
  const toast = useToast();
  const [keys, setKeys] = useState<McpKey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pendingRevoke, setPendingRevoke] = useState<McpKey | null>(null);
  useEscapeToClose(showCreateModal, () => setShowCreateModal(false));

  const fetchKeys = useCallback(
    () =>
      authFetch('/api/v1/mcp/keys')
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
        .then((data: { keys?: McpKey[] }) => setKeys(data.keys || []))
        .catch((err) => console.error('Failed to fetch MCP keys:', err))
        .finally(() => setIsLoading(false)),
    [],
  );

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  const handleCreate = async () => {
    if (!name) return;
    setIsSubmitting(true);
    try {
      const res = await authFetch('/api/v1/mcp/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error(await readApiError(res, 'The MCP key could not be created.'));
      const data = await res.json();
      setNewSecret(data.secret);
      fetchKeys();
    } catch (err) {
      console.error('Failed to create MCP key:', err);
      toast.error('Could not create key', err instanceof Error ? err.message : undefined);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable; the field itself is selectable */
    }
  };

  const revokeKey = async (key: McpKey) => {
    const res = await authFetch(`/api/v1/mcp/keys?id=${encodeURIComponent(key.id)}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(await readApiError(res, 'The MCP key could not be revoked.'));
    fetchKeys();
    toast.success('MCP key revoked');
  };

  return (
    <div className="bg-surface rounded-card border border-line shadow-2xs overflow-hidden">
      <div className="p-5 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-accent" />
            <h3 className="font-serif text-lg font-normal text-fg">MCP API Keys</h3>
          </div>
          <p className="text-xs text-fg-secondary mt-0.5">
            Let Claude Desktop or another MCP-compatible assistant read your organization&apos;s spend, budgets, and clients. Read-only — no key can create, modify, or delete anything.
          </p>
        </div>
        <button
          type="button"
          onClick={() => { setNewSecret(null); setName(''); setShowCreateModal(true); }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-code hover:bg-[#2E3033] text-white font-semibold text-xs shadow-2xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create MCP Key</span>
        </button>
      </div>

      {isLoading && keys.length === 0 ? (
        <div className="p-6">
          <TableRowSkeleton count={2} />
        </div>
      ) : keys.length === 0 ? (
        <div className="p-8">
          <EmptyState
            icon={KeyRound}
            title="No MCP keys yet"
            description="Create one to connect an MCP-compatible assistant to your organization's data."
            actionText="Create MCP Key"
            onAction={() => setShowCreateModal(true)}
            compact
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-subtle text-fg-secondary font-semibold border-b border-line">
              <tr>
                <th className="py-3 px-4 font-mono text-label uppercase tracking-wider">Name</th>
                <th className="py-3 px-4 font-mono text-label uppercase tracking-wider">Key Prefix</th>
                <th className="py-3 px-4 font-mono text-label uppercase tracking-wider">Last Used</th>
                <th className="py-3 px-4 font-mono text-label uppercase tracking-wider">Status</th>
                <th className="py-3 px-4 font-mono text-label uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-fg">
              {keys.map((k) => (
                <tr key={k.id} className="hover:bg-surface-subtle transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-fg">
                    <span className="block max-w-[14rem] truncate" title={k.name}>{k.name}</span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-accent font-semibold whitespace-nowrap">{k.keyPrefix}••••••••</td>
                  <td className="py-3.5 px-4 text-fg-muted text-label">
                    {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : 'Never'}
                  </td>
                  <td className="py-3.5 px-4">
                    {k.isActive ? <Badge tone="success">Active</Badge> : <Badge tone="neutral" icon={Archive}>Revoked</Badge>}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {k.isActive && (
                      <button
                        type="button"
                        onClick={() => setPendingRevoke(k)}
                        className="px-3 py-1 rounded-full text-xs font-semibold text-critical hover:bg-critical-bg transition-colors"
                      >
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreateModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 bg-overlay backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-card p-6 max-w-md w-full border border-line shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h3 className="font-serif text-lg font-normal text-fg">Create MCP Key</h3>
              <Tip label="Close">
                <button aria-label="Close" type="button" onClick={() => setShowCreateModal(false)} className="p-1.5 text-fg-muted hover:text-fg rounded-full">
                  <X className="w-4 h-4" />
                </button>
              </Tip>
            </div>

            {newSecret ? (
              <div className="space-y-4 text-xs">
                <div className="p-3.5 bg-success-bg border border-success-border rounded-field text-success">
                  <p className="font-semibold">Key created successfully</p>
                  <p className="text-label mt-0.5">Save this secret now. For security, it cannot be displayed again.</p>
                </div>
                <div>
                  <label className="font-semibold text-fg block mb-1.5">MCP Secret Key</label>
                  <div className="flex items-center gap-2">
                    <input type="text" readOnly value={newSecret} className="w-full px-3.5 py-2.5 rounded-field border border-line bg-surface-subtle font-mono text-xs font-semibold text-accent" />
                    <button type="button" onClick={() => handleCopy(newSecret)} className="px-4 py-2.5 bg-surface-muted hover:bg-surface-muted rounded-full text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors">
                      {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
                <div className="pt-2 flex justify-end">
                  <button type="button" onClick={() => setShowCreateModal(false)} className="px-5 py-2 bg-code hover:bg-[#2E3033] text-white text-xs font-semibold rounded-full shadow-2xs transition-colors">
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <InlineAlert variant="confirmation" title="Before you create">
                  This key can read your organization&apos;s spend, budgets, clients, and forecasts — anyone holding it
                  sees that data until the key is revoked. It cannot create, modify, or delete anything.
                </InlineAlert>
                <div>
                  <label className="font-semibold text-fg block mb-1.5">Key Label *</label>
                  <input
                    type="text"
                    placeholder="e.g. Claude Desktop"
                    value={name}
                    maxLength={120}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-field border border-line text-xs text-fg focus:outline-none focus:border-accent"
                  />
                </div>
                <div className="pt-3 border-t border-line flex justify-end gap-2.5">
                  <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 rounded-full text-xs font-semibold text-fg-secondary hover:bg-surface-muted transition-colors">
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleCreate}
                    disabled={isSubmitting || !name}
                    className="px-5 py-2 rounded-full text-xs font-semibold text-white bg-code hover:bg-[#2E3033] disabled:opacity-50 transition-colors shadow-2xs"
                  >
                    {isSubmitting ? 'Creating...' : 'Create Key'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={pendingRevoke !== null}
        tone="danger"
        title={`Revoke MCP key "${pendingRevoke?.name}"?`}
        description="The key is deleted and stops working immediately. Any connected assistant using it will lose access."
        consequences={['Any MCP client currently connected with this key will be rejected on its next request.']}
        reversible="Not reversible — create a new key if needed again."
        confirmLabel="Revoke key"
        onConfirm={async () => {
          if (!pendingRevoke) return;
          await revokeKey(pendingRevoke);
        }}
        onClose={() => setPendingRevoke(null)}
      />
    </div>
  );
}
