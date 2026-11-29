BEGIN;

CREATE FUNCTION public.reconcile_verified_premium_payment(
    p_reservation_id uuid,
    p_attempt_id uuid,
    p_stripe_session_id text,
    p_stripe_customer_id text,
    p_stripe_subscription_id text,
    p_stripe_price_id text,
    p_paid_amount_cents integer,
    p_currency text,
    p_firm_id text,
    p_user_id uuid,
    p_subscription_status text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_reservation public.premium_inventory_reservations%ROWTYPE;
    v_result uuid;
BEGIN
    IF p_subscription_status IS NULL
       OR p_subscription_status NOT IN ('active', 'past_due', 'canceled')
    THEN
        RAISE EXCEPTION 'Verified subscription state required';
    END IF;

    PERFORM set_config('lock_timeout', '5s', true);

    -- Match the firm-first lock order of the existing billing RPCs.
    PERFORM 1 FROM public.firms
    WHERE id = p_firm_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Firm not found';
    END IF;

    SELECT * INTO v_reservation
    FROM public.premium_inventory_reservations
    WHERE id = p_reservation_id
    FOR UPDATE;

    IF NOT FOUND
       OR v_reservation.firm_id IS DISTINCT FROM p_firm_id
       OR v_reservation.user_id IS DISTINCT FROM p_user_id
       OR p_attempt_id IS NULL
       OR v_reservation.checkout_attempt_id IS DISTINCT FROM p_attempt_id
       OR v_reservation.stripe_price_id IS DISTINCT FROM p_stripe_price_id
       OR v_reservation.monthly_amount_cents IS DISTINCT FROM p_paid_amount_cents
       OR p_currency IS DISTINCT FROM 'usd'
       OR p_stripe_session_id IS NULL
       OR p_stripe_customer_id IS NULL
       OR p_stripe_subscription_id IS NULL
       OR (
           v_reservation.stripe_session_id IS NOT NULL
           AND v_reservation.stripe_session_id IS DISTINCT FROM p_stripe_session_id
       )
       OR (
           v_reservation.stripe_subscription_id IS NOT NULL
           AND v_reservation.stripe_subscription_id IS DISTINCT FROM p_stripe_subscription_id
       )
    THEN
        RAISE EXCEPTION 'Verified premium settlement mismatch';
    END IF;

    -- Never reopen a released reservation, even on a stale paid event.
    IF v_reservation.status = 'released' THEN
        IF v_reservation.release_reason = 'subscription_cancelled'
           AND v_reservation.stripe_session_id = p_stripe_session_id
           AND v_reservation.stripe_subscription_id = p_stripe_subscription_id
           AND v_reservation.cancelled_stripe_customer_id = p_stripe_customer_id
        THEN
            RETURN v_reservation.id;
        END IF;

        RAISE EXCEPTION 'Released premium settlement mismatch';
    END IF;

    IF v_reservation.status NOT IN ('checkout_pending', 'active') THEN
        RAISE EXCEPTION 'Premium settlement requires an authorized checkout';
    END IF;

    PERFORM public.record_premium_checkout_session(
        p_reservation_id, p_attempt_id, p_stripe_session_id
    );

    v_result := public.activate_verified_premium_membership(
        p_reservation_id,
        p_attempt_id,
        p_stripe_session_id,
        p_stripe_customer_id,
        p_stripe_subscription_id,
        p_stripe_price_id,
        p_paid_amount_cents,
        p_currency,
        p_firm_id,
        p_user_id
    );

    IF p_subscription_status = 'canceled' THEN
        -- Both activation/audit and cancellation are atomic. A canceled
        -- subscription is never externally visible as newly active.
        v_result := public.release_cancelled_premium_membership(
            p_stripe_subscription_id, p_stripe_customer_id
        );
    ELSIF p_subscription_status = 'past_due'
          AND v_reservation.status = 'checkout_pending' THEN
        UPDATE public.firms
        SET payment_status = 'past_due'
        WHERE id = p_firm_id
          AND stripe_subscription_id = p_stripe_subscription_id;
    END IF;

    RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.reconcile_verified_premium_payment(
    uuid, uuid, text, text, text, text, integer, text, text, uuid, text
) FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.reconcile_verified_premium_payment(
    uuid, uuid, text, text, text, text, integer, text, text, uuid, text
) TO service_role;

COMMIT;
