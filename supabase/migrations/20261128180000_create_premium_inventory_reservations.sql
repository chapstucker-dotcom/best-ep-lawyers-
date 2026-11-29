BEGIN;

CREATE TABLE public.premium_inventory_reservations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    request_id uuid NOT NULL UNIQUE
        REFERENCES public.firm_plan_change_requests(id)
        ON DELETE RESTRICT,

    firm_id text NOT NULL
        REFERENCES public.firms(id)
        ON DELETE RESTRICT,

    user_id uuid NOT NULL,
    approved_by uuid NOT NULL,

    plan_key text NOT NULL CHECK (
        plan_key IN (
            'category-featured',
            'category-exclusive'
        )
    ),

    legal_market text NOT NULL CHECK (
        legal_market IN (
            'personal-injury',
            'criminal-defense',
            'family-law',
            'immigration',
            'employment',
            'estate-planning-probate',
            'business-corporate',
            'real-estate-construction',
            'bankruptcy-finance',
            'civil-litigation'
        )
    ),

    monthly_amount_cents integer NOT NULL,
    stripe_price_id text NOT NULL,

    status text NOT NULL DEFAULT 'approved'
        CHECK (
            status IN (
                'approved',
                'checkout_pending',
                'active',
                'released'
            )
        ),

    approved_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,

    checkout_attempt_id uuid UNIQUE,
    stripe_session_id text UNIQUE,
    stripe_subscription_id text UNIQUE,

    terms_version text,
    terms_accepted_at timestamptz,
    terms_accepted_by uuid,

    activated_at timestamptz,
    released_at timestamptz,
    release_reason text,

    CONSTRAINT premium_inventory_correct_price CHECK (
        (
            plan_key = 'category-featured'
            AND monthly_amount_cents = 200000
            AND stripe_price_id =
                'price_1TXOwgC9X7qoxVlJzWcxLiaG'
        )
        OR
        (
            plan_key = 'category-exclusive'
            AND monthly_amount_cents = 500000
            AND stripe_price_id =
                'price_1TXOxsC9X7qoxVlJpIvRQzO4'
        )
    ),

    CONSTRAINT premium_inventory_valid_expiry CHECK (
        expires_at > approved_at
    ),

    CONSTRAINT premium_inventory_terms_acceptance CHECK (
        (
            terms_version IS NULL
            AND terms_accepted_at IS NULL
            AND terms_accepted_by IS NULL
        )
        OR
        (
            terms_version IS NOT NULL
            AND length(trim(terms_version)) > 0
            AND terms_accepted_at IS NOT NULL
            AND terms_accepted_by IS NOT NULL
            AND terms_accepted_by = user_id
        )
    ),

    CONSTRAINT premium_inventory_checkout_requirements CHECK (
        status NOT IN ('checkout_pending', 'active')
        OR (
            checkout_attempt_id IS NOT NULL
            AND terms_version IS NOT NULL
            AND terms_accepted_at IS NOT NULL
            AND terms_accepted_by IS NOT NULL
        )
    ),

    CONSTRAINT premium_inventory_activation_requirements CHECK (
        status <> 'active'
        OR (
            stripe_session_id IS NOT NULL
            AND stripe_subscription_id IS NOT NULL
            AND activated_at IS NOT NULL
        )
    ),

    CONSTRAINT premium_inventory_release_requirements CHECK (
        status <> 'released'
        OR (
            released_at IS NOT NULL
            AND release_reason IS NOT NULL
        )
    )
);

CREATE UNIQUE INDEX premium_inventory_one_per_firm
ON public.premium_inventory_reservations (firm_id)
WHERE status IN ('approved', 'checkout_pending', 'active');

CREATE UNIQUE INDEX premium_inventory_one_exclusive_per_market
ON public.premium_inventory_reservations (legal_market)
WHERE plan_key = 'category-exclusive'
  AND status IN ('approved', 'checkout_pending', 'active');

CREATE INDEX premium_inventory_market_status
ON public.premium_inventory_reservations (
    legal_market,
    status
);

ALTER TABLE public.premium_inventory_reservations
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.premium_inventory_reservations
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE
ON public.premium_inventory_reservations
TO service_role;



CREATE TABLE public.premium_inventory_market_locks (
    legal_market text PRIMARY KEY,
    revision bigint NOT NULL DEFAULT 0
);

INSERT INTO public.premium_inventory_market_locks (legal_market)
VALUES
    ('personal-injury'),
    ('criminal-defense'),
    ('family-law'),
    ('immigration'),
    ('employment'),
    ('estate-planning-probate'),
    ('business-corporate'),
    ('real-estate-construction'),
    ('bankruptcy-finance'),
    ('civil-litigation');

ALTER TABLE public.premium_inventory_market_locks
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.premium_inventory_market_locks
FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.enforce_premium_inventory()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_occupied integer;
    v_exclusive integer;
BEGIN
    IF TG_OP = 'UPDATE' THEN

        IF NEW.id IS DISTINCT FROM OLD.id
           OR NEW.request_id IS DISTINCT FROM OLD.request_id
           OR NEW.firm_id IS DISTINCT FROM OLD.firm_id
           OR NEW.user_id IS DISTINCT FROM OLD.user_id
           OR NEW.legal_market IS DISTINCT FROM OLD.legal_market
           OR NEW.plan_key IS DISTINCT FROM OLD.plan_key
           OR NEW.stripe_price_id IS DISTINCT FROM OLD.stripe_price_id
           OR NEW.monthly_amount_cents IS DISTINCT FROM OLD.monthly_amount_cents
           OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
           OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
        THEN
            RAISE EXCEPTION
                'Approved commercial inventory details cannot be changed';
        END IF;

        IF OLD.status = 'released'
           AND NEW.status <> 'released'
        THEN
            RAISE EXCEPTION
                'Released reservations cannot be reopened';
        END IF;

        IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
            RETURN NEW;
        END IF;

    END IF;

    UPDATE public.premium_inventory_market_locks
    SET revision = revision + 1
    WHERE legal_market = NEW.legal_market;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Invalid premium legal market';
    END IF;

    IF NEW.status = 'released' THEN
        RETURN NEW;
    END IF;

    SELECT
        count(*),
        count(*) FILTER (
            WHERE plan_key = 'category-exclusive'
        )
    INTO v_occupied, v_exclusive
    FROM public.premium_inventory_reservations
    WHERE legal_market = NEW.legal_market
      AND id <> NEW.id
      AND status IN (
          'approved',
          'checkout_pending',
          'active'
      );

    IF NEW.plan_key = 'category-exclusive' THEN

        IF v_occupied > 0 THEN
            RAISE EXCEPTION
                'Exclusive inventory is unavailable in this market';
        END IF;

    ELSIF NEW.plan_key = 'category-featured' THEN

        IF v_exclusive > 0 THEN
            RAISE EXCEPTION
                'This market is reserved for an Exclusive membership';
        END IF;

        IF v_occupied >= 2 THEN
            RAISE EXCEPTION
                'Featured inventory is sold out in this market';
        END IF;

    ELSE
        RAISE EXCEPTION
            'Invalid premium membership';
    END IF;

    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.enforce_premium_inventory()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER enforce_premium_inventory_trigger
BEFORE INSERT OR UPDATE
ON public.premium_inventory_reservations
FOR EACH ROW
EXECUTE FUNCTION public.enforce_premium_inventory();

REVOKE INSERT, UPDATE
ON public.premium_inventory_reservations
FROM service_role;

COMMIT;
