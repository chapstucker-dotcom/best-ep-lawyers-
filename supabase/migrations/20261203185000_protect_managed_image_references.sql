-- EPBL managed image reference protection.
-- Preserve unchanged legacy references and editorial administration.
-- New browser-managed images require authorized storage references.
-- External HTTPS gallery links remain supported.
-- Physical image replacement and deletion are backend-only.

CREATE FUNCTION public.epbl_validate_profile_image_reference(
    p_url text,
    p_owner uuid,
    p_firm_id text,
    p_bucket text,
    p_allow_external boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
SET row_security = off
AS $function$
DECLARE

    v_origin constant text :=
        'https://yvcuhnnhspqjfnrbkhok.supabase.co';

    v_prefix text;
    v_path text;

BEGIN

    IF p_owner IS NULL
       OR p_owner IS DISTINCT FROM auth.uid() THEN

        RAISE EXCEPTION
            'EPBL image reference: unauthorized owner'
            USING ERRCODE = '23514';

    END IF;

    IF p_bucket IS NULL
       OR p_bucket NOT IN (
           'firm-logos',
           'attorney-photos'
       ) THEN

        RAISE EXCEPTION
            'EPBL image reference: unsupported bucket'
            USING ERRCODE = '23514';

    END IF;

    IF p_url IS NULL
       OR length(p_url) > 2048
       OR p_url ~ '[[:space:][:cntrl:]]'
       OR position(chr(92) IN p_url) > 0 THEN

        RAISE EXCEPTION
            'EPBL image reference: invalid URL'
            USING ERRCODE = '23514';

    END IF;

    v_prefix :=
        v_origin ||
        '/storage/v1/object/public/' ||
        p_bucket || '/';

    IF left(p_url,length(v_prefix)) = v_prefix THEN

        v_path := substring(
            p_url FROM length(v_prefix) + 1
        );

        IF p_bucket = 'firm-logos' THEN

            IF left(
                v_path,
                length('logos/' || p_owner::text || '-')
            ) IS DISTINCT FROM
                'logos/' || p_owner::text || '-'

            OR v_path !~
                '^logos/[a-zA-Z0-9-]+[.](jpg|jpeg|png|webp|svg)$'
            THEN

                RAISE EXCEPTION
                    'EPBL image reference: invalid logo path'
                    USING ERRCODE = '23514';

            END IF;

        ELSE

            IF split_part(v_path,'/',1)
                IS DISTINCT FROM p_firm_id

            OR v_path !~
                '^[a-zA-Z0-9_-]+/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|png|webp)$'
            THEN

                RAISE EXCEPTION
                    'EPBL image reference: invalid attorney photo path'
                    USING ERRCODE = '23514';

            END IF;

            IF COALESCE(
                public.epbl_effective_membership(p_firm_id),
                'free'
            ) NOT IN (
                'expert',
                'category-featured',
                'category-exclusive'
            ) THEN

                RAISE EXCEPTION
                    'EPBL image reference: verified membership required'
                    USING ERRCODE = '23514';

            END IF;

        END IF;

        PERFORM 1
        FROM storage.objects o
        WHERE o.bucket_id = p_bucket
          AND o.name = v_path
          AND o.owner_id = p_owner::text
        FOR KEY SHARE;

        IF NOT FOUND THEN

            RAISE EXCEPTION
                'EPBL image reference: owned storage object not found'
                USING ERRCODE = '23514';

        END IF;

        RETURN;

    END IF;

    IF p_allow_external IS DISTINCT FROM true
       OR p_bucket <> 'firm-logos' THEN

        RAISE EXCEPTION
            'EPBL image reference: owned storage required'
            USING ERRCODE = '23514';

    END IF;

    IF p_url !~*
        '^https://([a-z0-9-]+[.])+[a-z]{2,}(:443)?([/?#]|$)'

    OR strpos(lower(p_url),'/storage/v1/') > 0

    OR p_url ~*
        '^https://yvcuhnnhspqjfnrbkhok[.]supabase[.]co([:/?#]|$)'
    THEN

        RAISE EXCEPTION
            'EPBL image reference: unsupported gallery URL'
            USING ERRCODE = '23514';

    END IF;

END;
$function$;

CREATE FUNCTION public.epbl_guard_firm_image_references()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
SET row_security = off
AS $function$
DECLARE

    v_role text := current_setting('role',true);
    v_old_logo text;
    v_old_image text;
    v_old_banner text;
    v_old_gallery text[];
    v_url text;

BEGIN

    IF COALESCE(v_role,'') NOT IN ('anon','authenticated')
       AND session_user NOT IN ('anon','authenticated') THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' THEN

        v_old_logo := OLD.logo_url;
        v_old_image := OLD.image_url;
        v_old_banner := OLD.banner_url;
        v_old_gallery := OLD.gallery_urls;

    END IF;

    IF NEW.logo_url IS DISTINCT FROM v_old_logo
       AND NULLIF(btrim(NEW.logo_url),'') IS NOT NULL THEN

        PERFORM public.epbl_validate_profile_image_reference(
            NEW.logo_url,
            NEW.user_id,
            NEW.id::text,
            'firm-logos',
            false
        );

    END IF;

    IF NEW.image_url IS DISTINCT FROM v_old_image
       AND NULLIF(btrim(NEW.image_url),'') IS NOT NULL THEN

        PERFORM public.epbl_validate_profile_image_reference(
            NEW.image_url,
            NEW.user_id,
            NEW.id::text,
            'firm-logos',
            false
        );

    END IF;

    IF NEW.banner_url IS DISTINCT FROM v_old_banner
       AND NULLIF(btrim(NEW.banner_url),'') IS NOT NULL THEN

        PERFORM public.epbl_validate_profile_image_reference(
            NEW.banner_url,
            NEW.user_id,
            NEW.id::text,
            'firm-logos',
            false
        );

    END IF;

    IF NEW.gallery_urls IS DISTINCT FROM v_old_gallery
       AND NEW.gallery_urls IS NOT NULL THEN

        IF cardinality(NEW.gallery_urls) > 0
           AND (
               array_ndims(NEW.gallery_urls) <> 1
               OR array_lower(NEW.gallery_urls,1) <> 1
           ) THEN

            RAISE EXCEPTION
                'EPBL image reference: invalid gallery array'
                USING ERRCODE = '23514';

        END IF;

        FOREACH v_url IN ARRAY NEW.gallery_urls
        LOOP

            IF EXISTS (
                SELECT 1
                FROM unnest(v_old_gallery) AS previous(value)
                WHERE previous.value IS NOT DISTINCT FROM v_url
            ) THEN

                CONTINUE;

            END IF;

            PERFORM public.epbl_validate_profile_image_reference(
                v_url,
                NEW.user_id,
                NEW.id::text,
                'firm-logos',
                true
            );

        END LOOP;

    END IF;

    RETURN NEW;

END;
$function$;

CREATE FUNCTION public.epbl_guard_attorney_image_reference()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
SET row_security = off
AS $function$
DECLARE

    v_role text := current_setting('role',true);
    v_owner uuid;

BEGIN

    IF COALESCE(v_role,'') NOT IN ('anon','authenticated')
       AND session_user NOT IN ('anon','authenticated') THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' THEN

        IF NEW.photo_url IS NOT DISTINCT FROM OLD.photo_url THEN
            RETURN NEW;
        END IF;

    END IF;

    IF NULLIF(btrim(NEW.photo_url),'') IS NULL THEN
        RETURN NEW;
    END IF;

    SELECT f.user_id
    INTO v_owner
    FROM public.firms f
    WHERE f.id::text = NEW.firm_id
    FOR NO KEY UPDATE;

    PERFORM public.epbl_validate_profile_image_reference(
        NEW.photo_url,
        v_owner,
        NEW.firm_id,
        'attorney-photos',
        false
    );

    RETURN NEW;

END;
$function$;

REVOKE ALL
ON FUNCTION public.epbl_validate_profile_image_reference(
    text,uuid,text,text,boolean
)
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL
ON FUNCTION public.epbl_guard_firm_image_references()
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL
ON FUNCTION public.epbl_guard_attorney_image_reference()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER epbl_guard_firm_image_references_trigger
BEFORE INSERT OR UPDATE OF
    logo_url,image_url,banner_url,gallery_urls
ON public.firms
FOR EACH ROW
EXECUTE FUNCTION public.epbl_guard_firm_image_references();

CREATE TRIGGER epbl_guard_attorney_image_reference_trigger
BEFORE INSERT OR UPDATE OF photo_url
ON public.attorney_profiles
FOR EACH ROW
EXECUTE FUNCTION public.epbl_guard_attorney_image_reference();

CREATE POLICY epbl_managed_image_protected_delete
ON storage.objects
AS RESTRICTIVE
FOR DELETE
TO anon, authenticated
USING (
    bucket_id IS DISTINCT FROM 'firm-logos'
    AND
    bucket_id IS DISTINCT FROM 'attorney-photos'
);

CREATE POLICY epbl_managed_image_immutable_update
ON storage.objects
AS RESTRICTIVE
FOR UPDATE
TO anon, authenticated
USING (
    bucket_id IS DISTINCT FROM 'firm-logos'
    AND
    bucket_id IS DISTINCT FROM 'attorney-photos'
)
WITH CHECK (
    bucket_id IS DISTINCT FROM 'firm-logos'
    AND
    bucket_id IS DISTINCT FROM 'attorney-photos'
);
