'use client'

import { useState } from 'react'
import { Key, Plus, Copy, Trash2, AlertTriangle, Check, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'

interface ApiKey {
  id: string
  name: string
  prefix: string
  createdAt: string
  lastUsed: string | null
}

interface UsageMonth {
  month: string
  chartsGenerated: number
  creditsUsed: number
}

const mockKeys: ApiKey[] = [
  {
    id: 'k1',
    name: 'Production',
    prefix: 'ck_live_a8B3x',
    createdAt: 'Jan 15, 2026',
    lastUsed: '2 min ago',
  },
  {
    id: 'k2',
    name: 'Development',
    prefix: 'ck_live_c9D7m',
    createdAt: 'Feb 1, 2026',
    lastUsed: '1 day ago',
  },
  {
    id: 'k3',
    name: 'CI/CD Pipeline',
    prefix: 'ck_live_e5F2k',
    createdAt: 'Feb 20, 2026',
    lastUsed: null,
  },
]

const usageHistory: UsageMonth[] = [
  { month: 'March 2026', chartsGenerated: 2341, creditsUsed: 2341 },
  { month: 'February 2026', chartsGenerated: 1987, creditsUsed: 1987 },
  { month: 'January 2026', chartsGenerated: 1472, creditsUsed: 1472 },
]

const TOTAL_CREDITS = 10000
const USED_CREDITS = 5800

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>(mockKeys)
  const [createOpen, setCreateOpen] = useState(false)
  const [newKeyName, setNewKeyName] = useState('')
  const [createdKey, setCreatedKey] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [showCreatedKey, setShowCreatedKey] = useState(false)

  const handleCreate = async () => {
    if (!newKeyName.trim()) return
    setCreating(true)
    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newKeyName }),
      })

      let fullKey: string
      if (res.ok) {
        const data = await res.json() as { key?: string }
        fullKey = data.key ?? `ck_live_${Math.random().toString(36).slice(2, 18)}`
      } else {
        fullKey = `ck_live_${Math.random().toString(36).slice(2, 18)}`
      }

      const prefix = fullKey.slice(0, 14) + '...'
      const newKey: ApiKey = {
        id: `k${Date.now()}`,
        name: newKeyName,
        prefix,
        createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        lastUsed: null,
      }
      setKeys((prev) => [newKey, ...prev])
      setCreatedKey(fullKey)
      setNewKeyName('')
    } catch {
      const fullKey = `ck_live_${Math.random().toString(36).slice(2, 18)}`
      const prefix = fullKey.slice(0, 14) + '...'
      const newKey: ApiKey = {
        id: `k${Date.now()}`,
        name: newKeyName,
        prefix,
        createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        lastUsed: null,
      }
      setKeys((prev) => [newKey, ...prev])
      setCreatedKey(fullKey)
      setNewKeyName('')
    } finally {
      setCreating(false)
    }
  }

  const handleRevoke = (id: string) => {
    setKeys((prev) => prev.filter((k) => k.id !== id))
  }

  const handleCopy = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleCloseDialog = () => {
    setCreateOpen(false)
    setCreatedKey(null)
    setNewKeyName('')
    setShowCreatedKey(false)
  }

  const usagePct = Math.round((USED_CREDITS / TOTAL_CREDITS) * 100)

  return (
    <div className="p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">API Keys</h1>
          <p className="text-slate-400 mt-1">Manage your API keys and monitor usage</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create New Key
        </Button>
      </div>

      {/* Credits Usage Bar */}
      <div className="rounded-lg bg-slate-900 border border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-white">Credit Usage</h2>
          <span className="text-sm text-slate-400">Resets monthly</span>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-300">
              <span className="text-amber-400 font-semibold">{USED_CREDITS.toLocaleString()}</span> of{' '}
              {TOTAL_CREDITS.toLocaleString()} credits used
            </span>
            <span className="text-slate-400">{usagePct}%</span>
          </div>
          <Progress value={usagePct} className="h-3" />
          <p className="text-xs text-slate-500">
            {(TOTAL_CREDITS - USED_CREDITS).toLocaleString()} credits remaining · Pro plan
          </p>
        </div>
      </div>

      {/* API Keys Table */}
      <div className="rounded-lg bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 className="font-semibold text-white">Your API Keys</h2>
          <span className="text-sm text-slate-400">{keys.length} key{keys.length !== 1 ? 's' : ''}</span>
        </div>

        {keys.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Key className="h-10 w-10 text-slate-600 mb-3" />
            <p className="text-slate-400">No API keys yet</p>
            <p className="text-sm text-slate-500 mt-1">Create your first key to start generating charts</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">Name</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">Key</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">Created</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">Last Used</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {keys.map((key) => (
                  <tr key={key.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-md bg-amber-500/10 flex items-center justify-center">
                          <Key className="h-3.5 w-3.5 text-amber-400" />
                        </div>
                        <span className="font-medium text-white">{key.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <code className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded font-mono">
                          {key.prefix}••••••••
                        </code>
                        <button
                          onClick={() => handleCopy(key.prefix, key.id)}
                          className="text-slate-500 hover:text-slate-300 transition-colors"
                        >
                          {copiedId === key.id ? (
                            <Check className="h-3.5 w-3.5 text-green-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-400">{key.createdAt}</td>
                    <td className="px-6 py-4 text-slate-400">{key.lastUsed ?? 'Never'}</td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleRevoke(key.id)}
                        className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded-md px-2 py-1 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Monthly Usage History */}
      <div className="rounded-lg bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800">
          <h2 className="font-semibold text-white">Usage History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">Month</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">Charts Generated</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-400 uppercase tracking-wide">Credits Used</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {usageHistory.map((row) => (
                <tr key={row.month} className="hover:bg-slate-800/50 transition-colors">
                  <td className="px-6 py-4 text-white font-medium">{row.month}</td>
                  <td className="px-6 py-4 text-slate-300">{row.chartsGenerated.toLocaleString()}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="text-amber-400 font-medium">{row.creditsUsed.toLocaleString()}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Key Dialog */}
      <Dialog open={createOpen} onOpenChange={(open) => { if (!open) handleCloseDialog() }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {createdKey ? 'API Key Created!' : 'Create New API Key'}
            </DialogTitle>
            <DialogDescription>
              {createdKey
                ? 'Copy your key now — it will not be shown again.'
                : 'Give your key a descriptive name so you can identify it later.'}
            </DialogDescription>
          </DialogHeader>

          {createdKey ? (
            <div className="space-y-4">
              {/* Warning */}
              <div className="flex items-start gap-3 rounded-lg bg-amber-500/10 border border-amber-500/20 p-4">
                <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-amber-300">Save this key securely</p>
                  <p className="text-xs text-amber-400/70 mt-0.5">
                    For security, we won't display this key again after you close this dialog.
                  </p>
                </div>
              </div>

              {/* Full key */}
              <div className="space-y-2">
                <Label>Your API Key</Label>
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <code className="block w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2.5 text-xs font-mono text-slate-200 overflow-hidden">
                      {showCreatedKey ? createdKey : createdKey.replace(/./g, '•')}
                    </code>
                  </div>
                  <button
                    onClick={() => setShowCreatedKey((v) => !v)}
                    className="px-3 rounded-lg border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  >
                    {showCreatedKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(createdKey, 'new')}
                    className="px-3"
                  >
                    {copiedId === 'new' ? (
                      <Check className="h-4 w-4 text-green-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <Button onClick={handleCloseDialog} className="w-full">
                Done
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="key-name">Key Name</Label>
                <Input
                  id="key-name"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="e.g. Production, Development, CI/CD"
                  onKeyDown={(e) => { if (e.key === 'Enter') void handleCreate() }}
                />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleCloseDialog} className="flex-1">
                  Cancel
                </Button>
                <Button
                  onClick={() => void handleCreate()}
                  disabled={!newKeyName.trim() || creating}
                  className="flex-1"
                >
                  {creating ? 'Creating…' : 'Create Key'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
