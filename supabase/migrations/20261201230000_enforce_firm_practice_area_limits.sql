-- EPBL membership practice-area enforcement.
-- Preserve existing profiles and descriptive specialties.
-- Do not rewrite existing firm records.

CREATE OR REPLACE FUNCTION public.epbl_practice_area_limit(
    p_plan text
)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
    SELECT CASE
        regexp_replace(
            lower(btrim(coalesce(p_plan, 'free'))),
            '[[:space:]_-]+',
            '-',
            'g'
        )
        WHEN 'expert' THEN 3
        WHEN 'pro' THEN 3
        WHEN 'featured' THEN 6
        WHEN 'category-featured' THEN 6
        WHEN 'market-exclusive' THEN 9
        WHEN 'category-exclusive' THEN 9
        ELSE 1
    END;
$function$;



-- Generated from the official application legal taxonomy.
CREATE OR REPLACE FUNCTION public.epbl_canonical_practice_area(
    p_value text
)
RETURNS text
LANGUAGE sql
IMMUTABLE
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
    SELECT mapping.canonical
    FROM (
        VALUES
        ('administrative law', 'practice:administrative-law'),
        ('adoption', 'practice:adoption'),
        ('appeals', 'practice:appeals'),
        ('assault', 'practice:assault'),
        ('asset protection', 'practice:asset-protection'),
        ('asylum', 'practice:asylum'),
        ('aviation law', 'practice:aviation-law'),
        ('bankruptcy', 'practice:bankruptcy'),
        ('bankruptcy finance', 'market:bankruptcy-finance'),
        ('bicycle accidents', 'practice:bicycle-accidents'),
        ('brain injury', 'practice:brain-injury'),
        ('business bankruptcy', 'practice:business-bankruptcy'),
        ('business corporate', 'market:business-corporate'),
        ('business formation', 'practice:business-formation'),
        ('business law', 'practice:business-law'),
        ('car accidents', 'practice:car-accidents'),
        ('catastrophic injury', 'practice:catastrophic-injury'),
        ('chapter 13 bankruptcy', 'practice:chapter-13-bankruptcy'),
        ('chapter 7 bankruptcy', 'practice:chapter-7-bankruptcy'),
        ('child custody', 'practice:child-custody'),
        ('child support', 'practice:child-support'),
        ('citizenship', 'practice:citizenship'),
        ('citizenship and naturalization', 'practice:citizenship'),
        ('civil litigation', 'market:civil-litigation'),
        ('class actions', 'practice:class-actions'),
        ('commercial litigation', 'practice:commercial-litigation'),
        ('commercial real estate', 'practice:commercial-real-estate'),
        ('commercial transactions', 'practice:commercial-transactions'),
        ('constitutional law', 'practice:constitutional-law'),
        ('construction accidents', 'practice:construction-accidents'),
        ('construction law', 'practice:construction-law'),
        ('consumer protection', 'practice:consumer-protection'),
        ('contract disputes', 'practice:contract-disputes'),
        ('contracts', 'practice:contracts'),
        ('copyright law', 'practice:copyright-law'),
        ('corporate law', 'practice:corporate-law'),
        ('criminal defense', 'market:criminal-defense'),
        ('criminal law', 'practice:criminal-law'),
        ('daca', 'practice:daca'),
        ('debt defense', 'practice:debt-defense'),
        ('defamation', 'practice:defamation'),
        ('deportation defense', 'practice:deportation-defense'),
        ('divorce', 'practice:divorce'),
        ('dog bites', 'practice:dog-bites'),
        ('domestic violence defense', 'practice:domestic-violence-defense'),
        ('drug crimes', 'practice:drug-crimes'),
        ('dwi dui', 'practice:dwi-dui'),
        ('education law', 'practice:education-law'),
        ('elder law', 'practice:elder-law'),
        ('employee benefits', 'practice:employee-benefits'),
        ('employment', 'market:employment'),
        ('employment contracts', 'practice:employment-contracts'),
        ('employment law', 'practice:employment-law'),
        ('employment visas', 'practice:employment-visas'),
        ('energy law', 'practice:energy-law'),
        ('entertainment law', 'practice:entertainment-law'),
        ('environmental law', 'practice:environmental-law'),
        ('estate litigation', 'practice:estate-litigation'),
        ('estate planning', 'practice:estate-planning'),
        ('estate planning probate', 'market:estate-planning-probate'),
        ('expungement', 'practice:expungement'),
        ('expungement and record sealing', 'practice:expungement'),
        ('family immigration', 'practice:family-immigration'),
        ('family law', 'market:family-law'),
        ('fathers rights', 'practice:fathers-rights'),
        ('federal crimes', 'practice:federal-crimes'),
        ('foreclosure', 'practice:foreclosure'),
        ('franchise law', 'practice:franchise-law'),
        ('government benefits', 'market:government-benefits'),
        ('grandparents rights', 'practice:grandparents-rights'),
        ('green cards', 'practice:green-cards'),
        ('guardianship', 'practice:guardianship'),
        ('health care law', 'practice:health-care-law'),
        ('immigration', 'market:immigration'),
        ('insurance disputes', 'practice:insurance-disputes'),
        ('intellectual property', 'practice:intellectual-property'),
        ('international law', 'practice:international-law'),
        ('investor visas', 'practice:investor-visas'),
        ('juvenile defense', 'practice:juvenile-defense'),
        ('landlord and tenant', 'practice:landlord-tenant'),
        ('landlord tenant', 'practice:landlord-tenant'),
        ('legal separation', 'practice:legal-separation'),
        ('maritime law', 'practice:maritime-law'),
        ('medical malpractice', 'practice:medical-malpractice'),
        ('mergers and acquisitions', 'practice:mergers-and-acquisitions'),
        ('motorcycle accidents', 'practice:motorcycle-accidents'),
        ('noncompete agreements', 'practice:noncompete-agreements'),
        ('nonprofit law', 'practice:nonprofit-law'),
        ('nursing home abuse', 'practice:nursing-home-abuse'),
        ('oil and gas', 'practice:oil-and-gas'),
        ('partnership disputes', 'practice:partnership-disputes'),
        ('patent law', 'practice:patent-law'),
        ('pedestrian accidents', 'practice:pedestrian-accidents'),
        ('personal injury', 'market:personal-injury'),
        ('premises liability', 'practice:premises-liability'),
        ('prenuptial agreements', 'practice:prenuptial-agreements'),
        ('probate', 'practice:probate'),
        ('probation violations', 'practice:probation-violations'),
        ('product liability', 'practice:product-liability'),
        ('property disputes', 'practice:property-disputes'),
        ('protective orders', 'practice:protective-orders'),
        ('real estate', 'practice:real-estate'),
        ('real estate construction', 'market:real-estate-construction'),
        ('residential real estate', 'practice:residential-real-estate'),
        ('rideshare accidents', 'practice:rideshare-accidents'),
        ('sex crimes', 'practice:sex-crimes'),
        ('sexual harassment', 'practice:sexual-harassment'),
        ('slip and fall', 'practice:slip-and-fall'),
        ('social security disability', 'practice:social-security-disability'),
        ('specialized law', 'market:specialized-law'),
        ('spinal cord injury', 'practice:spinal-cord-injury'),
        ('tax controversy', 'practice:tax-controversy'),
        ('tax law', 'practice:tax-law'),
        ('theft', 'practice:theft'),
        ('trademark law', 'practice:trademark-law'),
        ('truck accidents', 'practice:truck-accidents'),
        ('trusts', 'practice:trusts'),
        ('veterans benefits', 'practice:veterans-benefits'),
        ('wage and hour', 'practice:wage-and-hour'),
        ('white collar crimes', 'practice:white-collar-crimes'),
        ('wills', 'practice:wills'),
        ('workers compensation', 'practice:workers-compensation'),
        ('workplace discrimination', 'practice:workplace-discrimination'),
        ('wrongful death', 'practice:wrongful-death'),
        ('wrongful termination', 'practice:wrongful-termination'),
        ('zoning and land use', 'practice:zoning-and-land-use')
    ) AS mapping(alias, canonical)
    WHERE mapping.alias = btrim(
        regexp_replace(
            lower(btrim(coalesce(p_value, '')) COLLATE "C"),
            '[^a-z0-9]+',
            ' ',
            'g'
        )
    );
$function$;

CREATE OR REPLACE FUNCTION public.epbl_guard_practice_areas()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_owner_request boolean;
    v_limit integer;
    v_count integer;
    v_selection text;
BEGIN
    v_owner_request :=
        current_user IN ('authenticated', 'anon');

    IF TG_OP = 'UPDATE' THEN

        -- Preserve administrator-controlled category changes.
        IF v_owner_request AND (
            NEW.practice_areas IS DISTINCT FROM OLD.practice_areas
            OR NEW.category IS DISTINCT FROM OLD.category
            OR NEW.primary_category IS DISTINCT FROM OLD.primary_category
        ) THEN
            RAISE EXCEPTION
                'Practice-area changes require administrator review.'
                USING ERRCODE = '42501';
        END IF;

        -- Do not block ordinary edits or existing legacy records.
        IF NEW.practice_areas IS NOT DISTINCT FROM OLD.practice_areas THEN
            RETURN NEW;
        END IF;

    END IF;

    v_limit := public.epbl_practice_area_limit(
        coalesce(NEW.plan_key, NEW.plan, 'free')
    );

    IF EXISTS (
        SELECT 1
        FROM unnest(NEW.practice_areas) AS value
        WHERE public.epbl_canonical_practice_area(value) IS NULL
    ) THEN
        RAISE EXCEPTION
            'Unknown or invalid practice-area selection.'
            USING ERRCODE = '23514';
    END IF;

    SELECT count(DISTINCT
        public.epbl_canonical_practice_area(value)
    )
    INTO v_count
    FROM unnest(NEW.practice_areas) AS value;

    -- Owner-created listings must begin on Free.
    IF TG_OP = 'INSERT' AND v_owner_request THEN

        IF lower(btrim(coalesce(NEW.plan_key, 'free'))) <> 'free'
            OR lower(btrim(coalesce(NEW.plan, 'free'))) <> 'free'
        THEN
            RAISE EXCEPTION
                'New owner listings must begin on Free.'
                USING ERRCODE = '23514';
        END IF;

        v_limit := 1;

        IF v_count <> 1 THEN
            RAISE EXCEPTION
                'Select exactly one practice area when registering.'
                USING ERRCODE = '23514';
        END IF;

        SELECT public.epbl_canonical_practice_area(value) INTO v_selection
        FROM unnest(NEW.practice_areas) AS value
        LIMIT 1;

        IF NEW.category IS NULL
            OR NEW.primary_category IS NULL
            OR public.epbl_canonical_practice_area(NEW.category)
                IS DISTINCT FROM v_selection
            OR public.epbl_canonical_practice_area(NEW.primary_category)
                IS DISTINCT FROM v_selection
        THEN
            RAISE EXCEPTION
                'Registration categories must match the selected practice area.'
                USING ERRCODE = '23514';
        END IF;

    END IF;

    IF v_count > v_limit THEN
        RAISE EXCEPTION
            'Membership allows up to % selected practice areas.',
            v_limit
            USING ERRCODE = '23514';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM unnest(NEW.practice_areas) AS value
        WHERE value IS NULL OR btrim(value) = ''
    ) THEN
        RAISE EXCEPTION
            'Practice-area selections cannot be empty.'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$function$;


CREATE TRIGGER epbl_guard_practice_areas_trigger
BEFORE INSERT OR UPDATE OF
    practice_areas,
    category,
    primary_category
ON public.firms
FOR EACH ROW
EXECUTE FUNCTION public.epbl_guard_practice_areas();


-- Authorized owner management of selected practice areas.
-- Does not change advertising markets, billing or specialties.


-- Authoritative commercial membership entitlement.
-- Promotional labels alone do not grant paid benefits.

CREATE OR REPLACE FUNCTION public.epbl_effective_membership(
    p_firm_id text
)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
    SELECT coalesce((
        SELECT CASE

            -- Verified premium reservation and matching ownership.
            WHEN f.plan_key IN (
                'category-featured',
                'category-exclusive'
            )
            AND EXISTS (
                SELECT 1
                FROM public.get_public_paid_premium_placements() AS p
                JOIN public.premium_inventory_reservations AS r
                  ON r.firm_id = p.firm_id
                 AND r.plan_key = p.plan_key
                 AND r.legal_market = p.legal_market
                 AND r.status = 'active'
                WHERE p.firm_id = f.id::text
                  AND p.plan_key = f.plan_key
                  AND r.user_id = f.user_id
            )
            THEN f.plan_key

            -- Stripe Expert membership with retained checkout evidence.
            WHEN f.plan_key = 'expert'
              AND f.plan = 'expert'
              AND f.payment_status IN ('paid', 'past_due')
              AND f.stripe_subscription_id ~ '^sub_[A-Za-z0-9]+$'
              AND f.stripe_customer_id ~ '^cus_[A-Za-z0-9]+$'
              AND EXISTS (
                  SELECT 1
                  FROM public.stripe_checkout_attempts AS a
                  WHERE a.firm_id = f.id::text
                    AND a.user_id = f.user_id
                    AND a.stripe_session_id ~
                        '^cs_(live|test)_[A-Za-z0-9]+$'
                    AND NOT EXISTS (
                        SELECT 1
                        FROM public.expert_checkout_cancellation_history AS h
                        WHERE h.attempt_id = a.attempt_id
                           OR h.stripe_session_id = a.stripe_session_id
                           OR h.stripe_subscription_id =
                               f.stripe_subscription_id
                    )
              )
            THEN 'expert'

            -- Existing administrator-confirmed manual Expert workflow.
            WHEN f.plan_key = 'expert'
              AND f.plan = 'expert'
              AND f.payment_status = 'paid'
              AND f.stripe_subscription_id IS NULL
              AND f.stripe_customer_id IS NULL
              AND NOT EXISTS (
                  SELECT 1
                  FROM public.stripe_checkout_attempts AS a
                  WHERE a.firm_id = f.id::text
              )
              AND EXISTS (
                  SELECT 1
                  FROM public.firm_plan_change_requests AS r
                  WHERE r.firm_id = f.id::text
                    AND r.requested_by = f.user_id
                    AND r.requested_plan = 'expert'
                    AND r.status = 'completed'
                    AND r.payment_amount_cents = 29900
                    AND length(btrim(r.payment_reference))
                        BETWEEN 5 AND 200
                    AND r.payment_confirmed_at IS NOT NULL
                    AND r.resolved_at IS NOT NULL
                    AND r.resolved_by IS NOT NULL
              )
            THEN 'expert'

            ELSE 'free'
        END
        FROM public.firms AS f
        WHERE f.id::text = p_firm_id
          AND f.user_id IS NOT NULL
    ), 'free');
$function$;

REVOKE ALL ON FUNCTION
    public.epbl_effective_membership(text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.epbl_effective_membership(text)
TO service_role;


-- Owner-only access for dashboard membership limits.

CREATE OR REPLACE FUNCTION public.epbl_get_my_effective_membership(
    p_firm_id text
)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
BEGIN
    IF auth.uid() IS NULL OR NOT EXISTS (
        SELECT 1
        FROM public.firms AS f
        WHERE f.id::text = p_firm_id
          AND f.user_id = auth.uid()
    ) THEN
        RAISE EXCEPTION 'Not authorized to read this membership.'
            USING ERRCODE = '42501';
    END IF;

    RETURN public.epbl_effective_membership(p_firm_id);
END;
$function$;

REVOKE ALL ON FUNCTION
    public.epbl_get_my_effective_membership(text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.epbl_get_my_effective_membership(text)
TO authenticated;


CREATE OR REPLACE FUNCTION public.epbl_update_my_practice_areas(
    p_firm_id text,
    p_practice_areas text[]
)
RETURNS text[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_user_id uuid;
    v_plan text;
    v_limit integer;
    v_selections text[];
    v_saved text[];
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required.'
            USING ERRCODE = '42501';
    END IF;

    -- Verify ownership and lock the record against concurrent changes.
    SELECT coalesce(f.plan_key, f.plan, 'free')
    INTO v_plan
    FROM public.firms AS f
    WHERE f.id::text = p_firm_id
      AND f.user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Not authorized to manage this firm.'
            USING ERRCODE = '42501';
    END IF;

    -- Resolve verified entitlement after acquiring the firm row lock.
    v_plan := public.epbl_effective_membership(p_firm_id);
    v_limit := public.epbl_practice_area_limit(v_plan);

    IF coalesce(cardinality(p_practice_areas), 0) = 0 THEN
        RAISE EXCEPTION 'Select at least one practice area.'
            USING ERRCODE = '23514';
    END IF;

    IF array_ndims(p_practice_areas) IS DISTINCT FROM 1 THEN
        RAISE EXCEPTION 'Invalid practice-area selection format.'
            USING ERRCODE = '23514';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM unnest(p_practice_areas) AS item
        WHERE public.epbl_canonical_practice_area(item) IS NULL
    ) THEN
        RAISE EXCEPTION 'Unknown or invalid practice-area selection.'
            USING ERRCODE = '23514';
    END IF;

    -- Deduplicate equivalent aliases and store canonical slugs.
    SELECT array_agg(
        split_part(canonical, ':', 2)
        ORDER BY first_position
    )
    INTO v_selections
    FROM (
        SELECT
            public.epbl_canonical_practice_area(item) AS canonical,
            min(position) AS first_position
        FROM unnest(p_practice_areas)
            WITH ORDINALITY AS selections(item, position)
        GROUP BY public.epbl_canonical_practice_area(item)
    ) AS normalized;

    IF cardinality(v_selections) > v_limit THEN
        RAISE EXCEPTION
            'Your membership allows up to % selected practice areas.',
            v_limit
            USING ERRCODE = '23514';
    END IF;

    -- This is the only firm field this function may modify.
    UPDATE public.firms AS f
    SET practice_areas = v_selections
    WHERE f.id::text = p_firm_id
      AND f.user_id = v_user_id
    RETURNING f.practice_areas INTO v_saved;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Practice-area update failed.'
            USING ERRCODE = '42501';
    END IF;

    RETURN v_saved;
END;
$function$;

REVOKE ALL ON FUNCTION
    public.epbl_update_my_practice_areas(text, text[])
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.epbl_update_my_practice_areas(text, text[])
TO authenticated;


-- Secure premium video management.
-- Existing promotional and administrator-managed videos are preserved.

CREATE OR REPLACE FUNCTION public.epbl_guard_video_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
BEGIN
    IF current_user IN ('authenticated', 'anon') THEN

        IF TG_OP = 'INSERT' THEN
            IF NEW.video_url IS NOT NULL THEN
                RAISE EXCEPTION
                    'Video management requires verified premium access.'
                    USING ERRCODE = '42501';
            END IF;
        ELSE
            IF NEW.video_url IS DISTINCT FROM OLD.video_url THEN
                RAISE EXCEPTION
                    'Use authorized premium video management.'
                    USING ERRCODE = '42501';
            END IF;
        END IF;

    END IF;

    RETURN NEW;
END;
$function$;

CREATE TRIGGER epbl_guard_video_write_trigger
BEFORE INSERT OR UPDATE OF video_url
ON public.firms
FOR EACH ROW
EXECUTE FUNCTION public.epbl_guard_video_write();


CREATE OR REPLACE FUNCTION public.epbl_update_my_video(
    p_firm_id text,
    p_video_url text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_user_id uuid;
    v_video text;
    v_saved text;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required.'
            USING ERRCODE = '42501';
    END IF;

    -- Verify ownership and serialize against membership changes.
    PERFORM 1
    FROM public.firms AS f
    WHERE f.id::text = p_firm_id
      AND f.user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Not authorized to manage this firm.'
            USING ERRCODE = '42501';
    END IF;

    -- Reuse the established verified premium entitlement mechanism.
    IF NOT EXISTS (
        SELECT 1
        FROM public.get_public_paid_premium_placements() AS p
        JOIN public.premium_inventory_reservations AS r
          ON r.firm_id = p.firm_id
         AND r.plan_key = p.plan_key
         AND r.legal_market = p.legal_market
         AND r.status = 'active'
        WHERE p.firm_id = p_firm_id
          AND r.user_id = v_user_id
          AND p.plan_key IN (
              'category-featured',
              'category-exclusive'
          )
    ) THEN
        RAISE EXCEPTION
            'Verified Silver or Gold membership required.'
            USING ERRCODE = '42501';
    END IF;

    v_video := nullif(btrim(p_video_url), '');

    -- Accept only HTTPS YouTube or Vimeo links.
    -- Reject whitespace, control characters and backslashes.
    IF v_video IS NOT NULL AND (
        length(v_video) > 2048
        OR v_video !~*
            '^https://(www[.])?(youtube[.]com|youtu[.]be|vimeo[.]com)/[^[:space:][:cntrl:]]+$'
        OR strpos(v_video, chr(92)) > 0
    ) THEN
        RAISE EXCEPTION
            'Enter a valid HTTPS YouTube or Vimeo URL.'
            USING ERRCODE = '23514';
    END IF;

    UPDATE public.firms AS f
    SET video_url = v_video
    WHERE f.id::text = p_firm_id
      AND f.user_id = v_user_id
    RETURNING f.video_url INTO v_saved;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Video update failed.'
            USING ERRCODE = '42501';
    END IF;

    RETURN v_saved;
END;
$function$;

REVOKE ALL ON FUNCTION
    public.epbl_update_my_video(text, text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.epbl_update_my_video(text, text)
TO authenticated;


-- Public video eligibility follows verified commercial entitlement.
-- Static promotional demonstrations remain separately managed.

CREATE OR REPLACE FUNCTION public.epbl_get_public_premium_videos()
RETURNS TABLE (
    firm_id text,
    video_url text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
    SELECT DISTINCT
        f.id::text,
        btrim(f.video_url)
    FROM public.get_public_paid_premium_placements() AS p
    JOIN public.firms AS f
        ON f.id::text = p.firm_id
    WHERE p.plan_key IN (
        'category-featured',
        'category-exclusive'
    )
      AND f.is_active IS TRUE
      AND f.approved IS TRUE
      AND f.status = 'active'
      AND nullif(btrim(f.video_url), '') IS NOT NULL;
$function$;

REVOKE ALL ON FUNCTION
    public.epbl_get_public_premium_videos()
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.epbl_get_public_premium_videos()
TO anon, authenticated, service_role;


-- Owners may retrieve their own saved video, including after cancellation.

CREATE OR REPLACE FUNCTION public.epbl_get_my_video(
    p_firm_id text
)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_user_id uuid := auth.uid();
    v_video text;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required.'
            USING ERRCODE = '42501';
    END IF;

    SELECT f.video_url
    INTO v_video
    FROM public.firms AS f
    WHERE f.id::text = p_firm_id
      AND f.user_id = v_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Not authorized to read this firm video.'
            USING ERRCODE = '42501';
    END IF;

    RETURN v_video;
END;
$function$;

REVOKE ALL ON FUNCTION
    public.epbl_get_my_video(text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.epbl_get_my_video(text)
TO authenticated;


-- Preserve existing non-video SELECT permissions.
-- Where a table-wide SELECT grant exists, replace it with
-- equivalent column grants excluding the protected video column.
-- Never grant a role access to previously inaccessible columns.

DO $permissions$
DECLARE
    v_role text;
    v_columns text;
BEGIN
    FOREACH v_role IN ARRAY ARRAY['anon', 'authenticated']
    LOOP
        IF has_table_privilege(
            v_role,
            'public.firms',
            'SELECT WITH GRANT OPTION'
        ) THEN
            RAISE EXCEPTION 'Unexpected SELECT grant option for %',
                v_role;
        END IF;

        IF has_table_privilege(
            v_role,
            'public.firms',
            'SELECT'
        ) THEN
            SELECT string_agg(
                format('%I', a.attname),
                ', ' ORDER BY a.attnum
            )
            INTO v_columns
            FROM pg_attribute AS a
            WHERE a.attrelid = 'public.firms'::regclass
              AND a.attnum > 0
              AND NOT a.attisdropped
              AND a.attname <> 'video_url'
              AND has_column_privilege(
                  v_role,
                  'public.firms',
                  a.attname,
                  'SELECT'
              );

            EXECUTE format(
                'REVOKE SELECT ON TABLE public.firms FROM %I',
                v_role
            );

            IF v_columns IS NOT NULL THEN
                EXECUTE format(
                    'GRANT SELECT (%s) ON public.firms TO %I',
                    v_columns,
                    v_role
                );
            END IF;
        END IF;

        EXECUTE format(
            'REVOKE SELECT (video_url) ON public.firms FROM %I',
            v_role
        );

        IF has_column_privilege(
            v_role,
            'public.firms',
            'video_url',
            'SELECT'
        ) THEN
            RAISE EXCEPTION
                'Inherited video read privileges require review: %',
                v_role;
        END IF;
    END LOOP;
END;
$permissions$;



-- EPBL legacy billing and administrator permission hardening.
-- Preserve existing SELECT permissions and trusted backend access.
-- Browser roles must not directly modify commercial payment evidence.

DO $security$
DECLARE
    v_table text;
    v_role text;
    v_columns text;
    v_privilege text;
    v_oid oid;
BEGIN
    FOREACH v_table IN ARRAY ARRAY[
        'admin_users',
        'firm_subscriptions',
        'payments',
        'subscriptions',
        'firm_plan_change_requests',
        'stripe_checkout_attempts',
        'premium_inventory_reservations',
        'premium_inventory_market_locks',
        'expert_checkout_cancellation_history'
    ]
    LOOP
        v_oid := to_regclass(
            format('public.%I', v_table)
        );

        IF v_oid IS NULL THEN
            RAISE EXCEPTION
                'Required security table missing: %', v_table;
        END IF;

        EXECUTE format(
            'REVOKE INSERT, UPDATE, DELETE, TRUNCATE,
             REFERENCES, TRIGGER ON TABLE public.%I
             FROM PUBLIC, anon, authenticated',
            v_table
        );

        SELECT string_agg(
            quote_ident(attname), ', ' ORDER BY attnum
        )
        INTO v_columns
        FROM pg_attribute
        WHERE attrelid = v_oid
          AND attnum > 0
          AND NOT attisdropped;

        EXECUTE format(
            'REVOKE INSERT (%s), UPDATE (%s),
             REFERENCES (%s) ON TABLE public.%I
             FROM PUBLIC, anon, authenticated',
            v_columns,
            v_columns,
            v_columns,
            v_table
        );

        FOREACH v_role IN ARRAY ARRAY[
            'anon','authenticated'
        ]
        LOOP
            FOREACH v_privilege IN ARRAY ARRAY[
                'INSERT','UPDATE','DELETE',
                'TRUNCATE','REFERENCES','TRIGGER'
            ]
            LOOP
                IF has_table_privilege(
                    v_role,v_oid,v_privilege
                ) THEN
                    RAISE EXCEPTION
                        'Unexpected inherited privilege: % % %',
                        v_role,v_table,v_privilege;
                END IF;
            END LOOP;

            IF EXISTS (
                SELECT 1
                FROM pg_attribute a
                WHERE a.attrelid = v_oid
                  AND a.attnum > 0
                  AND NOT a.attisdropped
                  AND (
                      has_column_privilege(
                          v_role,v_oid,a.attnum,'INSERT'
                      )
                      OR has_column_privilege(
                          v_role,v_oid,a.attnum,'UPDATE'
                      )
                      OR has_column_privilege(
                          v_role,v_oid,a.attnum,'REFERENCES'
                      )
                  )
            ) THEN
                RAISE EXCEPTION
                    'Unexpected column write privilege: % %',
                    v_role,v_table;
            END IF;
        END LOOP;
    END LOOP;
END;
$security$;
