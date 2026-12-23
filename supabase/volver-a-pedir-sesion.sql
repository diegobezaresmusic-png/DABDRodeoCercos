-- Deshace 20261222000000_sin_sesion.sql: vuelve a pedir sesión para leer y cambiar datos.
drop policy if exists "anon ve el rancho" on public.proyectos;
drop policy if exists "anon lee documentos" on public.documentos;
drop policy if exists "anon crea documentos" on public.documentos;
drop policy if exists "anon cambia documentos" on public.documentos;
drop policy if exists "anon borra documentos" on public.documentos;
revoke all on public.proyectos, public.documentos from anon;
