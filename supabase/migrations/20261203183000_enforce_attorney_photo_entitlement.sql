-- Require verified paid membership for attorney photo uploads.
-- New photos use firm-specific folders and unique UUID filenames.
-- Existing objects and URLs are preserved.
-- Browser replacements must upload new objects.
-- Existing ownership-based deletion remains available.

CREATE FUNCTION public.epbl_can_upload_attorney_photo(
    p_name text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$

    SELECT EXISTS (
        SELECT 1
        FROM public.firms f
        WHERE f.id::text = split_part(p_name,'/',1)
          AND f.user_id = auth.uid()
          AND p_name ~
              '^[^/]+/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|png|webp)$'
          AND public.epbl_effective_membership(
              f.id::text
          ) IN (
              'expert',
              'category-featured',
              'category-exclusive'
          )
    );

$function$;

REVOKE ALL
ON FUNCTION public.epbl_can_upload_attorney_photo(text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE
ON FUNCTION public.epbl_can_upload_attorney_photo(text)
TO anon, authenticated;

CREATE POLICY epbl_attorney_photo_membership_insert
ON storage.objects
AS RESTRICTIVE
FOR INSERT TO anon, authenticated
WITH CHECK (
    CASE
        WHEN bucket_id = 'attorney-photos'
        THEN public.epbl_can_upload_attorney_photo(name)
        ELSE true
    END
);

CREATE POLICY epbl_attorney_photo_immutable_update
ON storage.objects
AS RESTRICTIVE
FOR UPDATE TO anon, authenticated
USING (
    bucket_id IS DISTINCT FROM 'attorney-photos'
)
WITH CHECK (
    bucket_id IS DISTINCT FROM 'attorney-photos'
);
