import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
} from 'lucide-react';
import { useSiteSettings } from '@/context/SiteSettingsContext';

export default function AboutUsPage() {
  const { settings } = useSiteSettings();
  const about = settings.about_info;
  const [copiedNum, setCopiedNum] = useState<string | null>(null);

  function copyNumber(num: string) {
    navigator.clipboard?.writeText(num).catch(() => {});
    setCopiedNum(num);
    window.setTimeout(() => setCopiedNum(null), 1600);
  }

  const hotlines = [settings.primary_phone, settings.secondary_phone].filter(Boolean);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      {/* Company Summary Card */}
      <section className="floating-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0 max-w-3xl">
            <img
              src="/images/official-logo.jpg"
              alt={settings.business_name}
              width={64}
              height={64}
              className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-full object-cover border border-outline-variant shadow-xs"
            />
            <div className="min-w-0 space-y-1.5">
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
                {about.headline || `About ${settings.business_name}`}
              </h1>
              <p className="text-sm sm:text-base font-medium text-muted">
                {about.subtitle || settings.tagline}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/vehicles"
              className="floating-control inline-flex h-10 items-center rounded-full bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary/92"
            >
              Browse Fleet
            </Link>
            <Link
              to="/tours"
              className="inline-flex h-10 items-center rounded-full border border-outline-variant bg-surface px-4 text-xs font-semibold text-primary hover:bg-surface-high"
            >
              Explore Tours
            </Link>
          </div>
        </div>

        {about.story && (
          <p className="max-w-4xl text-sm leading-relaxed text-primary/90">{about.story}</p>
        )}

        <div className="grid gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-4">
          {about.highlights.map((item) => (
            <div
              key={item}
              className="flex items-center gap-2 rounded-xl border border-outline-variant/80 bg-surface px-3.5 py-2.5 text-xs font-semibold text-primary"
            >
              <CheckCircle2 size={15} className="shrink-0 text-secondary" aria-hidden="true" />
              <span>{item}</span>
            </div>
          ))}
        </div>

        {(about.operating_hours || about.pickup_notes) && (
          <div className="grid gap-4 border-t border-outline-variant pt-4 sm:grid-cols-2 text-xs">
            {about.operating_hours && (
              <div className="flex items-start gap-2.5">
                <Clock size={16} className="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />
                <div>
                  <p className="font-bold uppercase tracking-wider text-muted">Operating Hours</p>
                  <p className="mt-0.5 text-sm font-semibold text-primary">
                    {about.operating_hours}
                  </p>
                </div>
              </div>
            )}
            {about.pickup_notes && (
              <div className="flex items-start gap-2.5">
                <Navigation
                  size={16}
                  className="mt-0.5 shrink-0 text-secondary"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold uppercase tracking-wider text-muted">
                    Pick-Up &amp; Coverage
                  </p>
                  <p className="mt-0.5 text-sm text-primary/90">{about.pickup_notes}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Meet Your Local Team & Drivers */}
      {(about.team_members?.length ?? 0) > 0 && (
        <section className="space-y-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-primary">
              Meet Your Local Team
            </h2>
            <p className="text-xs sm:text-sm text-muted">
              Friendly Boholano coordinators and driver-guides supporting your trip.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {about.team_members!.map((member) => {
              const initials = member.name
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase() ?? '')
                .join('');
              return (
                <div key={member.name} className="floating-card p-5 space-y-2.5">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-tertiary-gold">
                      {initials}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-primary">{member.name}</h3>
                      <p className="truncate text-xs font-semibold text-secondary">{member.role}</p>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-muted">{member.bio}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Contact Details + Map */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5 space-y-4">
          <div className="floating-card p-6 space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Primary Contact
              </p>
              <p className="text-lg font-bold text-primary">{settings.contact_name}</p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Service Hubs</p>
              <p className="flex items-start gap-2 text-sm text-primary">
                <MapPin size={16} className="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />
                <span>{settings.address}</span>
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Booking Hotlines
              </p>
              <div className="flex flex-wrap gap-2">
                {hotlines.map((num) => (
                  <div
                    key={num}
                    className="inline-flex items-center overflow-hidden rounded-full border border-outline-variant bg-surface"
                  >
                    <a
                      href={`tel:${num}`}
                      className="inline-flex h-10 items-center gap-1.5 px-3.5 text-sm font-bold text-primary tabular-nums-ui hover:text-secondary"
                    >
                      <Phone size={14} aria-hidden="true" />
                      {num}
                    </a>
                    <button
                      type="button"
                      onClick={() => copyNumber(num)}
                      aria-label={`Copy ${num}`}
                      className="inline-flex h-10 items-center gap-1 border-l border-outline-variant bg-surface-high px-3 text-xs font-semibold text-primary hover:bg-primary-container"
                    >
                      <Copy size={12} aria-hidden="true" />
                      {copiedNum === num ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {settings.other_phones.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Other Numbers
                </p>
                <p className="mt-1 text-sm font-medium text-primary tabular-nums-ui">
                  {settings.other_phones.join(' · ')}
                </p>
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-outline-variant">
              <a
                href={`mailto:${settings.contact_email}`}
                className="flex items-center gap-2 text-sm font-semibold text-primary hover:text-secondary"
              >
                <Mail size={16} className="text-secondary" aria-hidden="true" />
                <span className="truncate">{settings.contact_email}</span>
              </a>

              <div className="flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/${settings.whatsapp_number}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="floating-control inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold text-white"
                >
                  <MessageCircle size={17} aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
                {about.messenger_url && (
                  <a
                    href={about.messenger_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-4 text-xs font-semibold text-primary hover:bg-surface-high"
                  >
                    <span>Messenger</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                )}
                {settings.facebook_url && (
                  <a
                    href={settings.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-4 text-xs font-semibold text-primary hover:bg-surface-high"
                  >
                    <span>Facebook</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                )}
                {about.instagram_url && (
                  <a
                    href={about.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-4 text-xs font-semibold text-primary hover:bg-surface-high"
                  >
                    <span>Instagram</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                )}
                {about.tiktok_url && (
                  <a
                    href={about.tiktok_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-4 text-xs font-semibold text-primary hover:bg-surface-high"
                  >
                    <span>TikTok</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <div className="floating-card flex h-full min-h-[340px] flex-col overflow-hidden p-2">
            <iframe
              src={settings.map_embed_url}
              title={`${settings.business_name} Tagbilaran & Bohol Map`}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              className="min-h-[300px] flex-1 w-full rounded-xl border-0"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 pt-2.5 pb-1 text-xs">
              <span className="font-medium text-muted">
                Coverage: Tagbilaran · Panglao Airport &amp; Resorts · Calape
              </span>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(settings.address || 'Manga, Tagbilaran City, Bohol')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-secondary hover:underline"
              >
                <span>Open in Google Maps</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
