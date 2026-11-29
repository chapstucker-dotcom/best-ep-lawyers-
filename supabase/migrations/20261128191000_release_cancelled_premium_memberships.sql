BEGIN;

ALTER TABLE public.premium_inventory_reservations
ADD COLUMN cancelled_stripe_customer_id text;

CREATE FUNCTION public.release_cancelled_premium_membership(
    p_stripe_subscription_id text,
    p_stripe_customer_id text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_reservation public.premium_inventory_reservations%ROWTYPE;
    v_firm public.firms%ROWTYPE;
    v_firm_id text;
BEGIN
    IF p_stripe_subscription_id IS NULL
       OR p_stripe_subscription_id !~ '^sub_[A-Za-z0-9_]+$'
       OR p_stripe_customer_id IS NULL
       OR p_stripe_customer_id !~ '^cus_[A-Za-z0-9_]+$'
    THEN
        RAISE EXCEPTION
            'Valid subscription identifiers required';
    END IF;

    PERFORM set_config('lock_timeout', '5s', true);

    SELECT firm_id INTO v_firm_id
    FROM public.premium_inventory_reservations
    WHERE stripe_subscription_id = p_stripe_subscription_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Premium subscription not found';
    END IF;

    SELECT * INTO v_firm
    FROM public.firms
    WHERE id = v_firm_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Firm not found';
    END IF;

    SELECT * INTO v_reservation
    FROM public.premium_inventory_reservations
    WHERE stripe_subscription_id = p_stripe_subscription_id
      AND firm_id = v_firm_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Premium reservation not found';
    END IF;

    IF v_reservation.status = 'released'
       AND v_reservation.release_reason = 'subscription_cancelled'
    THEN
        IF v_reservation.cancelled_stripe_customer_id
            IS DISTINCT FROM p_stripe_customer_id
        THEN
            RAISE EXCEPTION 'Cancelled customer identity mismatch';
        END IF;

        RETURN v_reservation.id;
    END IF;

    IF v_reservation.status <> 'active'
       OR v_firm.stripe_subscription_id
           IS DISTINCT FROM p_stripe_subscription_id
       OR v_firm.stripe_customer_id
           IS DISTINCT FROM p_stripe_customer_id
       OR v_firm.plan_key
           IS DISTINCT FROM v_reservation.plan_key
    THEN
        RAISE EXCEPTION
            'Subscription requires billing reconciliation';
    END IF;

    UPDATE public.premium_inventory_reservations
    SET
        status = 'released',
        released_at = now(),
        release_reason = 'subscription_cancelled',
        cancelled_stripe_customer_id = p_stripe_customer_id
    WHERE id = v_reservation.id;

    UPDATE public.firms
    SET
        plan = 'free',
        plan_key = 'free',
        payment_status = 'canceled',
        is_featured = false,
        is_exclusive = false,
        stripe_subscription_id = NULL,
        stripe_customer_id = NULL
    WHERE id = v_firm_id;

    RETURN v_reservation.id;
END;
$function$;

CREATE FUNCTION public.release_unused_premium_approval(
    p_reservation_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_reservation public.premium_inventory_reservations%ROWTYPE;
    v_request_id uuid;
    v_firm_id text;
BEGIN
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

    PERFORM 1
    FROM public.firm_plan_change_requests
    WHERE id = v_request_id
      AND status = 'pending'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pending request not found';
    END IF;

    SELECT * INTO v_reservation
    FROM public.premium_inventory_reservations
    WHERE id = p_reservation_id
    FOR UPDATE;

    IF NOT FOUND
       OR v_reservation.status <> 'approved'
       OR v_reservation.expires_at > clock_timestamp()
       OR v_reservation.checkout_attempt_id IS NOT NULL
       OR v_reservation.checkout_started_at IS NOT NULL
       OR v_reservation.stripe_session_id IS NOT NULL
       OR v_reservation.stripe_subscription_id IS NOT NULL
    THEN
        RAISE EXCEPTION
            'Approval cannot safely be released';
    END IF;

    UPDATE public.premium_inventory_reservations
    SET
        status = 'released',
        released_at = now(),
        release_reason = 'approval_expired'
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
    public.release_cancelled_premium_membership(text, text),
    public.release_unused_premium_approval(uuid)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.release_cancelled_premium_membership(text, text),
    public.release_unused_premium_approval(uuid)
TO service_role;

COMMIT;