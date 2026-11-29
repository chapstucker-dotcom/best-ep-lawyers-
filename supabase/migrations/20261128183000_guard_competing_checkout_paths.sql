BEGIN;

CREATE FUNCTION public.guard_expert_checkout_reservation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_firm public.firms%ROWTYPE;
BEGIN
    SELECT * INTO v_firm
    FROM public.firms
    WHERE id = NEW.firm_id
    FOR UPDATE;

    IF NOT FOUND
       OR v_firm.user_id IS DISTINCT FROM NEW.user_id
    THEN
        RAISE EXCEPTION
            'Checkout ownership could not be verified';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.premium_inventory_reservations
        WHERE firm_id = NEW.firm_id
          AND status IN (
              'approved',
              'checkout_pending',
              'active'
          )
    ) THEN
        RAISE EXCEPTION
            'Firm already has reserved premium inventory';
    END IF;

    IF v_firm.stripe_subscription_id IS NOT NULL
       OR v_firm.is_featured IS TRUE
       OR v_firm.is_exclusive IS TRUE
       OR regexp_replace(
           lower(trim(coalesce(v_firm.plan, ''))),
           '[[:space:]_]+', '-', 'g'
       ) NOT IN ('', 'free', 'basic')
       OR regexp_replace(
           lower(trim(coalesce(v_firm.plan_key, ''))),
           '[[:space:]_]+', '-', 'g'
       ) NOT IN ('', 'free', 'basic')
    THEN
        RAISE EXCEPTION
            'Existing membership requires billing reconciliation';
    END IF;

    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION
    public.guard_expert_checkout_reservation()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER guard_expert_checkout_reservation_trigger
BEFORE INSERT
ON public.stripe_checkout_attempts
FOR EACH ROW
EXECUTE FUNCTION public.guard_expert_checkout_reservation();

CREATE FUNCTION public.guard_premium_state_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
BEGIN
    IF NEW.status IS DISTINCT FROM OLD.status
       AND NOT (
           (
               OLD.status = 'approved'
               AND NEW.status IN (
                   'checkout_pending',
                   'released'
               )
           )
           OR
           (
               OLD.status = 'checkout_pending'
               AND NEW.status IN (
                   'active',
                   'released'
               )
           )
           OR
           (
               OLD.status = 'active'
               AND NEW.status = 'released'
           )
       )
    THEN
        RAISE EXCEPTION
            'Invalid premium reservation transition';
    END IF;

    IF NEW.expires_at IS DISTINCT FROM OLD.expires_at THEN
        RAISE EXCEPTION
            'Original approval expiration cannot be changed';
    END IF;

    IF OLD.checkout_attempt_id IS NOT NULL
       AND NEW.checkout_attempt_id
           IS DISTINCT FROM OLD.checkout_attempt_id
    THEN
        RAISE EXCEPTION
            'Existing checkout attempt cannot be replaced';
    END IF;

    IF OLD.stripe_session_id IS NOT NULL
       AND NEW.stripe_session_id
           IS DISTINCT FROM OLD.stripe_session_id
    THEN
        RAISE EXCEPTION
            'Existing Stripe checkout cannot be replaced';
    END IF;

    IF OLD.stripe_subscription_id IS NOT NULL
       AND NEW.stripe_subscription_id
           IS DISTINCT FROM OLD.stripe_subscription_id
    THEN
        RAISE EXCEPTION
            'Existing Stripe subscription cannot be replaced';
    END IF;

    IF OLD.terms_accepted_at IS NOT NULL
       AND (
           NEW.terms_accepted_at
               IS DISTINCT FROM OLD.terms_accepted_at
           OR NEW.terms_accepted_by
               IS DISTINCT FROM OLD.terms_accepted_by
           OR NEW.terms_version
               IS DISTINCT FROM OLD.terms_version
       )
    THEN
        RAISE EXCEPTION
            'Recorded membership acceptance cannot be altered';
    END IF;

    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION
    public.guard_premium_state_transition()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER guard_premium_state_transition_trigger
BEFORE UPDATE
ON public.premium_inventory_reservations
FOR EACH ROW
EXECUTE FUNCTION public.guard_premium_state_transition();

COMMIT;