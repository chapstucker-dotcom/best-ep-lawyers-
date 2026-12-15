-- EPBL Version 3.1
-- Firm-authored Their Approach content
-- Private editorial revisions and public-safe approved content.

BEGIN;

CREATE TABLE public.firm_approach_submissions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    firm_id text NOT NULL
        REFERENCES public.firms(id) ON DELETE CASCADE,

    submitted_by uuid DEFAULT auth.uid()
        REFERENCES auth.users(id) ON DELETE SET NULL,

    philosophy text CHECK (
        philosophy IS NULL OR
        char_length(btrim(philosophy)) BETWEEN 10 AND 2000
    ),

    communication text CHECK (
        communication IS NULL OR
        char_length(btrim(communication)) BETWEEN 10 AND 2000
    ),

    client_experience text CHECK (
        client_experience IS NULL OR
        char_length(btrim(client_experience)) BETWEEN 10 AND 2000
    ),

    legal_approach text CHECK (
        legal_approach IS NULL OR
        char_length(btrim(legal_approach)) BETWEEN 10 AND 2000
    ),

    first_consultation text CHECK (
        first_consultation IS NULL OR
        char_length(btrim(first_consultation)) BETWEEN 10 AND 2000
    ),

    community_commitment text CHECK (
        community_commitment IS NULL OR
        char_length(btrim(community_commitment)) BETWEEN 10 AND 2000
    ),

    consent_version text NOT NULL
        CHECK (consent_version = 'epbl-approach-v1'),

    status text NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'approved',
                'declined',
                'superseded',
                'removed'
            )
        ),

    admin_response text CHECK (
        admin_response IS NULL OR
        char_length(admin_response) <= 4000
    ),

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    moderated_at timestamptz,

    moderated_by uuid
        REFERENCES auth.users(id) ON DELETE SET NULL,

    CONSTRAINT firm_approach_content_required CHECK (
        num_nonnulls(
            philosophy,
            communication,
            client_experience,
            legal_approach,
            first_consultation,
            community_commitment
        ) > 0
    )
);

CREATE INDEX firm_approach_firm_history_idx
ON public.firm_approach_submissions (
    firm_id,
    created_at DESC
);

CREATE INDEX firm_approach_review_queue_idx
ON public.firm_approach_submissions (
    status,
    created_at DESC
);

-- Each firm can have only one currently approved revision.

CREATE UNIQUE INDEX firm_approach_one_approved_idx
ON public.firm_approach_submissions (firm_id)
WHERE status = 'approved';

CREATE UNIQUE INDEX firm_approach_one_pending_idx
ON public.firm_approach_submissions (firm_id)
WHERE status = 'pending';

ALTER TABLE public.firm_approach_submissions
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.firm_approach_submissions
FROM PUBLIC, anon, authenticated;

GRANT SELECT (
    id,
    firm_id,
    philosophy,
    communication,
    client_experience,
    legal_approach,
    first_consultation,
    community_commitment,
    consent_version,
    status,
    admin_response,
    created_at,
    updated_at,
    moderated_at
)
ON public.firm_approach_submissions
TO authenticated;

GRANT INSERT (
    firm_id,
    philosophy,
    communication,
    client_experience,
    legal_approach,
    first_consultation,
    community_commitment,
    consent_version
)
ON public.firm_approach_submissions
TO authenticated;

CREATE POLICY firm_approach_owner_select
ON public.firm_approach_submissions
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.firms f
        WHERE f.id = firm_approach_submissions.firm_id
        AND f.user_id = (SELECT auth.uid())
    )
);

CREATE POLICY firm_approach_owner_insert
ON public.firm_approach_submissions
FOR INSERT TO authenticated
WITH CHECK (
    submitted_by = (SELECT auth.uid())
    AND status = 'pending'
    AND admin_response IS NULL
    AND moderated_at IS NULL
    AND moderated_by IS NULL
    AND EXISTS (
        SELECT 1
        FROM public.firms f
        WHERE f.id = firm_approach_submissions.firm_id
        AND f.user_id = (SELECT auth.uid())
        AND f.approved = true
        AND f.is_active = true
        AND f.status = 'active'
    )
);

CREATE POLICY firm_approach_admin_select
ON public.firm_approach_submissions
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.admin_users au
        WHERE au.user_id = (SELECT auth.uid())
        AND au.role = 'super_admin'
    )
);

-- Administrative decisions must use this controlled function.
-- Direct UPDATE and DELETE permissions are not granted.

CREATE FUNCTION public.epbl_review_firm_approach(
    p_submission_id uuid,
    p_expected_updated_at timestamptz,
    p_decision text,
    p_response text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
    v_admin uuid := auth.uid();
    v_firm_id text;
    v_status text;
    v_updated_at timestamptz;
    v_now timestamptz;
BEGIN
    IF v_admin IS NULL OR NOT EXISTS (
        SELECT 1
        FROM public.admin_users au
        WHERE au.user_id = v_admin
        AND au.role = 'super_admin'
    ) THEN
        RAISE EXCEPTION 'Super administrator access required'
            USING ERRCODE = '42501';
    END IF;

    IF p_decision IS NULL OR
       p_decision NOT IN ('approved', 'declined', 'removed') THEN
        RAISE EXCEPTION 'Invalid editorial decision';
    END IF;

    IF p_response IS NOT NULL AND
       char_length(p_response) > 4000 THEN
        RAISE EXCEPTION 'Editorial response exceeds maximum length';
    END IF;

    SELECT s.firm_id
    INTO v_firm_id
    FROM public.firm_approach_submissions s
    WHERE s.id = p_submission_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Submission not found';
    END IF;

    -- Serialize decisions affecting the same firm's revisions.

    PERFORM pg_advisory_xact_lock(
        hashtextextended('epbl-approach:' || v_firm_id, 0)
    );

    SELECT s.status, s.updated_at
    INTO v_status, v_updated_at
    FROM public.firm_approach_submissions s
    WHERE s.id = p_submission_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Submission not found';
    END IF;

    IF v_updated_at IS DISTINCT FROM p_expected_updated_at THEN
        RAISE EXCEPTION 'Submission has changed. Refresh before reviewing';
    END IF;

    IF p_decision IN ('approved', 'declined')
       AND v_status <> 'pending' THEN
        RAISE EXCEPTION 'Only pending revisions can be approved or declined';
    END IF;

    IF p_decision = 'removed'
       AND v_status <> 'approved' THEN
        RAISE EXCEPTION 'Only approved content can be removed';
    END IF;

    v_now := clock_timestamp();

    IF p_decision = 'approved' THEN

        IF NOT EXISTS (
            SELECT 1
            FROM public.firms f
            WHERE f.id = v_firm_id
            AND f.approved = true
            AND f.is_active = true
            AND f.status = 'active'
        ) THEN
            RAISE EXCEPTION 'Firm is not eligible for publication';
        END IF;

        -- Replace the previous approved revision atomically.

        UPDATE public.firm_approach_submissions
        SET status = 'superseded',
            updated_at = v_now,
            moderated_at = v_now,
            moderated_by = v_admin
        WHERE firm_id = v_firm_id
        AND status = 'approved';

    END IF;

    UPDATE public.firm_approach_submissions
    SET status = p_decision,
        admin_response = nullif(btrim(p_response), ''),
        updated_at = v_now,
        moderated_at = v_now,
        moderated_by = v_admin
    WHERE id = p_submission_id;

    RETURN p_submission_id;
END;
$$;

REVOKE ALL ON FUNCTION public.epbl_review_firm_approach(
    uuid, timestamptz, text, text
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.epbl_review_firm_approach(
    uuid, timestamptz, text, text
)
TO authenticated;

-- Public access is limited to approved storytelling content.
-- No ownership identifiers, consent records or private responses.

CREATE VIEW public.published_firm_approaches
WITH (
    security_invoker = false,
    security_barrier = true
)
AS
SELECT
    s.firm_id,
    s.philosophy,
    s.communication,
    s.client_experience,
    s.legal_approach,
    s.first_consultation,
    s.community_commitment,
    s.moderated_at AS published_at
FROM public.firm_approach_submissions s
JOIN public.firms f
    ON f.id = s.firm_id
WHERE s.status = 'approved'
AND f.approved = true
AND f.is_active = true
AND f.status = 'active';

REVOKE ALL ON public.published_firm_approaches
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.published_firm_approaches
TO anon, authenticated;

COMMIT;