BEGIN;

CREATE FUNCTION public.get_public_paid_premium_placements()
RETURNS TABLE (
    firm_id text,
    legal_market text,
    plan_key text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
    SELECT
        r.firm_id,
        r.legal_market,
        r.plan_key
    FROM public.premium_inventory_reservations r
    INNER JOIN public.firms f
        ON f.id = r.firm_id
    WHERE r.status = 'active'
      AND r.stripe_subscription_id IS NOT NULL
      AND f.stripe_subscription_id = r.stripe_subscription_id
      AND f.plan_key = r.plan_key
      AND f.payment_status IN ('paid', 'past_due')
      AND f.is_active IS TRUE
      AND f.approved IS TRUE;
$function$;

REVOKE ALL ON FUNCTION
    public.get_public_paid_premium_placements()
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.get_public_paid_premium_placements()
TO anon, authenticated, service_role;

COMMIT;