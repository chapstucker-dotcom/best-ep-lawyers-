BEGIN;

ALTER TABLE public.firm_plan_change_requests
DROP CONSTRAINT firm_plan_change_requests_requested_plan_check;

ALTER TABLE public.firm_plan_change_requests
ADD CONSTRAINT firm_plan_change_requests_requested_plan_check
CHECK (
    requested_plan IN (
        'free',
        'expert',
        'category-featured',
        'category-exclusive'
    )
);

CREATE OR REPLACE FUNCTION public.request_firm_plan_change(
    p_firm_id text,
    p_requested_plan text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_user uuid := auth.uid();
    v_firm public.firms%ROWTYPE;
    v_current_plan text;
    v_existing public.firm_plan_change_requests%ROWTYPE;
    v_request_id uuid;
BEGIN
    IF v_user IS NULL
       OR p_requested_plan IS NULL
       OR p_requested_plan NOT IN (
           'free',
           'expert',
           'category-featured',
           'category-exclusive'
       )
    THEN
        RAISE EXCEPTION 'Invalid membership request';
    END IF;

    SELECT * INTO v_firm
    FROM public.firms
    WHERE id = p_firm_id
      AND user_id = v_user
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Firm ownership could not be verified'
            USING ERRCODE = '42501';
    END IF;

    IF v_firm.is_active IS FALSE THEN
        RAISE EXCEPTION 'Firm is inactive';
    END IF;

    v_current_plan := replace(
        lower(trim(coalesce(
            nullif(v_firm.plan_key, ''),
            nullif(v_firm.plan, ''),
            'free'
        ))), '_', '-'
    );

    IF v_current_plan = 'basic' THEN
        v_current_plan := 'free';
    END IF;

    IF v_current_plan = p_requested_plan THEN

        IF p_requested_plan NOT IN (
            'category-featured',
            'category-exclusive'
        )
        OR v_firm.stripe_customer_id IS NOT NULL
        OR v_firm.stripe_subscription_id IS NOT NULL
        OR EXISTS (
            SELECT 1
            FROM public.premium_inventory_reservations
            WHERE firm_id = p_firm_id
              AND status IN (
                  'approved',
                  'checkout_pending',
                  'active'
              )
        )
        OR EXISTS (
            SELECT 1
            FROM public.firm_plan_change_requests
            WHERE firm_id = p_firm_id
              AND status = 'completed'
              AND payment_reference IS NOT NULL
              AND requested_plan = p_requested_plan
        )
        THEN
            RAISE EXCEPTION 'This is already your current membership';
        END IF;

    END IF;

    SELECT * INTO v_existing
    FROM public.firm_plan_change_requests
    WHERE firm_id = p_firm_id
      AND status = 'pending';

    IF FOUND THEN

        IF v_existing.requested_by = v_user
           AND v_existing.requested_plan = p_requested_plan
        THEN
            RETURN v_existing.id;
        END IF;

        RAISE EXCEPTION 'Your firm already has a pending membership request';

    END IF;

    INSERT INTO public.firm_plan_change_requests (
        firm_id,
        requested_by,
        current_plan,
        requested_plan,
        legal_market
    )
    VALUES (
        p_firm_id,
        v_user,
        v_current_plan,
        p_requested_plan,
        coalesce(
            nullif(v_firm.primary_category, ''),
            v_firm.category
        )
    )
    RETURNING id INTO v_request_id;

    RETURN v_request_id;
END;
$function$;

CREATE FUNCTION public.approve_premium_availability(
    p_request_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_admin uuid := auth.uid();
    v_firm_id text;
    v_firm public.firms%ROWTYPE;
    v_request public.firm_plan_change_requests%ROWTYPE;
    v_existing public.premium_inventory_reservations%ROWTYPE;
    v_market text;
    v_request_market text;
    v_current_plan text;
    v_price_id text;
    v_amount integer;
    v_reservation_id uuid;
BEGIN
    IF v_admin IS NULL OR NOT EXISTS (
        SELECT 1
        FROM public.admin_users
        WHERE user_id = v_admin
          AND role = 'super_admin'
    ) THEN
        RAISE EXCEPTION 'Administrator access required'
            USING ERRCODE = '42501';
    END IF;

    PERFORM set_config('lock_timeout', '5s', true);

    SELECT firm_id INTO v_firm_id
    FROM public.firm_plan_change_requests
    WHERE id = p_request_id
      AND status = 'pending'
      AND requested_plan IN (
          'category-featured',
          'category-exclusive'
      );

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pending premium request not found';
    END IF;

    SELECT * INTO v_firm
    FROM public.firms
    WHERE id = v_firm_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Firm not found';
    END IF;

    SELECT * INTO v_request
    FROM public.firm_plan_change_requests
    WHERE id = p_request_id
      AND firm_id = v_firm_id
      AND status = 'pending'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Request is no longer pending';
    END IF;

    IF v_firm.user_id IS NULL
       OR v_firm.user_id IS DISTINCT FROM v_request.requested_by
       OR v_firm.is_active IS FALSE
    THEN
        RAISE EXCEPTION 'Firm ownership or eligibility requires review';
    END IF;

    v_current_plan := replace(
        lower(trim(coalesce(
            nullif(v_firm.plan_key, ''),
            nullif(v_firm.plan, ''),
            'free'
        ))), '_', '-'
    );

    IF v_current_plan = 'basic' THEN
        v_current_plan := 'free';
    END IF;

    IF v_current_plan IS DISTINCT FROM v_request.current_plan THEN
        RAISE EXCEPTION 'Membership changed after request submission';
    END IF;

    v_market := trim(both '-' from regexp_replace(
        lower(trim(coalesce(
            nullif(v_firm.primary_category, ''),
            v_firm.category,
            ''
        ))),
        '[^a-z0-9]+', '-', 'g'
    ));

    v_request_market := trim(both '-' from regexp_replace(
        lower(trim(coalesce(v_request.legal_market, ''))),
        '[^a-z0-9]+', '-', 'g'
    ));

    IF v_market IS DISTINCT FROM v_request_market THEN
        RAISE EXCEPTION 'Legal market changed after request submission';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.premium_inventory_market_locks
        WHERE legal_market = v_market
    ) THEN
        RAISE EXCEPTION 'Premium placement is unavailable for this legal market';
    END IF;

    SELECT * INTO v_existing
    FROM public.premium_inventory_reservations
    WHERE request_id = p_request_id
    FOR UPDATE;

    IF FOUND THEN

        IF v_existing.status = 'approved'
           AND v_existing.expires_at > now()
        THEN
            RETURN v_existing.id;
        END IF;

        RAISE EXCEPTION 'Existing reservation requires reconciliation';

    END IF;

    IF v_firm.stripe_customer_id IS NOT NULL
       OR v_firm.stripe_subscription_id IS NOT NULL
       OR EXISTS (
           SELECT 1
           FROM public.stripe_checkout_attempts
           WHERE firm_id = v_firm.id
       )
    THEN
        RAISE EXCEPTION 'Existing billing activity requires reconciliation';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.firm_plan_change_requests
        WHERE firm_id = v_firm.id
          AND status = 'completed'
          AND payment_reference IS NOT NULL
          AND requested_plan = v_current_plan
    ) THEN
        RAISE EXCEPTION 'Existing manual membership requires reconciliation';
    END IF;

    IF v_request.requested_plan = 'category-featured' THEN
        v_price_id := 'price_1TXOwgC9X7qoxVlJzWcxLiaG';
        v_amount := 200000;

    ELSIF v_request.requested_plan = 'category-exclusive' THEN
        v_price_id := 'price_1TXOxsC9X7qoxVlJpIvRQzO4';
        v_amount := 500000;

    ELSE
        RAISE EXCEPTION 'Unsupported premium membership';
    END IF;

    INSERT INTO public.premium_inventory_reservations (
        request_id,
        firm_id,
        user_id,
        approved_by,
        plan_key,
        legal_market,
        monthly_amount_cents,
        stripe_price_id,
        status,
        expires_at
    )
    VALUES (
        v_request.id,
        v_firm.id,
        v_request.requested_by,
        v_admin,
        v_request.requested_plan,
        v_market,
        v_amount,
        v_price_id,
        'approved',
        now() + interval '48 hours'
    )
    RETURNING id INTO v_reservation_id;

    RETURN v_reservation_id;
END;
$function$;

REVOKE ALL ON FUNCTION
    public.request_firm_plan_change(text, text),
    public.approve_premium_availability(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.request_firm_plan_change(text, text),
    public.approve_premium_availability(uuid)
TO authenticated;

COMMIT;