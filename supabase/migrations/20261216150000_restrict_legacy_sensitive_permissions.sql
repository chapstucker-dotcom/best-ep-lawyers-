BEGIN;

SET LOCAL lock_timeout = '5s';

REVOKE ALL PRIVILEGES
ON FUNCTION public.get_app_secret(text)
FROM PUBLIC, anon, authenticated;

REVOKE ALL PRIVILEGES
ON FUNCTION public.record_billing_event(text, jsonb)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_app_secret(text)
TO service_role;

GRANT EXECUTE ON FUNCTION public.record_billing_event(text, jsonb)
TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.app_secrets
FROM PUBLIC, anon, authenticated;

REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE public.leads
FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
    v_columns text;
    v_role text;
    v_privilege text;
BEGIN
    SELECT string_agg(quote_ident(attname), ', ')
    INTO v_columns
    FROM pg_attribute
    WHERE attrelid = 'public.app_secrets'::regclass
      AND attnum > 0 AND NOT attisdropped;

    IF v_columns IS NULL THEN
        RAISE EXCEPTION 'Secrets table unavailable';
    END IF;

    EXECUTE format(
        'REVOKE ALL PRIVILEGES (%s) ON TABLE public.app_secrets
         FROM PUBLIC, anon, authenticated',
        v_columns
    );

    FOREACH v_role IN ARRAY ARRAY['anon','authenticated']
    LOOP
        IF has_function_privilege(v_role::name,
            'public.get_app_secret(text)','EXECUTE')
        OR has_function_privilege(v_role::name,
            'public.record_billing_event(text,jsonb)','EXECUTE')
        OR has_table_privilege(v_role::name,'public.app_secrets',
            'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
        OR has_any_column_privilege(v_role::name,'public.app_secrets',
            'SELECT,INSERT,UPDATE,REFERENCES')
        OR has_table_privilege(v_role::name,'public.leads',
            'TRUNCATE,REFERENCES,TRIGGER') THEN
            RAISE EXCEPTION 'Sensitive privileges remain';
        END IF;
    END LOOP;

    IF NOT has_function_privilege('service_role',
        'public.get_app_secret(text)','EXECUTE')
    OR NOT has_function_privilege('service_role',
        'public.record_billing_event(text,jsonb)','EXECUTE') THEN
        RAISE EXCEPTION 'Server function privileges interrupted';
    END IF;

    FOREACH v_privilege IN ARRAY ARRAY[
        'SELECT','INSERT','UPDATE','DELETE',
        'TRUNCATE','REFERENCES','TRIGGER'
    ]
    LOOP
        IF NOT has_table_privilege(
            'service_role','public.app_secrets',v_privilege)
        OR NOT has_table_privilege(
            'service_role','public.leads',v_privilege) THEN
            RAISE EXCEPTION 'Server table privileges interrupted';
        END IF;
    END LOOP;

    FOREACH v_privilege IN ARRAY ARRAY['SELECT','UPDATE','DELETE']
    LOOP
        IF NOT has_table_privilege(
            'authenticated','public.leads',v_privilege) THEN
            RAISE EXCEPTION 'Administrator privileges changed';
        END IF;
    END LOOP;
END;
$$;

COMMIT;