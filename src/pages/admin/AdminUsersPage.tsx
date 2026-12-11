import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Search, Shield, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { fetchAllProfiles, manageUserRole } from '@/services/adminService';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import type { Profile, UserRole } from '@/types';

const ALL_ROLES: UserRole[] = ['superadmin', 'owner', 'admin', 'staff', 'driver', 'client'];

export default function AdminUsersPage() {
  const { user, role: callerRole } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [query, setQuery] = useState('');

  const [editing, setEditing] = useState<Profile | null>(null);
  const [nextRole, setNextRole] = useState<UserRole>('client');
  const [nextActive, setNextActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const list = await fetchAllProfiles();
      setProfiles(list);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return profiles.filter((p) => {
      if (roleFilter !== 'all' && p.role !== roleFilter) return false;
      if (
        q &&
        !p.full_name.toLowerCase().includes(q) &&
        !p.email.toLowerCase().includes(q) &&
        !(p.phone || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [profiles, roleFilter, query]);

  const assignableRoles = useMemo(() => {
    if (callerRole === 'superadmin') return ALL_ROLES;
    return ALL_ROLES.filter((r) => !['superadmin', 'owner'].includes(r));
  }, [callerRole]);

  function openEdit(p: Profile) {
    setEditing(p);
    setNextRole(p.role);
    setNextActive(p.is_active);
    setError(null);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      await manageUserRole(editing.id, nextRole, nextActive);
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user role.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
          Users &amp; Roles
        </h1>
        <p className="text-sm text-muted">
          Assign Superadmin, Owner, Admin, Staff, Driver, or Client roles and account status.
        </p>
      </div>

      <div className="floating-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="relative block w-full sm:w-72">
            <span className="sr-only">Search users</span>
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email, phone…"
              className="h-10 w-full rounded-full border border-outline-variant bg-surface pl-9 pr-4 text-xs"
            />
          </label>
          <p className="text-xs text-muted">
            New staff or drivers sign in with Google once, then appear here for promotion.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', ...ALL_ROLES] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={cn(
                'h-8 rounded-full px-3 text-xs font-semibold capitalize',
                roleFilter === r
                  ? 'bg-primary text-white'
                  : 'border border-outline-variant bg-surface text-primary'
              )}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="floating-card h-48 animate-pulse bg-surface-high/60" />
      ) : filtered.length === 0 ? (
        <div className="floating-card p-8 text-center">
          <Users size={28} className="mx-auto mb-2 text-muted" aria-hidden="true" />
          <p className="font-semibold text-primary">No users found.</p>
        </div>
      ) : (
        <div className="floating-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-high font-bold text-muted">
                  <th className="p-3">User</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {filtered.map((p) => {
                  const isSelf = p.id === user?.id;
                  const lockedForOwner =
                    callerRole !== 'superadmin' && ['superadmin', 'owner'].includes(p.role);
                  return (
                    <tr key={p.id}>
                      <td className="p-3 font-bold text-primary">
                        {p.full_name} {isSelf && <span className="text-muted">(You)</span>}
                      </td>
                      <td className="p-3 text-muted">{p.email}</td>
                      <td className="p-3 tabular-nums-ui">{p.phone || '—'}</td>
                      <td className="p-3">
                        <Badge tone={p.role === 'superadmin' ? 'tertiary' : 'primary'}>
                          {p.role}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <Badge tone={p.is_active ? 'success' : 'danger'}>
                          {p.is_active ? 'Active' : 'Disabled'}
                        </Badge>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          disabled={isSelf || lockedForOwner}
                          onClick={() => openEdit(p)}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-outline-variant px-3 font-semibold text-primary disabled:opacity-40"
                        >
                          <Shield size={12} aria-hidden="true" /> Edit Role
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Edit Access · ${editing?.full_name || ''}`}
        maxWidthClass="max-w-md"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4 text-sm">
            <p className="text-xs text-muted">{editing.email}</p>

            <div>
              <label htmlFor="usr-role" className="block text-xs font-bold text-muted mb-1">
                Role
              </label>
              <select
                id="usr-role"
                value={nextRole}
                onChange={(e) => setNextRole(e.target.value as UserRole)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 capitalize"
              >
                {assignableRoles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
              <input
                type="checkbox"
                checked={nextActive}
                onChange={(e) => setNextActive(e.target.checked)}
              />
              Account Active
            </label>

            {error && <p className="rounded-xl bg-red-50 p-2.5 text-xs text-red-800">{error}</p>}

            <button
              type="submit"
              disabled={saving}
              className="floating-control h-11 w-full rounded-full bg-secondary text-sm font-semibold text-white"
            >
              {saving ? 'Updating…' : 'Save Role & Status'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
