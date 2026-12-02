-- Demo seed for On My Way.
--
-- Creates three fictional users so a fresh install can be logged into and tried out.
-- Every user gets the same user_metadata fields the app reads and writes
-- (see services/server/users.ts): first_name, last_name, number, truck, smoke.
--
-- Usage (local development):
--   cp supabase/seed.example.sql supabase/seed.sql
--   supabase db reset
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
