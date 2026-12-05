-- EPBL storage ownership security hardening.
-- Production hotfix applied December 3, 2026.
-- Independently verified by EPBL-188D and EPBL-188E.
--
-- Restricts browser image mutations to the uploading user.
-- Preserves existing permissive policies and public reads.
-- Does not alter existing images or bucket configuration.
-- Service-role administration retains its RLS bypass.
--
-- Repeatable installation of the three named policies.
-- All policy changes occur atomically inside this statement.

DO $migration$
DECLARE
    v_privilege text;
BEGIN

    IF NOT EXISTS (
        SELECT 1
        FROM pg_class
        WHERE oid = 'storage.objects'::regclass
          AND relrowsecurity
    ) THEN
        RAISE EXCEPTION 'Storage row-level security must be enabled';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'storage'
          AND table_name = 'objects'
          AND column_name = 'owner_id'
          AND data_type = 'text'
    ) THEN
        RAISE EXCEPTION 'Required storage ownership column missing';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_roles
        WHERE rolname = 'service_role'
          AND rolbypassrls
    ) THEN
        RAISE EXCEPTION 'Backend RLS bypass unavailable';
    END IF;

    FOREACH v_privilege IN ARRAY
        ARRAY['SELECT','INSERT','UPDATE','DELETE']
    LOOP
        IF NOT has_table_privilege(
            'service_role',
            'storage.objects',
            v_privilege
        ) THEN
            RAISE EXCEPTION
                'Backend storage privilege missing: %',
                v_privilege;
        END IF;
    END LOOP;

    DROP POLICY IF EXISTS epbl_image_owner_insert
    ON storage.objects;

    DROP POLICY IF EXISTS epbl_image_owner_update
    ON storage.objects;

    DROP POLICY IF EXISTS epbl_image_owner_delete
    ON storage.objects;

    CREATE POLICY epbl_image_owner_insert
    ON storage.objects
    AS RESTRICTIVE
    FOR INSERT TO PUBLIC
    WITH CHECK (
        CASE
            WHEN bucket_id IN (
                'firm-logos','attorney-photos'
            )
            THEN owner_id = (SELECT auth.uid())::text
            ELSE true
        END
    );

    CREATE POLICY epbl_image_owner_update
    ON storage.objects
    AS RESTRICTIVE
    FOR UPDATE TO PUBLIC
    USING (
        CASE
            WHEN bucket_id IN (
                'firm-logos','attorney-photos'
            )
            THEN owner_id = (SELECT auth.uid())::text
            ELSE true
        END
    )
    WITH CHECK (
        CASE
            WHEN bucket_id IN (
                'firm-logos','attorney-photos'
            )
            THEN owner_id = (SELECT auth.uid())::text
            ELSE true
        END
    );

    CREATE POLICY epbl_image_owner_delete
    ON storage.objects
    AS RESTRICTIVE
    FOR DELETE TO PUBLIC
    USING (
        CASE
            WHEN bucket_id IN (
                'firm-logos','attorney-photos'
            )
            THEN owner_id = (SELECT auth.uid())::text
            ELSE true
        END
    );

    IF (
        SELECT count(*)
        FROM pg_policies
        WHERE schemaname = 'storage'
          AND tablename = 'objects'
          AND permissive = 'RESTRICTIVE'
          AND policyname IN (
              'epbl_image_owner_insert',
              'epbl_image_owner_update',
              'epbl_image_owner_delete'
          )
    ) <> 3 THEN
        RAISE EXCEPTION 'Storage ownership protection incomplete';
    END IF;

    RAISE NOTICE 'PASS: EPBL image storage ownership enforced';

END;
$migration$;
