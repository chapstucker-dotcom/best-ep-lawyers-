BEGIN;

CREATE TABLE public.expert_checkout_cancellation_history (
    attempt_id uuid PRIMARY KEY,
    firm_id text NOT NULL,
    user_id uuid NOT NULL,
    stripe_session_id text NOT NULL UNIQUE,
    stripe_customer_id text NOT NULL,
    stripe_subscription_id text NOT NULL UNIQUE,
    checkout_created_at timestamptz NOT NULL,
    cancelled_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.expert_checkout_cancellation_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.expert_checkout_cancellation_history FROM PUBLIC, anon, authenticated, service_role;
-- RLS alone does not prevent TRUNCATE; remove unnecessary client grants.
REVOKE ALL ON public.stripe_checkout_attempts FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.reconcile_verified_expert_checkout(
    p_firm_id text, p_user_id uuid, p_attempt_id uuid,
    p_session_id text, p_customer_id text, p_subscription_id text,
    p_subscription_status text
) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $function$
DECLARE
    f public.firms%ROWTYPE;
    a public.stripe_checkout_attempts%ROWTYPE;
    h public.expert_checkout_cancellation_history%ROWTYPE;
BEGIN
    IF p_firm_id IS NULL OR p_user_id IS NULL OR p_attempt_id IS NULL
       OR (p_session_id ~ '^cs_live_[A-Za-z0-9]+$') IS NOT TRUE
       OR (p_customer_id ~ '^cus_[A-Za-z0-9]+$') IS NOT TRUE
       OR (p_subscription_id ~ '^sub_[A-Za-z0-9]+$') IS NOT TRUE
       OR (p_subscription_status IN ('active','past_due','canceled')) IS NOT TRUE
    THEN RAISE EXCEPTION 'Invalid Expert settlement identity'; END IF;

    PERFORM set_config('lock_timeout','5s',true);
    SELECT * INTO f FROM public.firms WHERE id=p_firm_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Expert firm not found'; END IF;

    -- Check immutable history before touching the current membership.
    SELECT * INTO h FROM public.expert_checkout_cancellation_history
    WHERE attempt_id=p_attempt_id OR stripe_session_id=p_session_id
       OR stripe_subscription_id=p_subscription_id;
    IF FOUND THEN
        IF h.attempt_id=p_attempt_id AND h.firm_id=p_firm_id
           AND h.user_id=p_user_id AND h.stripe_session_id=p_session_id
           AND h.stripe_customer_id=p_customer_id
           AND h.stripe_subscription_id=p_subscription_id
        THEN RETURN 'already_released'; END IF;
        RAISE EXCEPTION 'Historical Expert settlement mismatch';
    END IF;

    IF f.user_id IS DISTINCT FROM p_user_id THEN
        RAISE EXCEPTION 'Expert ownership mismatch';
    END IF;
    SELECT * INTO a FROM public.stripe_checkout_attempts
    WHERE firm_id=p_firm_id FOR UPDATE;
    IF NOT FOUND OR a.user_id IS DISTINCT FROM p_user_id
       OR a.attempt_id IS DISTINCT FROM p_attempt_id
       OR a.stripe_session_id IS DISTINCT FROM p_session_id
    THEN RAISE EXCEPTION 'Expert checkout reservation mismatch'; END IF;

    IF EXISTS (SELECT 1 FROM public.premium_inventory_reservations
               WHERE firm_id=p_firm_id AND status IN ('approved','checkout_pending','active'))
       OR EXISTS (SELECT 1 FROM public.firms WHERE id<>p_firm_id
                   AND (stripe_subscription_id=p_subscription_id OR stripe_customer_id=p_customer_id))
    THEN RAISE EXCEPTION 'Competing billing activity requires review'; END IF;

    IF f.stripe_subscription_id IS NOT NULL THEN
        IF f.stripe_subscription_id IS DISTINCT FROM p_subscription_id
           OR f.stripe_customer_id IS DISTINCT FROM p_customer_id
           OR f.plan_key IS DISTINCT FROM 'expert' OR f.plan IS DISTINCT FROM 'expert'
           OR f.is_featured IS TRUE OR f.is_exclusive IS TRUE
        THEN RAISE EXCEPTION 'Existing membership requires billing review'; END IF;
        IF p_subscription_status <> 'canceled' THEN RETURN 'already_active'; END IF;
    ELSE
        IF regexp_replace(lower(trim(coalesce(f.plan,''))),'[[:space:]_]+','-','g') NOT IN ('','free','basic')
           OR regexp_replace(lower(trim(coalesce(f.plan_key,''))),'[[:space:]_]+','-','g') NOT IN ('','free','basic')
           OR f.is_featured IS TRUE OR f.is_exclusive IS TRUE
           OR (f.stripe_customer_id IS NOT NULL AND
               (p_subscription_status <> 'canceled' OR f.stripe_customer_id IS DISTINCT FROM p_customer_id
                OR f.payment_status IS DISTINCT FROM 'canceled'))
        THEN RAISE EXCEPTION 'Existing membership requires billing review'; END IF;
    END IF;

    IF p_subscription_status='canceled' THEN
        INSERT INTO public.expert_checkout_cancellation_history
            (attempt_id,firm_id,user_id,stripe_session_id,stripe_customer_id,stripe_subscription_id,checkout_created_at)
        VALUES (p_attempt_id,p_firm_id,p_user_id,p_session_id,p_customer_id,p_subscription_id,a.created_at);
        DELETE FROM public.stripe_checkout_attempts WHERE firm_id=p_firm_id AND attempt_id=p_attempt_id;
        UPDATE public.firms SET plan='free',plan_key='free',payment_status='canceled',
            is_featured=false,is_exclusive=false,stripe_customer_id=NULL,stripe_subscription_id=NULL
        WHERE id=p_firm_id;
        RETURN 'released';
    END IF;

    UPDATE public.firms SET plan='expert',plan_key='expert',
        payment_status=CASE WHEN p_subscription_status='past_due' THEN 'past_due' ELSE 'paid' END,
        stripe_customer_id=p_customer_id,stripe_subscription_id=p_subscription_id,
        is_featured=false,is_exclusive=false
    WHERE id=p_firm_id;
    RETURN 'activated';
END;
$function$;
REVOKE ALL ON FUNCTION public.reconcile_verified_expert_checkout(text,uuid,uuid,text,text,text,text)
    FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reconcile_verified_expert_checkout(text,uuid,uuid,text,text,text,text)
    TO service_role;
NOTIFY pgrst, 'reload schema';
COMMIT;