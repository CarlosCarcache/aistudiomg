CREATE OR REPLACE FUNCTION public.has_perm(_user_id uuid, _module text, _action text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select case
    when auth.uid() is not null and _user_id is distinct from auth.uid()
         and not public.has_role(auth.uid(), 'admin') then false
    else public.has_role(_user_id, 'admin') or coalesce((
      select case _action when 'create' then can_create when 'read' then can_read
        when 'update' then can_update when 'delete' then can_delete else false end
      from public.user_permissions where user_id = _user_id and module = _module
    ), true)
  end
$function$;

DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT * FROM (VALUES ('clients','clients'),('employees','employees'),('orders','orders'),('projects','projects'),('products','catalog'),('product_categories','catalog'),('gallery_images','gallery'),('gallery_shares','gallery')) v(tbl,mod) LOOP
    EXECUTE format('DROP POLICY IF EXISTS "enforce module permissions" ON public.%I', t.tbl);
    EXECUTE format('CREATE POLICY "enforce module read" ON public.%I AS RESTRICTIVE FOR SELECT TO authenticated USING ((select public.has_perm((select auth.uid()), %L, ''read'')))', t.tbl, t.mod);
    EXECUTE format('CREATE POLICY "enforce module create" ON public.%I AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK ((select public.has_perm((select auth.uid()), %L, ''create'')))', t.tbl, t.mod);
    EXECUTE format('CREATE POLICY "enforce module update" ON public.%I AS RESTRICTIVE FOR UPDATE TO authenticated USING ((select public.has_perm((select auth.uid()), %L, ''update''))) WITH CHECK ((select public.has_perm((select auth.uid()), %L, ''update'')))', t.tbl, t.mod, t.mod);
    EXECUTE format('CREATE POLICY "enforce module delete" ON public.%I AS RESTRICTIVE FOR DELETE TO authenticated USING ((select public.has_perm((select auth.uid()), %L, ''delete'')))', t.tbl, t.mod);
  END LOOP;
END $$;

DROP POLICY IF EXISTS enforce_quote_permissions ON public.orders;
CREATE POLICY "enforce quote read" ON public.orders AS RESTRICTIVE FOR SELECT TO authenticated USING (quote_status IS NULL OR (select public.has_perm((select auth.uid()),'quotes','read')));
CREATE POLICY "enforce quote create" ON public.orders AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (quote_status IS NULL OR (select public.has_perm((select auth.uid()),'quotes','create')));
CREATE POLICY "enforce quote update" ON public.orders AS RESTRICTIVE FOR UPDATE TO authenticated USING (quote_status IS NULL OR (select public.has_perm((select auth.uid()),'quotes','update'))) WITH CHECK (quote_status IS NULL OR (select public.has_perm((select auth.uid()),'quotes','update')));
CREATE POLICY "enforce quote delete" ON public.orders AS RESTRICTIVE FOR DELETE TO authenticated USING (quote_status IS NULL OR (select public.has_perm((select auth.uid()),'quotes','delete')));

ALTER TABLE public.gallery_images ADD CONSTRAINT gallery_images_owner_path CHECK (split_part(image_url,'/',1) = user_id::text) NOT VALID;