BEGIN;

-- Refuse deployment if the audited live boundary changed or if existing
-- invalid conversion records need individual review. Do not modify rows.
DO $guard$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'attribution_events'
          AND policyname = 'attribution_events_public_insert'
          AND cmd = 'INSERT'
          AND roles @> ARRAY['anon', 'authenticated']::name[]
    ) THEN
        RAISE EXCEPTION 'Expected public attribution INSERT policy missing';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM pg_catalog.pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'attribution_events'
          AND cmd IN ('INSERT', 'ALL')
          AND policyname <> 'attribution_events_public_insert'
          AND roles && ARRAY['public', 'anon', 'authenticated']::name[]
    ) THEN
        RAISE EXCEPTION 'Unexpected additional public attribution write policy';
    END IF;

    IF NOT pg_catalog.has_table_privilege(
        'service_role', 'public.lead_assignments', 'SELECT'
    ) OR NOT pg_catalog.has_table_privilege(
        'service_role', 'public.attribution_events', 'INSERT'
    ) THEN
        RAISE EXCEPTION 'Trusted inquiry API permissions differ from expected';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_proc p
        WHERE p.oid = pg_catalog.to_regprocedure(
            'public.get_owned_firm_attribution_period(text,date,date)'
        )
          AND p.prosecdef
    ) THEN
        RAISE EXCEPTION 'Expected secure reporting function missing';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_proc p
        WHERE p.oid = pg_catalog.to_regprocedure(
            'public.get_owned_firm_attribution_period(text,date,date)'
        )
          AND pg_catalog.btrim(pg_catalog.regexp_replace(p.prosrc, '[[:space:]]+', ' ', 'g'))
              = $expected$SELECT count(e.id) FILTER ( WHERE e.action = 'listing_impression' ), count(e.id) FILTER ( WHERE e.action = 'profile_view' ), count(e.id) FILTER ( WHERE e.action = 'click_phone' ), count(e.id) FILTER ( WHERE e.action = 'click_email' ), count(e.id) FILTER ( WHERE e.action = 'click_website' ), count(e.id) FILTER ( WHERE e.action IN ( 'click_phone', 'click_email', 'click_website' ) ), count(e.id) FILTER ( WHERE e.action = 'consultation_submit' ) FROM public.firms f LEFT JOIN public.attribution_events e ON e.firm_id = f.id AND ( p_start IS NULL OR e.occurred_at >= ( p_start::timestamp AT TIME ZONE 'America/Denver' ) ) AND ( p_end IS NULL OR e.occurred_at < ( (p_end + 1)::timestamp AT TIME ZONE 'America/Denver' ) ) WHERE f.id = p_firm_id AND public.epbl_can_read_owned_analytics(p_firm_id) AND ( (p_start IS NULL AND p_end IS NULL) OR ( p_start IS NOT NULL AND p_end IS NOT NULL AND p_start <= p_end ) ) GROUP BY f.id;$expected$
    ) THEN
        RAISE EXCEPTION 'Secure reporting definition changed since audit';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_index i
        WHERE i.indexrelid = pg_catalog.to_regclass(
            'public.attribution_events_one_consultation_per_firm_lead_idx'
        )
          AND i.indisunique AND i.indisvalid AND i.indisready
    ) THEN
        RAISE EXCEPTION 'Expected unique assignment-conversion index missing';
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.attribution_events e
        WHERE e.action = 'consultation_submit'
          AND (
              e.lead_id IS NULL OR NOT EXISTS (
                  SELECT 1 FROM public.lead_assignments a
                  WHERE a.lead_id = e.lead_id AND a.firm_id = e.firm_id
              )
          )
    ) THEN
        RAISE EXCEPTION 'Existing unverified conversions require review';
    END IF;
END;
$guard$;

-- Public engagement events remain available with no lead identifiers.
ALTER POLICY attribution_events_public_insert
ON public.attribution_events
WITH CHECK (
    action IN (
        'listing_impression',
        'profile_view',
        'click_phone',
        'click_email',
        'click_website'
    )
    AND lead_id IS NULL
    AND EXISTS (
        SELECT 1 FROM public.firms
        WHERE firms.id = attribution_events.firm_id
          AND firms.is_active = true
    )
);

-- Service-side conversion inserts must reference an existing assignment.
-- SECURITY INVOKER avoids elevating privileges. The trigger is INSERT-only
-- so existing lead deletion / ON DELETE SET NULL behavior is unchanged.
CREATE FUNCTION public.epbl_validate_conversion_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO pg_catalog
AS $validate$
BEGIN
    IF NEW.lead_id IS NULL OR NOT EXISTS (
        SELECT 1
        FROM public.lead_assignments a
        WHERE a.lead_id = NEW.lead_id
          AND a.firm_id = NEW.firm_id
    ) THEN
        RAISE EXCEPTION 'Consultation conversion requires a matching lead assignment'
            USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END;
$validate$;

REVOKE ALL ON FUNCTION public.epbl_validate_conversion_insert()
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.epbl_validate_conversion_insert()
TO service_role;

CREATE TRIGGER epbl_validate_conversion_insert
BEFORE INSERT ON public.attribution_events
FOR EACH ROW
WHEN (NEW.action = 'consultation_submit')
EXECUTE FUNCTION public.epbl_validate_conversion_insert();

-- Keep reporting signature, ownership/entitlement check, timezone, and
-- engagement counts. Only the consultation conversion filter changes.
CREATE OR REPLACE FUNCTION public.get_owned_firm_attribution_period(
    p_firm_id text,
    p_start date DEFAULT NULL,
    p_end date DEFAULT NULL
)
RETURNS TABLE (
    listing_impressions bigint,
    total_views bigint,
    phone_clicks bigint,
    email_clicks bigint,
    website_clicks bigint,
    total_clicks bigint,
    consultation_submissions bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
    SELECT
        count(e.id) FILTER (
            WHERE e.action = 'listing_impression'
        ),
        count(e.id) FILTER (
            WHERE e.action = 'profile_view'
        ),
        count(e.id) FILTER (
            WHERE e.action = 'click_phone'
        ),
        count(e.id) FILTER (
            WHERE e.action = 'click_email'
        ),
        count(e.id) FILTER (
            WHERE e.action = 'click_website'
        ),
        count(e.id) FILTER (
            WHERE e.action IN (
                'click_phone',
                'click_email',
                'click_website'
            )
        ),
        count(e.id) FILTER (
            WHERE e.action = 'consultation_submit'
              AND e.lead_id IS NOT NULL
              AND EXISTS (
                  SELECT 1
                  FROM public.lead_assignments a
                  WHERE a.lead_id = e.lead_id
                    AND a.firm_id = e.firm_id
              )
        )
    FROM public.firms f
    LEFT JOIN public.attribution_events e
        ON e.firm_id = f.id
        AND (
            p_start IS NULL OR
            e.occurred_at >= (
                p_start::timestamp
                AT TIME ZONE 'America/Denver'
            )
        )
        AND (
            p_end IS NULL OR
            e.occurred_at < (
                (p_end + 1)::timestamp
                AT TIME ZONE 'America/Denver'
            )
        )
    WHERE f.id = p_firm_id
      AND public.epbl_can_read_owned_analytics(p_firm_id)
      AND (
          (p_start IS NULL AND p_end IS NULL)
          OR (
              p_start IS NOT NULL
              AND p_end IS NOT NULL
              AND p_start <= p_end
          )
      )
    GROUP BY f.id;
$$;

-- Verify the security boundaries inside the same transaction.
DO $verify$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_class c
        JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relname = 'attribution_events'
          AND c.relrowsecurity
    ) THEN
        RAISE EXCEPTION 'Attribution RLS is not enabled';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_trigger t
        WHERE t.tgrelid = 'public.attribution_events'::regclass
          AND t.tgname = 'epbl_validate_conversion_insert'
          AND t.tgenabled IN ('O', 'A')
          AND NOT t.tgisinternal
    ) THEN
        RAISE EXCEPTION 'Conversion validation trigger missing';
    END IF;

    IF pg_catalog.has_function_privilege(
        'anon', 'public.get_owned_firm_attribution_period(text,date,date)', 'EXECUTE'
    ) OR NOT pg_catalog.has_function_privilege(
        'authenticated', 'public.get_owned_firm_attribution_period(text,date,date)', 'EXECUTE'
    ) THEN
        RAISE EXCEPTION 'Reporting execution grants changed unexpectedly';
    END IF;

    IF pg_catalog.has_function_privilege(
        'anon', 'public.epbl_validate_conversion_insert()', 'EXECUTE'
    ) OR pg_catalog.has_function_privilege(
        'authenticated', 'public.epbl_validate_conversion_insert()', 'EXECUTE'
    ) OR NOT pg_catalog.has_function_privilege(
        'service_role', 'public.epbl_validate_conversion_insert()', 'EXECUTE'
    ) THEN
        RAISE EXCEPTION 'Unexpected conversion trigger function grants';
    END IF;

    IF pg_catalog.has_any_column_privilege(
        'anon', 'public.lead_assignments', 'SELECT'
    ) OR pg_catalog.has_any_column_privilege(
        'authenticated', 'public.lead_assignments', 'SELECT'
    ) THEN
        RAISE EXCEPTION 'Lead assignment confidentiality boundary changed';
    END IF;
END;
$verify$;

COMMIT;
