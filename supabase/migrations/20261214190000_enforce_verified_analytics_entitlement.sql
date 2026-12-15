BEGIN;

-- Verify actual paid membership and firm ownership.

CREATE FUNCTION public.epbl_can_read_owned_analytics(
    p_firm_id text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.firms f
        WHERE f.id::text = p_firm_id
          AND f.user_id = auth.uid()
          AND public.epbl_effective_membership(
              f.id::text
          ) IN (
              'expert',
              'category-featured',
              'category-exclusive'
          )
    );
$$;

REVOKE ALL ON FUNCTION
public.epbl_can_read_owned_analytics(text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.epbl_can_read_owned_analytics(text)
TO authenticated;

-- Protect both reporting stores.

ALTER TABLE public.analytics
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.attribution_events
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.lead_assignments
ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS analytics_select_combined
ON public.analytics;

CREATE POLICY analytics_select_combined
ON public.analytics
FOR SELECT TO authenticated
USING (
    public.epbl_can_read_owned_analytics(firm_id::text)
    OR auth.jwt()->>'role' = 'superadmin'
);

DROP POLICY IF EXISTS attribution_events_owner_select
ON public.attribution_events;

CREATE POLICY attribution_events_owner_select
ON public.attribution_events
FOR SELECT TO authenticated
USING (
    public.epbl_can_read_owned_analytics(firm_id)
);

-- Existing administrator attribution policy is preserved.
-- Existing public event insertion policies are preserved.

REVOKE SELECT
ON public.analytics, public.attribution_events
FROM PUBLIC, anon;

REVOKE UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
ON public.analytics, public.attribution_events
FROM PUBLIC, anon, authenticated;

-- Inquiry assignments remain accessible through existing
-- authorized owner RPCs and trusted server operations.

REVOKE ALL
ON public.lead_assignments
FROM PUBLIC, anon, authenticated;

-- Secure current date-range engagement reporting.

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

-- Secure legacy analytics reporting as well.

CREATE OR REPLACE FUNCTION public.get_firm_analytics_summary(
    p_firm_id uuid
)
RETURNS TABLE (
    total_views bigint,
    total_clicks bigint,
    phone_clicks bigint,
    email_clicks bigint,
    website_clicks bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
    SELECT
        count(*) FILTER (
            WHERE a.event_type = 'view'
        ),
        count(*) FILTER (
            WHERE a.event_type IN (
                'click_phone',
                'click_email',
                'click_website'
            )
        ),
        count(*) FILTER (
            WHERE a.event_type = 'click_phone'
        ),
        count(*) FILTER (
            WHERE a.event_type = 'click_email'
        ),
        count(*) FILTER (
            WHERE a.event_type = 'click_website'
        )
    FROM public.analytics a
    WHERE a.firm_id = p_firm_id
      AND public.epbl_can_read_owned_analytics(
          p_firm_id::text
      )
    HAVING public.epbl_can_read_owned_analytics(
        p_firm_id::text
    );
$$;

-- Remove anonymous access, including access inherited
-- through PostgreSQL's PUBLIC function grants.

DO $$
DECLARE
    v_signature text;
BEGIN
    FOREACH v_signature IN ARRAY ARRAY[
        'public.get_owned_firm_attribution_period(text,date,date)',
        'public.get_firm_analytics_summary(uuid)',
        'public.get_owned_firm_inquiry_period(text,date,date)',
        'public.get_owned_firm_inquiry_summary(text)',
        'public.get_owned_firm_inquiry_summary_v2(text)'
    ]
    LOOP
        IF to_regprocedure(v_signature) IS NOT NULL THEN
            EXECUTE format(
                'REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon',
                v_signature
            );

            EXECUTE format(
                'GRANT EXECUTE ON FUNCTION %s TO authenticated',
                v_signature
            );
        END IF;
    END LOOP;
END;
$$;

COMMIT;