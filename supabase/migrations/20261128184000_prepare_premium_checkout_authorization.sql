BEGIN;

ALTER TABLE public.premium_inventory_reservations
ADD COLUMN checkout_started_at timestamptz;

ALTER TABLE public.premium_inventory_reservations
ADD CONSTRAINT premium_inventory_checkout_started_required
CHECK (
    status NOT IN ('checkout_pending', 'active')
    OR checkout_started_at IS NOT NULL
);

CREATE FUNCTION public.begin_premium_checkout(
    p_request_id uuid,
    p_user_id uuid,
    p_terms_version text,
    p_terms_accepted boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_firm_id text;
    v_firm public.firms%ROWTYPE;
    v_request public.firm_plan_change_requests%ROWTYPE;
    v_reservation public.premium_inventory_reservations%ROWTYPE;
    v_current_plan text;
    v_market text;
BEGIN
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Verified customer identity required';
    END IF;

    IF p_terms_accepted IS DISTINCT FROM true
       OR p_terms_version IS DISTINCT FROM 'epbl-membership-v1'
    THEN
        RAISE EXCEPTION
            'Current membership terms must be accepted';
    END IF;

    PERFORM set_config('lock_timeout', '5s', true);

    SELECT firm_id INTO v_firm_id
    FROM public.firm_plan_change_requests
    WHERE id = p_request_id
      AND requested_by = p_user_id
      AND status = 'pending'
      AND requested_plan IN (
          'category-featured',
          'category-exclusive'
      );

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Eligible membership request not found'
            USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_firm
    FROM public.firms
    WHERE id = v_firm_id
      AND user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND OR v_firm.is_active IS FALSE THEN
        RAISE EXCEPTION 'Firm ownership or eligibility requires review'
            USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_request
    FROM public.firm_plan_change_requests
    WHERE id = p_request_id
      AND firm_id = v_firm_id
      AND requested_by = p_user_id
      AND status = 'pending'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Membership request is no longer available';
    END IF;

    SELECT * INTO v_reservation
    FROM public.premium_inventory_reservations
    WHERE request_id = p_request_id
      AND firm_id = v_firm_id
      AND user_id = p_user_id
      AND plan_key = v_request.requested_plan
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Administrator availability approval required';
    END IF;

    IF v_reservation.status NOT IN (
        'approved',
        'checkout_pending'
    ) THEN
        RAISE EXCEPTION 'Reservation is no longer eligible for checkout';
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
        RAISE EXCEPTION
            'Membership changed after availability approval';
    END IF;

    v_market := trim(both '-' from regexp_replace(
        lower(trim(coalesce(
            nullif(v_firm.primary_category, ''),
            v_firm.category,
            ''
        ))),
        '[^a-z0-9]+', '-', 'g'
    ));

    IF v_market IS DISTINCT FROM v_reservation.legal_market THEN
        RAISE EXCEPTION
            'Legal market changed after availability approval';
    END IF;

    IF v_firm.stripe_customer_id IS NOT NULL
       OR v_firm.stripe_subscription_id IS NOT NULL
       OR EXISTS (
           SELECT 1
           FROM public.stripe_checkout_attempts
           WHERE firm_id = v_firm_id
       )
    THEN
        RAISE EXCEPTION
            'Existing billing activity requires reconciliation';
    END IF;

    IF v_reservation.status = 'approved' THEN

        IF v_reservation.expires_at <= clock_timestamp() THEN
            RAISE EXCEPTION 'Availability approval has expired';
        END IF;

        UPDATE public.premium_inventory_reservations
        SET
            status = 'checkout_pending',
            checkout_attempt_id = gen_random_uuid(),
            checkout_started_at = clock_timestamp(),
            terms_version = p_terms_version,
            terms_accepted_at = clock_timestamp(),
            terms_accepted_by = p_user_id
        WHERE id = v_reservation.id
        RETURNING * INTO v_reservation;

    ELSE

        IF v_reservation.terms_version
               IS DISTINCT FROM p_terms_version
           OR v_reservation.terms_accepted_by
               IS DISTINCT FROM p_user_id
        THEN
            RAISE EXCEPTION
                'Recorded membership acceptance requires review';
        END IF;

    END IF;

    RETURN jsonb_build_object(
        'reservation_id', v_reservation.id,
        'request_id', v_reservation.request_id,
        'firm_id', v_reservation.firm_id,
        'user_id', v_reservation.user_id,
        'plan_key', v_reservation.plan_key,
        'legal_market', v_reservation.legal_market,
        'monthly_amount_cents',
            v_reservation.monthly_amount_cents,
        'stripe_price_id', v_reservation.stripe_price_id,
        'checkout_attempt_id',
            v_reservation.checkout_attempt_id,
        'checkout_started_at',
            v_reservation.checkout_started_at,
        'stripe_session_id',
            v_reservation.stripe_session_id,
        'expires_at', v_reservation.expires_at,
        'terms_version', v_reservation.terms_version
    );
END;
$function$;

REVOKE ALL ON FUNCTION
    public.begin_premium_checkout(
        uuid, uuid, text, boolean
    )
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.begin_premium_checkout(
        uuid, uuid, text, boolean
    )
TO service_role;

COMMIT;