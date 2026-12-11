import { useEffect, useId, useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, Upload } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getClientDocumentSignedUrl, uploadClientDocument } from '@/services/adminService';
import { supabase } from '@/lib/supabase';
import { Badge } from '@/components/ui/Badge';

export default function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const headingId = useId();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [licenseNo, setLicenseNo] = useState('');
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [licenseUrl, setLicenseUrl] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || '');
    setPhone(profile.phone || '');
    setAddress(profile.address || '');
    setLicenseNo(profile.driver_license_no || '');

    if (profile.driver_license_path) {
      void getClientDocumentSignedUrl(profile.driver_license_path).then(setLicenseUrl);
    }
  }, [profile]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!user?.id) return;
    setError(null);
    setStatusMsg(null);
    setSaving(true);

    try {
      let nextLicensePath = profile?.driver_license_path ?? null;
      if (licenseFile) {
        nextLicensePath = await uploadClientDocument(user.id, licenseFile);
      }

      const { error: upErr } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          address: address.trim() || null,
          driver_license_no: licenseNo.trim() || null,
          driver_license_path: nextLicensePath,
        })
        .eq('id', user.id);

      if (upErr) throw new Error(upErr.message);

      setLicenseFile(null);
      await refreshProfile();
      setStatusMsg('Profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id={headingId} className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            Profile &amp; License
          </h1>
          <p className="text-sm text-muted">Keep your contact details and driver’s license ready.</p>
        </div>
        <Badge tone="primary">{profile?.role || 'client'}</Badge>
      </div>

      <form onSubmit={handleSave} aria-labelledby={headingId} className="floating-card p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-email" className="block text-xs font-bold text-muted mb-1">
              Google Email
            </label>
            <input
              id="prof-email"
              type="email"
              disabled
              value={profile?.email || user?.email || ''}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface-high px-3 text-sm text-muted"
            />
          </div>
          <div>
            <label htmlFor="prof-name" className="block text-xs font-bold text-muted mb-1">
              Full Name *
            </label>
            <input
              id="prof-name"
              name="fullName"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm text-primary"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-phone" className="block text-xs font-bold text-muted mb-1">
              Mobile / WhatsApp
            </label>
            <input
              id="prof-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="09104654622…"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm text-primary"
            />
          </div>
          <div>
            <label htmlFor="prof-address" className="block text-xs font-bold text-muted mb-1">
              Address
            </label>
            <input
              id="prof-address"
              name="address"
              type="text"
              autoComplete="street-address"
              placeholder="City, Province…"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm text-primary"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 rounded-2xl border border-outline-variant bg-surface p-4">
          <div>
            <label htmlFor="prof-lic" className="block text-xs font-bold text-muted mb-1">
              Driver’s License No.
            </label>
            <input
              id="prof-lic"
              name="driverLicenseNo"
              type="text"
              spellCheck={false}
              placeholder="N01-23-456789…"
              value={licenseNo}
              onChange={(e) => setLicenseNo(e.target.value)}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface-low px-3 text-sm text-primary"
            />
          </div>
          <div>
            <label htmlFor="prof-lic-file" className="block text-xs font-bold text-muted mb-1">
              License Photo / PDF
            </label>
            <label
              htmlFor="prof-lic-file"
              className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-outline bg-surface-low px-3 text-xs font-semibold text-primary hover:border-secondary"
            >
              <Upload size={15} className="text-secondary shrink-0" aria-hidden="true" />
              <span className="truncate">
                {licenseFile
                  ? licenseFile.name
                  : profile?.driver_license_path
                    ? 'Replace license file'
                    : 'Upload license'}
              </span>
              <input
                id="prof-lic-file"
                type="file"
                accept="image/*,application/pdf"
                className="sr-only"
                onChange={(e) => setLicenseFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {licenseUrl && (
              <a
                href={licenseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:underline"
              >
                <span>View stored license</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        {error && (
          <div role="alert" aria-live="polite" className="rounded-xl bg-red-50 p-3 text-xs text-red-800">
            {error}
          </div>
        )}
        {statusMsg && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-xl bg-secondary-container/60 p-3 text-xs font-semibold text-on-secondary-container"
          >
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>{statusMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="floating-control h-11 rounded-full bg-secondary px-6 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
