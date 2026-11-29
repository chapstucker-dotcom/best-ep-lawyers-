BEGIN;

CREATE FUNCTION public.protect_premium_request_lifecycle()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_reservation public.premium_inventory_reservations%ROWTYPE;
BEGIN
    IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
        RETURN NEW;
    END IF;

    IF OLD.requested_plan NOT IN (
        'category-featured',
        'category-exclusive'
    ) THEN
        RETURN NEW;
    END IF;

    SELECT * INTO v_reservation
    FROM public.premium_inventory_reservations
    WHERE request_id = OLD.id
    FOR UPDATE;

    IF NEW.status = 'completed' THEN

        IF NOT FOUND
           OR v_reservation.status <> 'active'
        THEN
            RAISE EXCEPTION
                'Premium membership requires verified payment activation';
        END IF;

        RETURN NEW;

    END IF;

    IF NEW.status IN ('cancelled', 'declined') THEN

        IF v_reservation.id IS NULL THEN
            RETURN NEW;
        END IF;

        IF v_reservation.status = 'approved' THEN

            UPDATE public.premium_inventory_reservations
            SET
                status = 'released',
                released_at = now(),
                release_reason = NEW.status
            WHERE id = v_reservation.id;

        ELSIF v_reservation.status IN (
            'checkout_pending',
            'active'
        ) THEN

            RAISE EXCEPTION
                'Existing checkout or subscription requires reconciliation';

        END IF;

    END IF;

    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION
    public.protect_premium_request_lifecycle()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER protect_premium_request_lifecycle_trigger
BEFORE UPDATE OF status
ON public.firm_plan_change_requests
FOR EACH ROW
EXECUTE FUNCTION public.protect_premium_request_lifecycle();

CREATE FUNCTION public.get_premium_reservation_status(
    p_firm_id text DEFAULT NULL
)
RETURNS TABLE (
    request_id uuid,
    firm_id text,
    plan_key text,
    legal_market text,
    monthly_amount_cents integer,
    status text,
    expires_at timestamptz,
    terms_accepted boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$

    SELECT
        r.request_id,
        r.firm_id,
        r.plan_key,
        r.legal_market,
        r.monthly_amount_cents,
        CASE
            WHEN r.status = 'approved'
                 AND r.expires_at <= now()
            THEN 'approval_expired'
            ELSE r.status
        END,
        r.expires_at,
        r.terms_accepted_at IS NOT NULL

    FROM public.premium_inventory_reservations r

    JOIN public.firms f
      ON f.id = r.firm_id

    WHERE auth.uid() IS NOT NULL
      AND (
          (
              p_firm_id IS NOT NULL
              AND f.id = p_firm_id
              AND f.user_id = auth.uid()
              AND r.user_id = auth.uid()
          )
          OR (
              p_firm_id IS NULL
              AND EXISTS (
                  SELECT 1
                  FROM public.admin_users a
                  WHERE a.user_id = auth.uid()
                    AND a.role = 'super_admin'
              )
          )
      )

    ORDER BY r.approved_at DESC
    LIMIT 100;

$function$;

REVOKE ALL ON FUNCTION
    public.get_premium_reservation_status(text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.get_premium_reservation_status(text)
TO authenticated;

COMMIT;