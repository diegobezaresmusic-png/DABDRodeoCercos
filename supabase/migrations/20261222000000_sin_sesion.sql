-- TEMPORAL, para pruebas: la app se usa sin iniciar sesión (un solo rancho).
-- Cualquiera con la clave pública (la que va en la app) puede leer y cambiar el cerco, las fallas y las fotos.
-- El historial sigue guardándose (lo llena el trigger) y anon NO lo puede leer.
-- Para volver a pedir sesión: correr supabase/volver-a-pedir-sesion.sql (quita estos permisos).

grant usage on schema public to anon;

grant select on public.proyectos to anon;
create policy "anon ve el rancho" on public.proyectos
  for select to anon using (true);

grant select, insert, update, delete on public.documentos to anon;
create policy "anon lee documentos" on public.documentos
  for select to anon using (true);
create policy "anon crea documentos" on public.documentos
  for insert to anon with check (true);
create policy "anon cambia documentos" on public.documentos
  for update to anon using (true) with check (true);
create policy "anon borra documentos" on public.documentos
  for delete to anon using (true);
