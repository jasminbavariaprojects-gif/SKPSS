CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role::text IN ('admin','editor'))
$$;
REVOKE EXECUTE ON FUNCTION public.is_staff(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;

GRANT ALL ON public.user_roles TO service_role;
CREATE INDEX IF NOT EXISTS user_roles_user_id_idx ON public.user_roles (user_id);

DROP POLICY IF EXISTS admin_content ON public.cms_records;
CREATE POLICY staff_content ON public.cms_records FOR ALL TO authenticated
  USING (public.is_staff((select auth.uid()))) WITH CHECK (public.is_staff((select auth.uid())));

DROP POLICY IF EXISTS media_admin_read ON storage.objects;
DROP POLICY IF EXISTS media_admin_insert ON storage.objects;
DROP POLICY IF EXISTS media_admin_update ON storage.objects;
DROP POLICY IF EXISTS media_admin_delete ON storage.objects;
CREATE POLICY media_staff_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'samaj-media' AND public.is_staff((select auth.uid())));
CREATE POLICY media_staff_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'samaj-media' AND public.is_staff((select auth.uid())));
CREATE POLICY media_staff_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'samaj-media' AND public.is_staff((select auth.uid())))
  WITH CHECK (bucket_id = 'samaj-media' AND public.is_staff((select auth.uid())));
CREATE POLICY media_staff_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'samaj-media' AND public.is_staff((select auth.uid())));

CREATE TABLE public.activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  user_email text NOT NULL DEFAULT '',
  action text NOT NULL,
  area text NOT NULL,
  item_id uuid,
  item_title text NOT NULL DEFAULT '',
  changes jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_log_created_idx ON public.activity_log (created_at DESC);
CREATE INDEX activity_log_user_idx ON public.activity_log (user_id);
GRANT SELECT ON public.activity_log TO authenticated;
GRANT ALL ON public.activity_log TO service_role;
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_reads_activity ON public.activity_log FOR SELECT TO authenticated
  USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE OR REPLACE FUNCTION public.log_activity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _old jsonb;
  _new jsonb;
  _row jsonb;
  _changes jsonb := '{}'::jsonb;
  _k text;
BEGIN
  IF _uid IS NULL THEN RETURN NULL; END IF;
  IF TG_OP <> 'INSERT' THEN _old := to_jsonb(OLD); END IF;
  IF TG_OP <> 'DELETE' THEN _new := to_jsonb(NEW); END IF;
  _row := coalesce(_new, _old);
  IF TG_OP = 'UPDATE' THEN
    FOR _k IN SELECT key FROM jsonb_each(_new) WHERE key NOT IN ('updated_at','created_at') LOOP
      IF (_old -> _k) IS DISTINCT FROM (_new -> _k) THEN
        _changes := _changes || jsonb_build_object(_k, jsonb_build_object(
          'from', left(coalesce(_old ->> _k, ''), 300), 'to', left(coalesce(_new ->> _k, ''), 300)));
      END IF;
    END LOOP;
    IF _changes = '{}'::jsonb THEN RETURN NULL; END IF;
  END IF;
  INSERT INTO public.activity_log (user_id, user_email, action, area, item_id, item_title, changes)
  VALUES (
    _uid,
    coalesce(auth.jwt() ->> 'email', ''),
    CASE TG_OP WHEN 'INSERT' THEN 'created' WHEN 'UPDATE' THEN 'updated' ELSE 'deleted' END,
    CASE TG_TABLE_NAME WHEN 'cms_records' THEN _row ->> 'kind' ELSE 'enquiry' END,
    (_row ->> 'id')::uuid,
    left(coalesce(_row ->> 'title', _row ->> 'subject', ''), 200),
    _changes
  );
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.log_activity() FROM public, anon, authenticated;

CREATE TRIGGER cms_records_activity AFTER INSERT OR UPDATE OR DELETE ON public.cms_records
  FOR EACH ROW EXECUTE FUNCTION public.log_activity();
CREATE TRIGGER contact_enquiries_activity AFTER UPDATE OR DELETE ON public.contact_enquiries
  FOR EACH ROW EXECUTE FUNCTION public.log_activity();