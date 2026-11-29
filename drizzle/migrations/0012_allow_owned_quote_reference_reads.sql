ALTER POLICY "gallery objects read" ON storage.objects TO authenticated USING (
 bucket_id = 'gallery' AND (
  (storage.foldername(name))[1] = (select auth.uid())::text
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR EXISTS (SELECT 1 FROM public.gallery_images gi WHERE gi.image_url = objects.name AND (select public.has_perm((select auth.uid()), 'gallery', 'read')))
  OR EXISTS (SELECT 1 FROM public.orders o WHERE o.image_url = objects.name AND o.user_id = (select auth.uid()) AND o.request_type = 'quote' AND (select public.has_perm((select auth.uid()), 'quotes', 'read')))
 )
);