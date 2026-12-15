BEGIN;

SET LOCAL lock_timeout = '5s';

LOCK TABLE public.premium_inventory_reservations
IN SHARE ROW EXCLUSIVE MODE;

-- Do not silently remove existing commercial reservations.

DO $$
BEGIN
    IF (
        SELECT count(*)
        FROM public.premium_inventory_reservations
        WHERE plan_key = 'category-featured'
        AND status IN (
            'approved',
            'checkout_pending',
            'active'
        )
    ) > 10 THEN
        RAISE EXCEPTION
            'Existing Featured inventory exceeds ten slots; manual reconciliation required';
    END IF;
END;
$$;

-- Each occupied slot must be unique.
-- Promotional firms do not create commercial reservations.

CREATE TABLE public.premium_featured_capacity_slots (
    slot_number smallint PRIMARY KEY
        CHECK (slot_number BETWEEN 1 AND 10),

    reservation_id uuid NOT NULL UNIQUE
        REFERENCES public.premium_inventory_reservations(id)
        ON DELETE CASCADE,

    allocated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.premium_featured_capacity_slots
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.premium_featured_capacity_slots
FROM PUBLIC, anon, authenticated, service_role;

-- Preserve existing occupied reservations.

INSERT INTO public.premium_featured_capacity_slots (
    slot_number,
    reservation_id
)
SELECT
    row_number() OVER (
        ORDER BY approved_at, id
    )::smallint,
    id
FROM public.premium_inventory_reservations
WHERE plan_key = 'category-featured'
AND status IN (
    'approved',
    'checkout_pending',
    'active'
);

CREATE FUNCTION public.epbl_enforce_featured_capacity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
    v_slot integer;
BEGIN

    -- Gold reservations do not consume Silver inventory.

    IF NEW.plan_key <> 'category-featured'
       OR NEW.status = 'released'
    THEN
        DELETE FROM public.premium_featured_capacity_slots
        WHERE reservation_id = NEW.id;

        RETURN NEW;
    END IF;

    -- Preserve the same slot through checkout and activation.

    IF EXISTS (
        SELECT 1
        FROM public.premium_featured_capacity_slots
        WHERE reservation_id = NEW.id
    ) THEN
        RETURN NEW;
    END IF;

    -- Unique constraints prevent concurrent overselling.

    FOR v_slot IN 1..10 LOOP

        INSERT INTO public.premium_featured_capacity_slots (
            slot_number,
            reservation_id
        )
        VALUES (
            v_slot,
            NEW.id
        )
        ON CONFLICT (slot_number) DO NOTHING;

        IF FOUND THEN
            RETURN NEW;
        END IF;

    END LOOP;

    RAISE EXCEPTION
        'Featured homepage inventory is sold out'
        USING ERRCODE = 'P0001';

END;
$$;

REVOKE ALL ON FUNCTION
public.epbl_enforce_featured_capacity()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER epbl_global_featured_capacity_trigger
AFTER INSERT OR UPDATE OF status, plan_key
ON public.premium_inventory_reservations
FOR EACH ROW
EXECUTE FUNCTION public.epbl_enforce_featured_capacity();

COMMIT;