BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

-- Confidential inquiry RPCs require an authenticated account.
-- Preserve existing internal ownership and consent checks.
-- Do not modify administrative table policies or function bodies.

DO $security$
DECLARE
    signature text;
    function_id regprocedure;
    signatures text[] := ARRAY[
        'public.get_owned_firm_inquiries(text,integer)',
        'public.get_owned_firm_inquiries_v2(text,integer)',
        'public.get_owned_firm_inquiries_v3(text,integer)',
        'public.get_owned_firm_inquiry_summary(text)',
        'public.get_owned_firm_inquiry_summary_v2(text)',
        'public.get_owned_firm_inquiry_period(text,date,date)',
        'public.update_owned_firm_inquiry_status(uuid,text)',
        'public.update_owned_firm_inquiry_outcome(uuid,text,boolean)'
    ];
BEGIN
    FOREACH signature IN ARRAY signatures
    LOOP
        function_id := to_regprocedure(signature);

        IF function_id IS NULL THEN
            RAISE EXCEPTION
                'Required inquiry function missing: %',
                signature;
        END IF;

        IF NOT has_function_privilege(
            'authenticated', function_id, 'EXECUTE'
        ) THEN
            RAISE EXCEPTION
                'Existing authenticated access missing: %',
                signature;
        END IF;
    END LOOP;
END
$security$;

REVOKE EXECUTE ON FUNCTION
    public.get_owned_firm_inquiries(text,integer)
FROM PUBLIC, anon;

REVOKE EXECUTE ON FUNCTION
    public.get_owned_firm_inquiries_v2(text,integer)
FROM PUBLIC, anon;

REVOKE EXECUTE ON FUNCTION
    public.get_owned_firm_inquiries_v3(text,integer)
FROM PUBLIC, anon;

REVOKE EXECUTE ON FUNCTION
    public.get_owned_firm_inquiry_summary(text)
FROM PUBLIC, anon;

REVOKE EXECUTE ON FUNCTION
    public.get_owned_firm_inquiry_summary_v2(text)
FROM PUBLIC, anon;

REVOKE EXECUTE ON FUNCTION
    public.get_owned_firm_inquiry_period(text,date,date)
FROM PUBLIC, anon;

REVOKE EXECUTE ON FUNCTION
    public.update_owned_firm_inquiry_status(uuid,text)
FROM PUBLIC, anon;

REVOKE EXECUTE ON FUNCTION
    public.update_owned_firm_inquiry_outcome(uuid,text,boolean)
FROM PUBLIC, anon;

DO $verify$
DECLARE
    f record;
    checked integer := 0;
BEGIN
    FOR f IN
        SELECT p.oid, p.oid::regprocedure AS signature
        FROM pg_proc p
        JOIN pg_namespace n
            ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
        AND p.proname IN (
            'get_owned_firm_inquiries',
            'get_owned_firm_inquiries_v2',
            'get_owned_firm_inquiries_v3',
            'get_owned_firm_inquiry_summary',
            'get_owned_firm_inquiry_summary_v2',
            'get_owned_firm_inquiry_period',
            'update_owned_firm_inquiry_status',
            'update_owned_firm_inquiry_outcome'
        )
    LOOP
        IF has_function_privilege(
            'anon', f.oid, 'EXECUTE'
        ) THEN
            RAISE EXCEPTION
                'Anonymous execution remains available: %',
                f.signature;
        END IF;

        IF NOT has_function_privilege(
            'authenticated', f.oid, 'EXECUTE'
        ) THEN
            RAISE EXCEPTION
                'Authenticated access unexpectedly removed: %',
                f.signature;
        END IF;

        checked := checked + 1;

        RAISE NOTICE
            'PASS: Anonymous denied, authenticated preserved: %',
            f.signature;
    END LOOP;

    IF checked <> 8 THEN
        RAISE EXCEPTION
            'Unexpected inquiry function count: %',
            checked;
    END IF;

    RAISE NOTICE
        'PASS: All eight confidential inquiry functions protected';
END
$verify$;

COMMIT;
