-- ============================================================================
-- RJ MOTORBIKE AND CAR RENTAL — REMOVE FUEL FROM TOUR INCLUSIONS
-- ============================================================================

update public.tour_packages
set
  inclusions = coalesce(
    (
      select array_agg(item order by ord)
      from unnest(inclusions) with ordinality as t(item, ord)
      where lower(btrim(item)) <> 'fuel'
    ),
    '{}'::text[]
  ),
  updated_at = timezone('utc', now())
where exists (
  select 1
  from unnest(inclusions) as item
  where lower(btrim(item)) = 'fuel'
);
