import type { CoverflowSlide } from '@/components/gallery/CoverflowGallery';
import type { TourPackage } from '@/types';

export const TOUR_SLIDE_LABELS: Record<string, string> = {
  highlight: 'Tour Highlight',
  stop: 'Itinerary Stop',
};

export function buildTourSlides(tour: TourPackage): {
  slides: CoverflowSlide[];
  stopSlideIndex: Map<string, number>;
} {
  const result: CoverflowSlide[] = [];
  const indexByStop = new Map<string, number>();
  const seenUrls = new Set<string>();

  const galleryPool = tour.gallery_urls?.length ? tour.gallery_urls : [tour.hero_image_url];
  const heroUrl = tour.hero_image_url || galleryPool[0];

  if (heroUrl) {
    seenUrls.add(heroUrl);
    result.push({
      id: `${tour.id}-hero`,
      title: tour.name,
      category: 'highlight',
      image_url: heroUrl,
      caption: tour.blurb,
    });
  }

  tour.stops.forEach((stop, idx) => {
    if (!stop.image_url) return;
    const existingIdx = result.findIndex((item) => item.image_url === stop.image_url);
    if (existingIdx >= 0 && idx === 0) {
      indexByStop.set(stop.name, existingIdx);
      return;
    }
    seenUrls.add(stop.image_url);
    indexByStop.set(stop.name, result.length);
    result.push({
      id: `${tour.id}-stop-${idx}-${stop.name}`,
      title: stop.name,
      category: 'stop',
      image_url: stop.image_url,
      caption: stop.fee_label || stop.note || `Stop ${idx + 1} preview`,
    });
  });

  galleryPool.forEach((url, idx) => {
    if (!url || seenUrls.has(url)) return;
    seenUrls.add(url);
    result.push({
      id: `${tour.id}-gallery-${idx}`,
      title: `${tour.name} · Photo ${result.length + 1}`,
      category: 'highlight',
      image_url: url,
      caption: tour.blurb,
    });
  });

  return { slides: result, stopSlideIndex: indexByStop };
}
