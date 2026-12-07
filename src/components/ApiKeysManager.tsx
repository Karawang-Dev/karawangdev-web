import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import {
  API_KEY_EXPIRY_OPTIONS,
  API_KEY_SCOPES,
  isApiKeyExpired,
  MAX_ACTIVE_API_KEYS,
  type ApiKeyExpiryId,
  type ApiKeyScopeId,
  type ApiKeySummary,
} from '../lib/api-keys';

interface ApiKeysManagerProps {
  wrapperClass: string;
}

function formatShortDate(value: string | null): string {
  if (!value) return 'Belum pernah';
  const iso = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return value;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(ts);
}

export default function ApiKeysManager({ wrapperClass }: ApiKeysManagerProps) {
  const [keys, setKeys] = useState<ApiKeySummary[]>([]);
  const [maxKeys, setMaxKeys] = useState(MAX_ACTIVE_API_KEYS);
  const [loadingList, setLoadingList] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [selectedScopes, setSelectedScopes] = useState<ApiKeyScopeId[]>(['all']);
  const [expiry, setExpiry] = useState<ApiKeyExpiryId>('never');
  const [creating, setCreating] = useState(false);

  const [createdSecret, setCreatedSecret] = useState<{ name: string; token: string } | null>(null);
  const [secretCopied, setSecretCopied] = useState(false);

  const [confirmRevokeId, setConfirmRevokeId] = useState<number | null>(null);
  const [revokingId, setRevokingId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/api-key')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        const data = d as { keys?: ApiKeySummary[]; maxKeys?: number };
        if (Array.isArray(data.keys)) setKeys(data.keys);
        if (typeof data.maxKeys === 'number') setMaxKeys(data.maxKeys);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleScope = (scopeId: ApiKeyScopeId) => {
    if (scopeId === 'all') {
      setSelectedScopes(['all']);
      return;
    }
    const withoutAll = selectedScopes.filter((s) => s !== 'all');
    if (withoutAll.includes(scopeId)) {
      const next = withoutAll.filter((s) => s !== scopeId);
      setSelectedScopes(next.length > 0 ? next : ['all']);
    } else {
      setSelectedScopes([...withoutAll, scopeId]);
    }
  };

  async function handleCreateKey() {
    setErrorMsg(null);
    const trimmed = keyName.trim();
    if (trimmed.length < 2) {
      setErrorMsg('Nama API key minimal 2 karakter (contoh: Web Kosan Prod).');
      return;
    }

    setCreating(true);
    try {
      const res = await fetch('/api/api-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmed,
          scopes: selectedScopes,
          expiry,
        }),
      });
      const data = (await res.json()) as {
        apiKey?: string;
        key?: ApiKeySummary;
        error?: string;
      };

      if (!res.ok || !data.apiKey || !data.key) {
        setErrorMsg(data.error || 'Gagal membuat API key.');
        return;
      }

      setKeys((prev) => [data.key!, ...prev]);
      setCreatedSecret({ name: data.key.name, token: data.apiKey });
      setSecretCopied(false);
      setKeyName('');
      setSelectedScopes(['all']);
      setExpiry('never');
      setShowCreate(false);
    } catch {
      setErrorMsg('Terjadi kesalahan jaringan saat membuat API key.');
    } finally {
      setCreating(false);
    }
  }

  async function handleCopySecret() {
    if (!createdSecret) return;
    try {
      await navigator.clipboard?.writeText(createdSecret.token);
      setSecretCopied(true);
      setTimeout(() => setSecretCopied(false), 1800);
    } catch {}
  }

  async function handleRevokeKey(id: number) {
    setErrorMsg(null);
    setRevokingId(id);
    try {
      const res = await fetch(`/api/api-key?id=${encodeURIComponent(String(id))}`, {
        method: 'DELETE',
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'Gagal me-revoke API key.');
        return;
      }
      setKeys((prev) => prev.filter((k) => k.id !== id));
      setConfirmRevokeId(null);
    } catch {
      setErrorMsg('Terjadi kesalahan jaringan saat me-revoke API key.');
    } finally {
      setRevokingId(null);
    }
  }

  const atLimit = keys.length >= maxKeys;

  return (
    <div className={wrapperClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              <KeyRound className="h-3.5 w-3.5 text-emerald-500" />
              KarawangDev API Keys
            </p>
            <span className="rounded-full border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-600 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-300">
              {keys.length}/{maxKeys} aktif
            </span>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            Pisahkan token per aplikasi atau layanan. Token penuh hanya tampil sekali saat dibuat.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={!showCreate && atLimit}
          onClick={() => {
            setErrorMsg(null);
            setShowCreate((prev) => !prev);
          }}
          className="gap-1.5"
        >
          {showCreate ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showCreate ? 'Tutup Form' : atLimit ? `Batas ${maxKeys} Key Penuh` : 'Buat API Key'}
        </Button>
      </div>

      {createdSecret && (
        <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 text-amber-800 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  Simpan key &ldquo;{createdSecret.name}&rdquo; sekarang
                </p>
                <p className="mt-0.5 text-[11px] opacity-90">
                  Demi keamanan, token ini hanya ditampilkan satu kali dan tidak disimpan dalam bentuk asli.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCreatedSecret(null)}
              aria-label="Tutup token baru"
              className="rounded p-1 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-zinc-950 px-3 py-2 font-mono text-xs text-emerald-300">
            <span className="truncate select-all">{createdSecret.token}</span>
            <button
              type="button"
              onClick={handleCopySecret}
              className="inline-flex shrink-0 items-center gap-1 rounded bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
            >
              {secretCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {secretCopied ? 'Tersalin!' : 'Copy'}
            </button>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="mt-3 space-y-3 rounded-xl border border-emerald-500/30 bg-white/90 p-3.5 dark:border-emerald-400/25 dark:bg-zinc-950/80">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Nama / Label Key
            </label>
            <Input
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              placeholder="cth. Open Karawang Prod / Bot Discord RT"
              maxLength={60}
            />
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Scope Layanan
            </label>
            <div className="grid gap-2 sm:grid-cols-3">
              {API_KEY_SCOPES.map((scope) => {
                const active = selectedScopes.includes(scope.id);
                return (
                  <button
                    key={scope.id}
                    type="button"
                    onClick={() => toggleScope(scope.id)}
                    className={`rounded-lg border p-2.5 text-left transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10 text-zinc-900 dark:border-emerald-400 dark:text-zinc-100'
                        : 'border-zinc-200 bg-zinc-50/70 text-zinc-600 hover:border-zinc-300 dark:border-white/10 dark:bg-zinc-900/50 dark:text-zinc-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        {scope.badge}
                      </span>
                      {active && <Check className="h-3.5 w-3.5 text-emerald-500" />}
                    </div>
                    <p className="mt-1 text-[10px] leading-snug opacity-85">{scope.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Masa Berlaku
              </label>
              <div className="flex flex-wrap gap-1.5">
                {API_KEY_EXPIRY_OPTIONS.map((opt) => {
                  const active = expiry === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setExpiry(opt.id)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCreate(false)}
                disabled={creating}
              >
                Batal
              </Button>
              <Button type="button" onClick={handleCreateKey} disabled={creating} className="gap-1.5">
                {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {creating ? 'Membuat...' : 'Generate Key'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <p className="mt-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 font-mono text-[11px] text-rose-700 dark:text-rose-300">
          {errorMsg}
        </p>
      )}

      <div className="mt-3 space-y-2">
        {loadingList ? (
          <div className="flex items-center gap-2 rounded-lg border border-zinc-200/80 px-3 py-3 text-xs text-zinc-500 dark:border-white/10">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Memuat daftar API key...
          </div>
        ) : keys.length === 0 ? (
          <p className="rounded-lg border border-dashed border-zinc-300 px-3 py-3 text-[11px] text-zinc-500 dark:border-white/10 dark:text-zinc-400">
            Belum ada API key aktif. Klik &ldquo;Buat API Key&rdquo; untuk membuat key terpisah per aplikasi.
          </p>
        ) : (
          keys.map((item) => {
            const expired = isApiKeyExpired(item.expiresAt);
            const confirming = confirmRevokeId === item.id;
            const busy = revokingId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white/90 px-3 py-2.5 dark:border-white/10 dark:bg-zinc-950/70"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {item.name}
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        expired
                          ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {expired ? 'Kedaluwarsa' : 'Aktif'}
                    </span>
                    {item.scopes.map((scope) => (
                      <span
                        key={scope}
                        className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300"
                      >
                        {scope}
                      </span>
                    ))}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                    <span className="text-zinc-700 dark:text-zinc-300">{item.maskedKey}</span>
                    <span>Dibuat {formatShortDate(item.createdAt)}</span>
                    <span>Dipakai: {formatShortDate(item.lastUsedAt)}</span>
                    {item.expiresAt && <span>Exp: {formatShortDate(item.expiresAt)}</span>}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {confirming ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRevokeKey(item.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                      >
                        {busy && <Loader2 className="h-3 w-3 animate-spin" />}
                        Konfirmasi Revoke
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmRevokeId(null)}
                        className="rounded-md border border-zinc-200 px-2 py-1 text-[11px] text-zinc-600 hover:bg-zinc-100 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      >
                        Batal
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmRevokeId(item.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                      Revoke
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
