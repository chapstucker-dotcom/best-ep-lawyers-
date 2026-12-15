-- EPBL Version 3.1
-- Legal Media editorial publishing system.
-- Private editorial records and public-safe published content.

BEGIN;

CREATE TABLE public.legal_media_publications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    firm_id text
        REFERENCES public.firms(id) ON DELETE CASCADE,

    source_submission_id uuid
        REFERENCES public.firm_media_submissions(id)
        ON DELETE CASCADE,

    slug text NOT NULL UNIQUE
        CHECK (
            char_length(slug) BETWEEN 3 AND 100
            AND slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
        ),

    media_type text NOT NULL
        CHECK (
            media_type IN (
                'attorney_insights',
                'meet_the_attorney',
                'ask_an_attorney',
                'borderland_legal_brief',
                'community_spotlight',
                'video_interview'
            )
        ),

    title text NOT NULL
        CHECK (
            char_length(btrim(title)) >= 5
            AND char_length(title) <= 180
        ),

    excerpt text NOT NULL
        CHECK (
            char_length(btrim(excerpt)) >= 20
            AND char_length(excerpt) <= 500
        ),

    body text NOT NULL
        CHECK (
            char_length(btrim(body)) >= 30
            AND char_length(body) <= 30000
        ),

    contributor_name text
        CHECK (
            contributor_name IS NULL
            OR char_length(contributor_name) <= 180
        ),

    video_url text
        CHECK (
            video_url IS NULL
            OR video_url ~ '^https://(www\.youtube\.com/watch\?v=[A-Za-z0-9_-]{11}|youtu\.be/[A-Za-z0-9_-]{11}|vimeo\.com/[0-9]+)$'
        ),

    status text NOT NULL DEFAULT 'draft'
        CHECK (
            status IN (
                'draft',
                'published',
                'withdrawn'
            )
        ),

    editorial_confirmed boolean NOT NULL DEFAULT false,

    internal_notes text
        CHECK (
            internal_notes IS NULL
            OR char_length(internal_notes) <= 4000
        ),

    created_by uuid DEFAULT auth.uid()
        REFERENCES auth.users(id) ON DELETE SET NULL,

    updated_by uuid DEFAULT auth.uid()
        REFERENCES auth.users(id) ON DELETE SET NULL,

    published_by uuid
        REFERENCES auth.users(id) ON DELETE SET NULL,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    published_at timestamptz,

    CONSTRAINT legal_media_source_requires_firm
        CHECK (
            source_submission_id IS NULL
            OR firm_id IS NOT NULL
        ),

    CONSTRAINT legal_media_publication_requirements
        CHECK (
            status <> 'published'
            OR (
                editorial_confirmed = true
                AND published_at IS NOT NULL
            )
        )
);

CREATE INDEX legal_media_status_date_idx
ON public.legal_media_publications (
    status,
    published_at DESC
);

CREATE INDEX legal_media_firm_idx
ON public.legal_media_publications (
    firm_id,
    created_at DESC
);

CREATE INDEX legal_media_type_idx
ON public.legal_media_publications (
    media_type,
    status,
    published_at DESC
);

ALTER TABLE public.legal_media_publications
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.legal_media_publications
FROM PUBLIC, anon, authenticated;

-- Editorial records are accessible only to super administrators.

GRANT SELECT
ON public.legal_media_publications
TO authenticated;

GRANT INSERT (
    firm_id,
    source_submission_id,
    slug,
    media_type,
    title,
    excerpt,
    body,
    contributor_name,
    video_url,
    status,
    editorial_confirmed,
    internal_notes
)
ON public.legal_media_publications
TO authenticated;

GRANT UPDATE (
    firm_id,
    source_submission_id,
    slug,
    media_type,
    title,
    excerpt,
    body,
    contributor_name,
    video_url,
    status,
    editorial_confirmed,
    internal_notes
)
ON public.legal_media_publications
TO authenticated;

CREATE POLICY legal_media_admin_select
ON public.legal_media_publications
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.admin_users au
        WHERE au.user_id = (SELECT auth.uid())
        AND au.role = 'super_admin'
    )
);

CREATE POLICY legal_media_admin_insert
ON public.legal_media_publications
FOR INSERT TO authenticated
WITH CHECK (
    created_by = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM public.admin_users au
        WHERE au.user_id = (SELECT auth.uid())
        AND au.role = 'super_admin'
    )
);

CREATE POLICY legal_media_admin_update
ON public.legal_media_publications
FOR UPDATE TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.admin_users au
        WHERE au.user_id = (SELECT auth.uid())
        AND au.role = 'super_admin'
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.admin_users au
        WHERE au.user_id = (SELECT auth.uid())
        AND au.role = 'super_admin'
    )
);

-- Validate attribution and publication requirements.

CREATE FUNCTION public.epbl_validate_legal_media_publication()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_now timestamptz := clock_timestamp();
BEGIN
    IF v_user IS NULL OR NOT EXISTS (
        SELECT 1
        FROM public.admin_users au
        WHERE au.user_id = v_user
        AND au.role = 'super_admin'
    ) THEN
        RAISE EXCEPTION 'Super administrator access required'
            USING ERRCODE = '42501';
    END IF;

    NEW.updated_at := v_now;
    NEW.updated_by := v_user;

    IF TG_OP = 'INSERT' THEN
        NEW.created_by := v_user;
        NEW.created_at := v_now;
        NEW.published_at := NULL;
        NEW.published_by := NULL;
    ELSE
        -- Prevent changing a public article's established URL.
        IF OLD.published_at IS NOT NULL
           AND NEW.slug IS DISTINCT FROM OLD.slug THEN
            RAISE EXCEPTION
                'A previously published slug cannot be changed';
        END IF;
    END IF;

    IF NEW.source_submission_id IS NOT NULL
       AND NOT EXISTS (
            SELECT 1
            FROM public.firm_media_submissions s
            WHERE s.id = NEW.source_submission_id
            AND s.firm_id = NEW.firm_id
       ) THEN
        RAISE EXCEPTION
            'Source submission does not belong to the selected firm';
    END IF;

    IF NEW.status = 'published' THEN

        IF NEW.editorial_confirmed IS NOT TRUE THEN
            RAISE EXCEPTION
                'Editorial confirmation is required';
        END IF;

        IF NEW.firm_id IS NOT NULL
           AND NOT EXISTS (
                SELECT 1
                FROM public.firms f
                WHERE f.id = NEW.firm_id
                AND f.approved = true
                AND f.is_active = true
                AND f.status = 'active'
           ) THEN
            RAISE EXCEPTION
                'Attributed firm is not eligible for publication';
        END IF;

        IF NEW.source_submission_id IS NOT NULL
           AND NOT EXISTS (
                SELECT 1
                FROM public.firm_media_submissions s
                WHERE s.id = NEW.source_submission_id
                AND s.firm_id = NEW.firm_id
                AND s.status = 'approved'
           ) THEN
            RAISE EXCEPTION
                'Linked media submission must be approved';
        END IF;

        IF TG_OP = 'INSERT' THEN
            NEW.published_at := v_now;
            NEW.published_by := v_user;
        ELSE
            IF OLD.status <> 'published' THEN
                NEW.published_at := v_now;
                NEW.published_by := v_user;
            END IF;
        END IF;

    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION
public.epbl_validate_legal_media_publication()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER legal_media_validate_publication
BEFORE INSERT OR UPDATE
ON public.legal_media_publications
FOR EACH ROW
EXECUTE FUNCTION public.epbl_validate_legal_media_publication();

-- Public view excludes private source submissions,
-- internal notes and administrator identifiers.

CREATE VIEW public.published_legal_media
WITH (
    security_invoker = false,
    security_barrier = true
)
AS
SELECT
    p.id,
    p.slug,
    p.media_type,
    p.title,
    p.excerpt,
    p.body,
    p.contributor_name,
    p.video_url,
    p.firm_id,
    f.name AS firm_name,
    p.published_at
FROM public.legal_media_publications p
LEFT JOIN public.firms f
    ON f.id = p.firm_id
WHERE p.status = 'published'
AND p.editorial_confirmed = true
AND (
    p.firm_id IS NULL
    OR (
        f.approved = true
        AND f.is_active = true
        AND f.status = 'active'
    )
);

REVOKE ALL ON public.published_legal_media
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.published_legal_media
TO anon, authenticated;

COMMIT;