BEGIN;

CREATE FUNCTION public.activate_verified_premium_membership(
    p_reservation_id uuid,
    p_attempt_id uuid,
    p_stripe_session_id text,
    p_stripe_customer_id text,
    p_stripe_subscription_id text,
    p_stripe_price_id text,
    p_paid_amount_cents integer,
    p_currency text,
    p_firm_id text,
    p_user_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_firm public.firms%ROWTYPE;
    v_request public.firm_plan_change_requests%ROWTYPE;
    v_reservation public.premium_inventory_reservations%ROWTYPE;
    v_request_id uuid;
    v_current_plan text;
    v_market text;
BEGIN
    IF p_reservation_id IS NULL
       OR p_attempt_id IS NULL
       OR p_user_id IS NULL
       OR p_firm_id IS NULL
       OR p_stripe_session_id IS NULL
       OR p_stripe_session_id !~ '^cs_live_[A-Za-z0-9_]+$'
       OR p_stripe_customer_id IS NULL
       OR p_stripe_customer_id !~ '^cus_[A-Za-z0-9_]+$'
       OR p_stripe_subscription_id IS NULL
       OR p_stripe_subscription_id !~ '^sub_[A-Za-z0-9_]+$'
       OR p_currency IS DISTINCT FROM 'usd'
    THEN
        RAISE EXCEPTION
            'Valid verified payment identifiers required';
    END IF;

    PERFORM set_config('lock_timeout', '5s', true);

    SELECT request_id INTO v_request_id
    FROM public.premium_inventory_reservations
    WHERE id = p_reservation_id
      AND firm_id = p_firm_id
      AND user_id = p_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Premium reservation not found';
    END IF;

    SELECT * INTO v_firm
    FROM public.firms
    WHERE id = p_firm_id
      AND user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Firm ownership verification failed';
    END IF;

    SELECT * INTO v_request
    FROM public.firm_plan_change_requests
    WHERE id = v_request_id
      AND firm_id = p_firm_id
      AND requested_by = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Membership request not found';
    END IF;

    SELECT * INTO v_reservation
    FROM public.premium_inventory_reservations
    WHERE id = p_reservation_id
      AND request_id = v_request_id
      AND firm_id = p_firm_id
      AND user_id = p_user_id
      AND checkout_attempt_id = p_attempt_id
      AND stripe_session_id = p_stripe_session_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Payment does not match approved checkout reservation';
    END IF;

    IF p_stripe_price_id
           IS DISTINCT FROM v_reservation.stripe_price_id
       OR p_paid_amount_cents
           IS DISTINCT FROM v_reservation.monthly_amount_cents
       OR v_request.requested_plan
           IS DISTINCT FROM v_reservation.plan_key
    THEN
        RAISE EXCEPTION
            'Payment does not match approved membership pricing';
    END IF;

    -- Safe replay of an already processed payment.
    IF v_reservation.status = 'active' THEN

        IF v_reservation.stripe_subscription_id
               IS NOT DISTINCT FROM p_stripe_subscription_id
           AND v_firm.stripe_subscription_id
               IS NOT DISTINCT FROM p_stripe_subscription_id
           AND v_firm.stripe_customer_id
               IS NOT DISTINCT FROM p_stripe_customer_id
           AND v_request.status = 'completed'
        THEN
            RETURN v_reservation.id;
        END IF;

        RAISE EXCEPTION
            'Existing premium activation requires reconciliation';

    END IF;

    IF v_reservation.status <> 'checkout_pending'
       OR v_request.status <> 'pending'
       OR v_firm.is_active IS FALSE
    THEN
        RAISE EXCEPTION
            'Membership is no longer eligible for activation';
    END IF;

    IF v_reservation.terms_version
           IS DISTINCT FROM 'epbl-membership-v1'
       OR v_reservation.terms_accepted_at IS NULL
       OR v_reservation.terms_accepted_by
           IS DISTINCT FROM p_user_id
    THEN
        RAISE EXCEPTION
            'Valid membership terms acceptance required';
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

    IF v_current_plan
        IS DISTINCT FROM v_request.current_plan
    THEN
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

    IF v_market
        IS DISTINCT FROM v_reservation.legal_market
    THEN
        RAISE EXCEPTION
            'Legal market changed after availability approval';
    END IF;

    IF v_firm.stripe_customer_id IS NOT NULL
       OR v_firm.stripe_subscription_id IS NOT NULL
       OR EXISTS (
           SELECT 1
           FROM public.stripe_checkout_attempts
           WHERE firm_id = p_firm_id
       )
    THEN
        RAISE EXCEPTION
            'Conflicting billing activity requires reconciliation';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.firms
        WHERE id <> p_firm_id
          AND (
              stripe_subscription_id = p_stripe_subscription_id
              OR stripe_customer_id = p_stripe_customer_id
          )
    ) THEN
        RAISE EXCEPTION
            'Stripe identifiers already belong to another firm';
    END IF;

    UPDATE public.premium_inventory_reservations
    SET
        status = 'active',
        stripe_subscription_id = p_stripe_subscription_id,
        activated_at = now()
    WHERE id = v_reservation.id;

    UPDATE public.firms
    SET
        plan = v_reservation.plan_key,
        plan_key = v_reservation.plan_key,
        payment_status = 'paid',
        stripe_customer_id = p_stripe_customer_id,
        stripe_subscription_id = p_stripe_subscription_id,
        is_featured =
            (v_reservation.plan_key = 'category-featured'),
        is_exclusive =
            (v_reservation.plan_key = 'category-exclusive')
    WHERE id = p_firm_id;

    UPDATE public.firm_plan_change_requests
    SET
        status = 'completed',
        resolved_at = now(),
        resolved_by = v_reservation.approved_by,
        payment_reference = p_stripe_session_id,
        payment_amount_cents = p_paid_amount_cents,
        payment_confirmed_at = now()
    WHERE id = v_request_id;

    RETURN v_reservation.id;
END;
$function$;

REVOKE ALL ON FUNCTION
    public.activate_verified_premium_membership(
        uuid, uuid, text, text, text,
        text, integer, text, text, uuid
    )
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.activate_verified_premium_membership(
        uuid, uuid, text, text, text,
        text, integer, text, text, uuid
    )
TO service_role;

COMMIT;