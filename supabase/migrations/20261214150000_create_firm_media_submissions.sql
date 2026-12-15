-- EPBL Version 3.1
-- Professional Media and Community Participation
-- Review and test independently before production application.

BEGIN;

CREATE TABLE public.firm_media_submissions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    firm_id text NOT NULL
        REFERENCES public.firms(id) ON DELETE CASCADE,

    submitted_by uuid
        DEFAULT auth.uid()
        REFERENCES auth.users(id) ON DELETE SET NULL,

    request_type text NOT NULL CHECK (
        request_type IN (
            'feature',
            'interview',
            'article',
            'ask_attorney',
            'event',
            'community_spotlight',
            'speaking'
        )
    ),

    title text NOT NULL CHECK (
        char_length(btrim(title)) BETWEEN 3 AND 180
    ),

    details text NOT NULL CHECK (
        char_length(btrim(details)) BETWEEN 10 AND 20000
    ),

    participants text CHECK (
        participants IS NULL OR
        char_length(participants) <= 1000
    ),

    interview_format text CHECK (
        interview_format IS NULL OR
        interview_format IN ('in_person', 'zoom')
    ),

    interview_topic text CHECK (
        interview_topic IS NULL OR
        interview_topic IN (
            'meet_firm',
            'meet_attorney',
            'legal_education',
            'current_legal_issues',
            'community',
            'other'
        )
    ),

    preferred_date date,

    preferred_time time without time zone,

    preferred_timezone text NOT NULL
        DEFAULT 'America/Denver'
        CHECK (preferred_timezone = 'America/Denver'),

    event_date date,

    location text CHECK (
        location IS NULL OR
        char_length(location) <= 500
    ),

    status text NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'in_review',
                'approved',
                'scheduled',
                'declined',
                'closed'
            )
        ),

    admin_response text CHECK (
        admin_response IS NULL OR
        char_length(admin_response) <= 4000
    ),

    confirmed_at timestamptz,

    meeting_details text CHECK (
        meeting_details IS NULL OR
        char_length(meeting_details) <= 2000
    ),

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now(),

    moderated_at timestamptz,

    moderated_by uuid
        REFERENCES auth.users(id) ON DELETE SET NULL,

    CONSTRAINT firm_media_interview_fields CHECK (
        request_type <> 'interview'
        OR (
            interview_format IS NOT NULL
            AND interview_topic IS NOT NULL
            AND participants IS NOT NULL
            AND char_length(btrim(participants)) > 0
            AND preferred_date IS NOT NULL
            AND preferred_time IS NOT NULL
            AND (
                interview_format <> 'in_person'
                OR (
                    location IS NOT NULL
                    AND char_length(btrim(location)) > 0
                )
            )
        )
    ),

    CONSTRAINT firm_media_event_fields CHECK (
        request_type <> 'event'
        OR (
            event_date IS NOT NULL
            AND location IS NOT NULL
            AND char_length(btrim(location)) > 0
        )
    ),

    CONSTRAINT firm_media_scheduling_fields CHECK (
        status <> 'scheduled'
        OR (
            request_type = 'interview'
            AND confirmed_at IS NOT NULL
            AND meeting_details IS NOT NULL
            AND char_length(btrim(meeting_details)) > 0
        )
    )
);

CREATE INDEX firm_media_submissions_firm_created_idx
ON public.firm_media_submissions (
    firm_id,
    created_at DESC
);

CREATE INDEX firm_media_submissions_status_created_idx
ON public.firm_media_submissions (
    status,
    created_at DESC
);

ALTER TABLE public.firm_media_submissions
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.firm_media_submissions
FROM PUBLIC, anon, authenticated;

-- Authenticated users may read permitted columns,
-- subject to firm ownership or administrator policies.

GRANT SELECT (
    id,
    firm_id,
    request_type,
    title,
    details,
    participants,
    interview_format,
    interview_topic,
    preferred_date,
    preferred_time,
    preferred_timezone,
    event_date,
    location,
    status,
    admin_response,
    confirmed_at,
    meeting_details,
    created_at,
    updated_at,
    moderated_at
)
ON public.firm_media_submissions
TO authenticated;

-- Firms may submit requests but cannot assign their
-- own status, approval, moderation or confirmed schedule.

GRANT INSERT (
    firm_id,
    request_type,
    title,
    details,
    participants,
    interview_format,
    interview_topic,
    preferred_date,
    preferred_time,
    event_date,
    location
)
ON public.firm_media_submissions
TO authenticated;

-- Updates are further restricted by administrator RLS.

GRANT UPDATE (
    status,
    admin_response,
    confirmed_at,
    meeting_details
)
ON public.firm_media_submissions
TO authenticated;

CREATE POLICY firm_media_owner_select
ON public.firm_media_submissions
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.firms f
        WHERE f.id = firm_media_submissions.firm_id
        AND f.user_id = (SELECT auth.uid())
    )
);

CREATE POLICY firm_media_owner_insert
ON public.firm_media_submissions
FOR INSERT TO authenticated
WITH CHECK (
    submitted_by = (SELECT auth.uid())
    AND status = 'pending'
    AND admin_response IS NULL
    AND confirmed_at IS NULL
    AND meeting_details IS NULL
    AND moderated_at IS NULL
    AND moderated_by IS NULL
    AND EXISTS (
        SELECT 1
        FROM public.firms f
        WHERE f.id = firm_media_submissions.firm_id
        AND f.user_id = (SELECT auth.uid())
    )
);

CREATE POLICY firm_media_admin_select
ON public.firm_media_submissions
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.admin_users au
        WHERE au.user_id = (SELECT auth.uid())
        AND au.role = 'super_admin'
    )
);

CREATE POLICY firm_media_admin_update
ON public.firm_media_submissions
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

CREATE FUNCTION public.firm_media_touch_moderation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
    NEW.updated_at = now();
    NEW.moderated_at = now();
    NEW.moderated_by = auth.uid();

    RETURN NEW;
END;
$$;

CREATE TRIGGER firm_media_moderation_updated
BEFORE UPDATE ON public.firm_media_submissions
FOR EACH ROW
EXECUTE FUNCTION public.firm_media_touch_moderation();

REVOKE ALL
ON FUNCTION public.firm_media_touch_moderation()
FROM PUBLIC, anon, authenticated;

COMMIT;