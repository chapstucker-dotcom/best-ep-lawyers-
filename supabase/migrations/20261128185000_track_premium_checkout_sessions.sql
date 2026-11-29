BEGIN;

CREATE FUNCTION public.record_premium_checkout_session(
    p_reservation_id uuid,
    p_attempt_id uuid,
    p_stripe_session_id text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_reservation public.premium_inventory_reservations%ROWTYPE;
BEGIN
    IF p_stripe_session_id IS NULL
       OR p_stripe_session_id !~ '^cs_live_[A-Za-z0-9_]+$'
       OR p_attempt_id IS NULL
    THEN
        RAISE EXCEPTION 'Valid live checkout session required';
    END IF;

    PERFORM set_config('lock_timeout', '5s', true);

    SELECT * INTO v_reservation
    FROM public.premium_inventory_reservations
    WHERE id = p_reservation_id
      AND checkout_attempt_id = p_attempt_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Checkout reservation not found';
    END IF;

    IF v_reservation.status NOT IN (
        'checkout_pending',
        'active'
    ) THEN
        RAISE EXCEPTION 'Checkout reservation is unavailable';
    END IF;

    IF v_reservation.stripe_session_id
        IS NOT DISTINCT FROM p_stripe_session_id
    THEN
        RETURN v_reservation.id;
    END IF;

    IF v_reservation.stripe_session_id IS NOT NULL
       OR v_reservation.status <> 'checkout_pending'
    THEN
        RAISE EXCEPTION 'Existing checkout session cannot be replaced';
    END IF;

    UPDATE public.premium_inventory_reservations
    SET stripe_session_id = p_stripe_session_id
    WHERE id = v_reservation.id;

    RETURN v_reservation.id;
END;
$function$;

CREATE FUNCTION public.release_expired_premium_checkout(
    p_reservation_id uuid,
    p_attempt_id uuid,
    p_stripe_session_id text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_reservation public.premium_inventory_reservations%ROWTYPE;
    v_request public.firm_plan_change_requests%ROWTYPE;
    v_firm_id text;
    v_request_id uuid;
BEGIN
    IF p_stripe_session_id IS NULL
       OR p_stripe_session_id !~ '^cs_live_[A-Za-z0-9_]+$'
       OR p_attempt_id IS NULL
    THEN
        RAISE EXCEPTION 'Valid checkout identification required';
    END IF;

    PERFORM set_config('lock_timeout', '5s', true);

    SELECT firm_id, request_id
    INTO v_firm_id, v_request_id
    FROM public.premium_inventory_reservations
    WHERE id = p_reservation_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Reservation not found';
    END IF;

    PERFORM 1
    FROM public.firms
    WHERE id = v_firm_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Firm not found';
    END IF;

    SELECT * INTO v_request
    FROM public.firm_plan_change_requests
    WHERE id = v_request_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Membership request not found';
    END IF;

    SELECT * INTO v_reservation
    FROM public.premium_inventory_reservations
    WHERE id = p_reservation_id
      AND checkout_attempt_id = p_attempt_id
      AND stripe_session_id = p_stripe_session_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Checkout identification mismatch';
    END IF;

    IF v_reservation.status = 'released'
       AND v_reservation.release_reason = 'checkout_expired'
    THEN
        RETURN v_reservation.id;
    END IF;

    IF v_reservation.status <> 'checkout_pending'
       OR v_reservation.stripe_subscription_id IS NOT NULL
       OR v_request.status <> 'pending'
    THEN
        RAISE EXCEPTION 'Reservation requires billing reconciliation';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.firms
        WHERE id = v_firm_id
          AND stripe_subscription_id IS NOT NULL
    ) THEN
        RAISE EXCEPTION 'Existing subscription requires reconciliation';
    END IF;

    UPDATE public.premium_inventory_reservations
    SET
        status = 'released',
        released_at = now(),
        release_reason = 'checkout_expired'
    WHERE id = v_reservation.id;

    UPDATE public.firm_plan_change_requests
    SET
        status = 'cancelled',
        resolved_at = now()
    WHERE id = v_request_id
      AND status = 'pending';

    RETURN v_reservation.id;
END;
$function$;

REVOKE ALL ON FUNCTION
    public.record_premium_checkout_session(uuid, uuid, text),
    public.release_expired_premium_checkout(uuid, uuid, text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.record_premium_checkout_session(uuid, uuid, text),
    public.release_expired_premium_checkout(uuid, uuid, text)
TO service_role;

COMMIT;