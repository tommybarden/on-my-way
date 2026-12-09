-- Demo seed for On My Way.
--
-- Creates three fictional users so a fresh install can be logged into and tried out,
-- and about 40 finished demo alarms so the dashboard statistics have something to show.
-- Every user gets the same user_metadata fields the app reads and writes
-- (see services/server/users.ts): first_name, last_name, number, truck, smoke.
--
-- Loaded automatically by `supabase start` (first run) and `supabase db reset`
-- (see [db.seed] in config.toml). Alarm dates are relative to now(), so the demo
-- always covers the last ~16 months, whenever it is loaded.
--
-- Log in with a phone number below and the password 'OMW'
-- (the app's fallback for DEFAULT_USER_PASSWORD).
-- Do not load this into a production project: delete these users there and
-- create real ones through the app's admin page instead.

DO $$
DECLARE
    demo record;
BEGIN
    FOR demo IN
        SELECT *
        FROM (VALUES
            ('00000000-0000-4000-8000-000000000001'::uuid, '3580000000001', 'Anna',  'Andersson', '101', true,  true),
            ('00000000-0000-4000-8000-000000000002'::uuid, '3580000000002', 'Bertil', 'Berg',     '102', true,  false),
            ('00000000-0000-4000-8000-000000000003'::uuid, '3580000000003', 'Cecilia','Carlsson', '103', false, true)
        ) AS t(id, phone, first_name, last_name, number, truck, smoke)
    LOOP
        INSERT INTO auth.users (
            instance_id, id, aud, role,
            encrypted_password,
            phone, phone_confirmed_at,
            raw_app_meta_data, raw_user_meta_data,
            created_at, updated_at,
            confirmation_token, recovery_token,
            email_change_token_new, email_change, email_change_token_current,
            phone_change, phone_change_token, reauthentication_token,
            is_sso_user, is_anonymous
        ) VALUES (
            '00000000-0000-0000-0000-000000000000', demo.id, 'authenticated', 'authenticated',
            extensions.crypt('OMW', extensions.gen_salt('bf')),
            demo.phone, now(),
            '{"provider": "phone", "providers": ["phone"]}'::jsonb,
            jsonb_build_object(
                'first_name', demo.first_name,
                'last_name',  demo.last_name,
                'number',     demo.number,
                'truck',      demo.truck,
                'smoke',      demo.smoke
            ),
            now(), now(),
            '', '',
            '', '', '',
            '', '', '',
            false, false
        );

        INSERT INTO auth.identities (
            id, provider_id, user_id, provider, identity_data,
            last_sign_in_at, created_at, updated_at
        ) VALUES (
            gen_random_uuid(), demo.id::text, demo.id, 'phone',
            jsonb_build_object(
                'sub', demo.id::text,
                'phone', demo.phone,
                'phone_verified', true,
                'email_verified', false
            ),
            now(), now(), now()
        );
    END LOOP;
END $$;

-- Demo alarms: finished (status 2), spread over the last ~16 months, roughly one every
-- 12 days. Descriptions follow the SMS format "Klass: <level> - <type>." with a mix of
-- types weighted like a typical station. Addresses are fictional.
INSERT INTO public."Alarms" (created_at, description, location, units, status)
SELECT
    now() - make_interval(days => i * 12 + (i * 7) % 5, hours => (i * 5) % 24),
    (ARRAY[
        'Klass: Litet Alarm - Automatalarm.',
        'Klass: Räddning - Assistans.',
        'Klass: Litet Alarm - Automatalarm.',
        'Klass: Grundalarm - Byggnadsbrand.',
        'Klass: Litet Alarm - Markbrand.',
        'Klass: Grundalarm - Automatalarm.',
        'Klass: Personsökaralarm.',
        'Klass: Litet Alarm - Automatalarm.',
        'Klass: Räddning - Fastklämd.',
        'Klass: Räddning - Assistans.',
        'Klass: Litet Alarm - Automatalarm.',
        'Klass: Grundalarm - Fordonsbrand.',
        'Klass: Litet Alarm - Automatalarm.',
        'Klass: Litet Alarm - Markbrand.',
        'Klass: Räddning - Assistans.',
        'Klass: Litet Alarm - Soteld.',
        'Klass: Litet Alarm - Automatalarm.',
        'Klass: Grundalarm - Byggnadsbrand.',
        'Typ av förstärkning: Tankbil.',
        'Klass: Litet Alarm.'
    ])[1 + i % 20],
    'Demovägen ' || (1 + (i * 3) % 40) || ', Demoby',
    (ARRAY['J11, J13', 'J11, M31', 'J11, J13, M31', 'J13'])[1 + i % 4],
    2
FROM generate_series(1, 40) AS i;

-- One to three of the demo users responded to each alarm, 3-15 minutes away,
-- now and then going straight to the scene ("Far direkt", stored as -1)
INSERT INTO public."Responses" (created_at, alarm_id, created_by, minutes)
SELECT
    a.created_at + make_interval(mins => 1 + u.n),
    a.id,
    ('00000000-0000-4000-8000-00000000000' || u.n)::uuid,
    CASE WHEN (a.id + u.n) % 7 = 0 THEN -1 ELSE 3 + (a.id * u.n * 4) % 13 END
FROM public."Alarms" a
CROSS JOIN generate_series(1, 3) AS u(n)
WHERE a.status = 2 AND u.n <= 1 + a.id % 3;

-- Units that started: J11 on every alarm after 3-8 minutes, J13 and the neighbouring
-- station's M31 (not an own unit) a little later on the alarms that list them
INSERT INTO public."Unit_starts" (created_at, alarm_id, unit)
SELECT a.created_at + make_interval(mins => (3 + a.id % 6)::int), a.id, 'J11'
FROM public."Alarms" a
WHERE a.status = 2;

INSERT INTO public."Unit_starts" (created_at, alarm_id, unit)
SELECT a.created_at + make_interval(mins => (6 + a.id % 6)::int), a.id, unit.name
FROM public."Alarms" a
CROSS JOIN (VALUES ('J13'), ('M31')) AS unit(name)
WHERE a.status = 2 AND a.units LIKE '%' || unit.name || '%';

-- Station staffing: someone unlocks the station ('active') and the last one locks up
-- ('all-off'). A 2-9 hour session every other evening, plus an overnight one each month.
INSERT INTO public."Log" (created_at, category, message)
SELECT event.at, 'station-event', event.message
FROM generate_series(1, 240) AS i
CROSS JOIN LATERAL (
    SELECT date_trunc('day', now()) - make_interval(days => i * 2) + interval '17 hours' AS opened,
           make_interval(hours => CASE WHEN i % 15 = 0 THEN 16 ELSE 2 + (i * 7) % 8 END) AS duration
) AS s
CROSS JOIN LATERAL (VALUES (s.opened, 'active'), (s.opened + s.duration, 'all-off')) AS event(at, message);

-- The station is staffed right now: the dashboard shows its screensaver unless the latest
-- status is 'active'
INSERT INTO public."Log" (category, message) VALUES ('station-event', 'active');
