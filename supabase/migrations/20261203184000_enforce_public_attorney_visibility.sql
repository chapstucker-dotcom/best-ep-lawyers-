-- EPBL verified public attorney visibility.
-- Preserve owner dashboard access and retained records.
-- Enforce verified membership capacity on public listings.
-- Public visibility requires an approved, active firm.
-- Use deterministic display ordering.

CREATE FUNCTION public.epbl_get_public_attorneys(
    p_firm_id text
)
RETURNS SETOF public.attorney_profiles
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
SET row_security = off
AS $function$

    SELECT a.*
    FROM public.attorney_profiles a
    WHERE a.firm_id = p_firm_id
      AND a.is_active IS TRUE
    ORDER BY
        a.display_order ASC NULLS LAST,
        a.created_at ASC NULLS LAST,
        a.id ASC
    LIMIT COALESCE(
        (
            SELECT public.epbl_attorney_profile_limit(
                public.epbl_effective_membership(f.id::text)
            )
            FROM public.firms f
            WHERE f.id::text = p_firm_id
              AND f.approved IS TRUE
              AND f.is_active IS TRUE
              AND f.status = 'active'
        ),
        0
    );

$function$;

CREATE FUNCTION public.epbl_is_public_attorney_profile(
    p_firm_id text,
    p_attorney_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
SET row_security = off
AS $function$

    SELECT EXISTS (
        SELECT 1
        FROM public.epbl_get_public_attorneys(p_firm_id) a
        WHERE a.id = p_attorney_id
    );

$function$;

CREATE FUNCTION public.epbl_get_public_attorney(
    p_attorney_id uuid
)
RETURNS SETOF public.attorney_profiles
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
SET row_security = off
AS $function$

    SELECT a.*
    FROM public.attorney_profiles a
    WHERE a.id = p_attorney_id
      AND public.epbl_is_public_attorney_profile(
          a.firm_id,
          a.id
      );

$function$;

REVOKE ALL
ON FUNCTION public.epbl_get_public_attorneys(text)
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL
ON FUNCTION public.epbl_is_public_attorney_profile(text,uuid)
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL
ON FUNCTION public.epbl_get_public_attorney(uuid)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE
ON FUNCTION public.epbl_get_public_attorneys(text)
TO anon, authenticated, service_role;

GRANT EXECUTE
ON FUNCTION public.epbl_is_public_attorney_profile(text,uuid)
TO anon, authenticated, service_role;

GRANT EXECUTE
ON FUNCTION public.epbl_get_public_attorney(uuid)
TO anon, authenticated, service_role;

ALTER POLICY "Public can view active attorneys"
ON public.attorney_profiles
USING (
    public.epbl_is_public_attorney_profile(
        firm_id,
        id
    )
);
