import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import type { PublicSectionsConfig } from '@/types';

interface PublicSectionGuardProps {
  section: keyof PublicSectionsConfig;
  alternateSection?: keyof PublicSectionsConfig;
  title?: string;
}

export function PublicSectionGuard({
  section,
  alternateSection,
  title = 'Section Currently Paused',
}: PublicSectionGuardProps) {
  const { settings } = useSiteSettings();
  const enabled =
    settings.public_sections[section] ||
    (alternateSection ? settings.public_sections[alternateSection] : false);

  if (enabled) {
    return <Outlet />;
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">{title}</h1>
      <p className="text-sm text-muted">
        This page is temporarily hidden in site settings. Explore our other available services below.
      </p>
      <Link
        to="/"
        className="floating-control inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold text-white"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Back to Home</span>
      </Link>
    </div>
  );
}
