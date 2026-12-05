-- EPBL-183F: Standalone production security hotfix.
-- Production applied and independently verified on 2026-12-03.
-- Preserve existing records and authorized management.
-- Safe to reapply. Does not enforce membership limits.

DO $epbl$
DECLARE
    cols text;
    r text;
    p text;
BEGIN
    REVOKE INSERT, UPDATE, DELETE,
        TRUNCATE, REFERENCES, TRIGGER
    ON TABLE public.attorney_profiles
    FROM PUBLIC, anon;

    REVOKE TRUNCATE, REFERENCES, TRIGGER
    ON TABLE public.attorney_profiles
    FROM authenticated;

    SELECT string_agg(quote_ident(column_name), ', ')
    INTO cols
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'attorney_profiles';

    EXECUTE format(
        'REVOKE INSERT (%s), UPDATE (%s), REFERENCES (%s)
         ON TABLE public.attorney_profiles
         FROM PUBLIC, anon',
        cols, cols, cols
    );

    EXECUTE format(
        'REVOKE REFERENCES (%s)
         ON TABLE public.attorney_profiles
         FROM authenticated',
        cols
    );

    IF has_any_column_privilege(
        'anon','public.attorney_profiles','INSERT'
    ) OR has_any_column_privilege(
        'anon','public.attorney_profiles','UPDATE'
    ) OR has_table_privilege(
        'anon','public.attorney_profiles','DELETE'
    ) THEN
        RAISE EXCEPTION 'Anonymous write privileges remain';
    END IF;

    FOREACH r IN ARRAY ARRAY['anon','authenticated']
    LOOP
        IF has_table_privilege(
            r,'public.attorney_profiles','TRUNCATE'
        ) OR has_table_privilege(
            r,'public.attorney_profiles','TRIGGER'
        ) OR has_any_column_privilege(
            r,'public.attorney_profiles','REFERENCES'
        ) THEN
            RAISE EXCEPTION 'Dangerous privileges remain for %', r;
        END IF;
    END LOOP;

    IF NOT has_table_privilege(
        'anon','public.attorney_profiles','SELECT'
    ) THEN
        RAISE EXCEPTION 'Public read access affected';
    END IF;

    FOREACH r IN ARRAY ARRAY['authenticated','service_role']
    LOOP
        FOREACH p IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE']
        LOOP
            IF NOT has_table_privilege(
                r,'public.attorney_profiles',p
            ) THEN
                RAISE EXCEPTION 'Required privilege % missing for %', p, r;
            END IF;
        END LOOP;
    END LOOP;

    FOREACH p IN ARRAY ARRAY['TRUNCATE','TRIGGER','REFERENCES']
    LOOP
        IF NOT has_table_privilege(
            'service_role','public.attorney_profiles',p
        ) THEN
            RAISE EXCEPTION 'Service privilege affected: %', p;
        END IF;
    END LOOP;

    IF NOT EXISTS (
        SELECT 1 FROM pg_class
        WHERE oid = 'public.attorney_profiles'::regclass
        AND relrowsecurity
    ) THEN
        RAISE EXCEPTION 'Row-level security is not enabled';
    END IF;

    RAISE NOTICE 'PASS: Attorney-profile permissions secured';
END;
$epbl$;