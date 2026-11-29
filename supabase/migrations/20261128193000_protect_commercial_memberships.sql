BEGIN;

CREATE FUNCTION public.guard_reserved_firm_membership()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_reservation public.premium_inventory_reservations%ROWTYPE;
BEGIN
    SELECT * INTO v_reservation
    FROM public.premium_inventory_reservations
    WHERE firm_id = OLD.id
      AND status IN (
          'approved',
          'checkout_pending',
          'active'
      );

    IF NOT FOUND THEN
        RETURN NEW;
    END IF;

    IF NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.primary_category
           IS DISTINCT FROM OLD.primary_category
       OR NEW.category IS DISTINCT FROM OLD.category
    THEN
        RAISE EXCEPTION
            'Reserved membership ownership or market cannot change';
    END IF;

    IF v_reservation.status IN (
        'checkout_pending', 'active'
    ) AND (
        NEW.approved IS DISTINCT FROM OLD.approved
        OR NEW.is_active IS DISTINCT FROM OLD.is_active
    ) THEN
        RAISE EXCEPTION
            'Existing commercial checkout requires reconciliation';
    END IF;

    IF ROW(
        NEW.plan,
        NEW.plan_key,
        NEW.is_featured,
        NEW.is_exclusive,
        NEW.stripe_customer_id,
        NEW.stripe_subscription_id
    ) IS DISTINCT FROM ROW(
        OLD.plan,
        OLD.plan_key,
        OLD.is_featured,
        OLD.is_exclusive,
        OLD.stripe_customer_id,
        OLD.stripe_subscription_id
    ) THEN

        -- Permit only the verified initial activation.
        IF NOT (
            v_reservation.status = 'active'
            AND OLD.stripe_subscription_id IS NULL
            AND NEW.stripe_subscription_id IS NOT NULL
            AND NEW.stripe_subscription_id =
                v_reservation.stripe_subscription_id
            AND NEW.stripe_customer_id IS NOT NULL
            AND NEW.plan = v_reservation.plan_key
            AND NEW.plan_key = v_reservation.plan_key
            AND NEW.payment_status = 'paid'
            AND NEW.approved IS TRUE
            AND NEW.is_active IS TRUE
            AND NEW.is_featured IS NOT DISTINCT FROM
                (v_reservation.plan_key = 'category-featured')
            AND NEW.is_exclusive IS NOT DISTINCT FROM
                (v_reservation.plan_key = 'category-exclusive')
        ) THEN
            RAISE EXCEPTION
                'Reserved membership requires verified billing fulfillment';
        END IF;

    END IF;

    IF NEW.payment_status
        IS DISTINCT FROM OLD.payment_status
    THEN
        IF v_reservation.status <> 'active'
           OR NEW.payment_status IS NULL
           OR NEW.payment_status NOT IN ('paid', 'past_due')
        THEN
            RAISE EXCEPTION
                'Reserved membership payment status cannot be changed';
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION
    public.guard_reserved_firm_membership()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER guard_reserved_firm_membership_trigger
BEFORE UPDATE OF
    user_id,
    primary_category,
    category,
    plan,
    plan_key,
    is_featured,
    is_exclusive,
    stripe_customer_id,
    stripe_subscription_id,
    payment_status,
    approved,
    is_active
ON public.firms
FOR EACH ROW
EXECUTE FUNCTION public.guard_reserved_firm_membership();

CREATE FUNCTION public.guard_premium_checkout_eligibility()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
BEGIN
    IF OLD.status = 'approved'
       AND NEW.status = 'checkout_pending'
    THEN
        IF NOT EXISTS (
            SELECT 1
            FROM public.firms
            WHERE id = NEW.firm_id
              AND user_id = NEW.user_id
              AND approved IS TRUE
              AND is_active IS TRUE
        ) THEN
            RAISE EXCEPTION
                'Firm must be approved and active before purchasing';
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION
    public.guard_premium_checkout_eligibility()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER guard_premium_checkout_eligibility_trigger
BEFORE UPDATE OF status
ON public.premium_inventory_reservations
FOR EACH ROW
EXECUTE FUNCTION public.guard_premium_checkout_eligibility();


CREATE OR REPLACE FUNCTION public.apply_paid_plan_change(
    p_request_id uuid,
    p_payment_reference text,
    p_payment_amount_cents integer,
    p_payment_confirmed boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_admin uuid := auth.uid();
    v_firm public.firms%ROWTYPE;
    v_request public.firm_plan_change_requests%ROWTYPE;
    v_firm_id text;
    v_current_plan text;
    v_market text;
    v_expected_amount integer;
    v_featured_market integer;
    v_featured_total integer;

    v_markets text[] := ARRAY[
        'personal injury',
        'criminal defense',
        'family law',
        'immigration',
        'employment',
        'estate planning & probate',
        'business & corporate',
        'real estate & construction',
        'bankruptcy & finance',
        'civil litigation'
    ];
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

    IF p_payment_confirmed IS DISTINCT FROM true
       OR p_payment_reference IS NULL
       OR length(trim(p_payment_reference)) < 5
       OR length(trim(p_payment_reference)) > 200
    THEN
        RAISE EXCEPTION 'Confirmed payment reference required';
    END IF;

    SELECT firm_id INTO v_firm_id
    FROM public.firm_plan_change_requests
    WHERE id = p_request_id
      AND status = 'pending'
      AND requested_plan = 'expert';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pending paid membership request not found';
    END IF;

    PERFORM set_config('lock_timeout', '5s', true);

    LOCK TABLE public.firms
        IN SHARE ROW EXCLUSIVE MODE;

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
    THEN
        RAISE EXCEPTION 'Firm ownership has changed';
    END IF;

    IF v_firm.stripe_customer_id IS NOT NULL
       OR v_firm.stripe_subscription_id IS NOT NULL
    THEN
        RAISE EXCEPTION
            'Stripe-linked membership requires billing reconciliation';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.stripe_checkout_attempts
        WHERE firm_id = v_firm.id
    ) THEN
        RAISE EXCEPTION
            'Existing checkout reservation requires review';
    END IF;

    v_current_plan := replace(
        lower(trim(coalesce(
            nullif(v_firm.plan_key, ''),
            nullif(v_firm.plan, ''),
            'free'
        ))),
        '_', '-'
    );

    IF v_current_plan = 'basic' THEN
        v_current_plan := 'free';
    END IF;

    IF v_current_plan IS DISTINCT FROM v_request.current_plan THEN
        RAISE EXCEPTION 'Membership changed after request submission';
    END IF;

    IF v_request.requested_plan = 'expert' THEN
        v_expected_amount := 29900;
    ELSIF v_request.requested_plan = 'category-featured' THEN
        v_expected_amount := 200000;
    ELSE
        RAISE EXCEPTION 'Unsupported membership request';
    END IF;

    IF p_payment_amount_cents IS DISTINCT FROM v_expected_amount THEN
        RAISE EXCEPTION 'Payment amount does not match requested plan';
    END IF;



    UPDATE public.firms
    SET
        plan = v_request.requested_plan,
        plan_key = v_request.requested_plan,
        payment_status = 'paid',
        is_featured =
            (v_request.requested_plan = 'category-featured'),
        is_exclusive = false
    WHERE id = v_firm.id;

    UPDATE public.firm_plan_change_requests
    SET
        status = 'completed',
        resolved_at = now(),
        resolved_by = v_admin,
        payment_reference = trim(p_payment_reference),
        payment_amount_cents = p_payment_amount_cents,
        payment_confirmed_at = now()
    WHERE id = p_request_id;

    RETURN p_request_id;
END;
$function$;

REVOKE ALL ON FUNCTION
    public.apply_paid_plan_change(uuid, text, integer, boolean)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.apply_paid_plan_change(uuid, text, integer, boolean)
TO authenticated;

COMMIT;