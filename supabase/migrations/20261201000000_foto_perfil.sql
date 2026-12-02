-- ---------------------------------------------------------------------
-- Foto de perfil + permisos de subida (ver docs/SUPABASE.md)
-- ---------------------------------------------------------------------

-- Dirección de la foto en el bucket "images" (carpeta perfiles/<uid>/).
alter table public.profiles
  add column if not exists photo_url text;

-- Antes solo se podían editar el nombre y el teléfono.
revoke update on public.profiles from authenticated, anon;
grant update (name, phone, photo_url) on public.profiles to authenticated;

-- ---------------------------------------------------------------------
-- Storage: cada quien sube y borra únicamente su propia foto,
-- siempre dentro de la carpeta perfiles/<su id>/. El resto de imágenes
-- del sitio sigue siendo cosa del administrador.
-- ---------------------------------------------------------------------

create policy "Cada quien sube su foto de perfil"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'images'
    and (storage.foldername(name))[1] = 'perfiles'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

create policy "Cada quien borra su foto de perfil"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'images'
    and (storage.foldername(name))[1] = 'perfiles'
    and (storage.foldername(name))[2] = auth.uid()::text
  );
