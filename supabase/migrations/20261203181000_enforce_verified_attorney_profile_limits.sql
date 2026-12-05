-- Enforce attorney-profile capacity using verified membership.
-- Existing attorney records are preserved.
-- All stored profiles count toward the membership allowance.

CREATE FUNCTION public.epbl_attorney_profile_limit(p_plan text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog
AS $fn$
    SELECT CASE p_plan
        WHEN 'expert' THEN 5
        WHEN 'category-featured' THEN 10
        WHEN 'category-exclusive' THEN 20
        ELSE 0
    END;
$fn$;

CREATE FUNCTION public.epbl_guard_attorney_profile_capacity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
    v_plan text;
    v_limit integer;
    v_count bigint;
    v_browser boolean;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF NEW.firm_id IS DISTINCT FROM OLD.firm_id
           OR NEW.id IS DISTINCT FROM OLD.id THEN
            RAISE EXCEPTION USING
                ERRCODE = '42501',
                MESSAGE = 'Attorney profile identity and firm ownership cannot be changed';
        END IF;

        RETURN NEW;
    END IF;

    IF current_setting('transaction_isolation') <> 'read committed' THEN
        RAISE EXCEPTION USING
            ERRCODE = '0A000',
            MESSAGE = 'Attorney creation requires read committed isolation';
    END IF;

    v_browser :=
        current_setting('role', true) IN ('anon','authenticated')
        OR session_user IN ('anon','authenticated');

    -- Serialize attorney creation for the same firm.
    -- Browser requests must belong to the authenticated owner.
    PERFORM 1
    FROM public.firms f
    WHERE f.id::text = NEW.firm_id
      AND (
          NOT v_browser
          OR f.user_id = auth.uid()
      )
    FOR NO KEY UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING
            ERRCODE = '42501',
            MESSAGE = 'Attorney creation is not authorized for this firm';
    END IF;

    v_plan := public.epbl_effective_membership(NEW.firm_id);

    v_limit := public.epbl_attorney_profile_limit(v_plan);

    SELECT count(*)
    INTO v_count
    FROM public.attorney_profiles a
    WHERE a.firm_id = NEW.firm_id;

    IF v_count >= v_limit THEN
        RAISE EXCEPTION USING
            ERRCODE = '23514',
            MESSAGE = format(
                'Verified membership permits %s attorney profiles; %s already exist',
                v_limit,
                v_count
            );
    END IF;

    RETURN NEW;
END;
$fn$;

REVOKE ALL ON FUNCTION
    public.epbl_guard_attorney_profile_capacity()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER epbl_enforce_attorney_profile_capacity
BEFORE INSERT OR UPDATE OF firm_id, id
ON public.attorney_profiles
FOR EACH ROW
EXECUTE FUNCTION public.epbl_guard_attorney_profile_capacity();