CREATE TABLE public.push_devices (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 token text NOT NULL UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.push_devices TO service_role;
REVOKE ALL ON public.push_devices FROM anon, authenticated;
ALTER TABLE public.push_devices ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.push_devices IS 'Server-only push registrations; authenticated handlers scope every operation to the caller.';