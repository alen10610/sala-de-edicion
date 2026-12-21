-- Sala de Edición · modo equipo
-- Pegá TODO este archivo en tu proyecto de Supabase → SQL Editor → New query → Run (una sola vez).
-- Crea las tablas sala_* y sus permisos. Solo los miembros de cada equipo ven sus datos.

-- Sala de Edición, modo equipo: los datos de la Sala (marcas, cola, guiones, reglas, estilos,
-- catálogos, recetas y espacios) se comparten entre los miembros de un equipo.
-- Cada archivo JSON de datos/ es un documento (clave = ruta relativa, contenido = jsonb).

create table public.sala_equipos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  creado_por uuid not null references auth.users(id),
  creado_en timestamptz not null default now()
);

create table public.sala_miembros (
  equipo_id uuid not null references public.sala_equipos(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  rol text not null default 'editor' check (rol in ('dueno', 'editor')),
  creado_en timestamptz not null default now(),
  primary key (equipo_id, user_id)
);

create table public.sala_invitaciones (
  equipo_id uuid not null references public.sala_equipos(id) on delete cascade,
  email text not null,
  nombre text not null,
  rol text not null default 'editor' check (rol in ('dueno', 'editor')),
  creado_en timestamptz not null default now(),
  primary key (equipo_id, email)
);

create table public.sala_documentos (
  equipo_id uuid not null references public.sala_equipos(id) on delete cascade,
  clave text not null,
  contenido jsonb not null,
  version integer not null default 1,
  actualizado_por uuid references auth.users(id),
  actualizado_por_nombre text,
  actualizado_en timestamptz not null default now(),
  primary key (equipo_id, clave)
);
create index sala_documentos_actualizado on public.sala_documentos (equipo_id, actualizado_en);

-- ¿El usuario actual es miembro del equipo? (security definer para no recursar en RLS)
create or replace function public.sala_es_miembro(p_equipo uuid, p_rol text default null)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.sala_miembros
    where equipo_id = p_equipo and user_id = auth.uid() and (p_rol is null or rol = p_rol)
  );
$$;

alter table public.sala_equipos enable row level security;
alter table public.sala_miembros enable row level security;
alter table public.sala_invitaciones enable row level security;
alter table public.sala_documentos enable row level security;

create policy "miembros ven su equipo" on public.sala_equipos
  for select to authenticated using (public.sala_es_miembro(id));
create policy "miembros ven a su equipo" on public.sala_miembros
  for select to authenticated using (public.sala_es_miembro(equipo_id));
create policy "dueno ve invitaciones" on public.sala_invitaciones
  for select to authenticated using (public.sala_es_miembro(equipo_id, 'dueno'));
create policy "dueno invita" on public.sala_invitaciones
  for insert to authenticated with check (public.sala_es_miembro(equipo_id, 'dueno'));
create policy "dueno borra invitaciones" on public.sala_invitaciones
  for delete to authenticated using (public.sala_es_miembro(equipo_id, 'dueno'));
create policy "dueno saca miembros" on public.sala_miembros
  for delete to authenticated using (public.sala_es_miembro(equipo_id, 'dueno') and user_id <> auth.uid());
create policy "miembros leen documentos" on public.sala_documentos
  for select to authenticated using (public.sala_es_miembro(equipo_id));
-- Los documentos se escriben solo con sala_guardar (control de versión).

-- Crear un equipo: quien lo crea queda como dueño.
create or replace function public.sala_crear_equipo(p_nombre text, p_mi_nombre text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  insert into public.sala_equipos (nombre, creado_por) values (p_nombre, auth.uid()) returning id into v_id;
  insert into public.sala_miembros (equipo_id, user_id, nombre, rol) values (v_id, auth.uid(), p_mi_nombre, 'dueno');
  return v_id;
end $$;

-- Al iniciar sesión, aceptar las invitaciones hechas a mi correo.
create or replace function public.sala_aceptar_invitaciones()
returns integer language plpgsql security definer set search_path = public as $$
declare v_email text := lower(coalesce(auth.jwt() ->> 'email', '')); v_n integer;
begin
  if auth.uid() is null or v_email = '' then return 0; end if;
  insert into public.sala_miembros (equipo_id, user_id, nombre, rol)
    select equipo_id, auth.uid(), nombre, rol from public.sala_invitaciones where lower(email) = v_email
    on conflict (equipo_id, user_id) do nothing;
  get diagnostics v_n = row_count;
  delete from public.sala_invitaciones where lower(email) = v_email;
  return v_n;
end $$;

-- Guardar un documento con control de versión: si otro lo cambió antes, devuelve conflicto.
create or replace function public.sala_guardar(p_equipo uuid, p_clave text, p_contenido jsonb, p_version_esperada integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_actual integer; v_nombre text;
begin
  if not public.sala_es_miembro(p_equipo) then raise exception 'no sos miembro de este equipo'; end if;
  select nombre into v_nombre from public.sala_miembros where equipo_id = p_equipo and user_id = auth.uid();
  select version into v_actual from public.sala_documentos where equipo_id = p_equipo and clave = p_clave for update;
  if v_actual is null then
    insert into public.sala_documentos (equipo_id, clave, contenido, version, actualizado_por, actualizado_por_nombre)
      values (p_equipo, p_clave, p_contenido, 1, auth.uid(), v_nombre);
    return jsonb_build_object('ok', true, 'version', 1);
  end if;
  if p_version_esperada is distinct from v_actual then
    return jsonb_build_object('ok', false, 'conflicto', true, 'version', v_actual);
  end if;
  update public.sala_documentos
    set contenido = p_contenido, version = v_actual + 1, actualizado_por = auth.uid(),
        actualizado_por_nombre = v_nombre, actualizado_en = now()
    where equipo_id = p_equipo and clave = p_clave;
  return jsonb_build_object('ok', true, 'version', v_actual + 1);
end $$;

revoke all on function public.sala_crear_equipo(text, text) from public, anon;
revoke all on function public.sala_aceptar_invitaciones() from public, anon;
revoke all on function public.sala_guardar(uuid, text, jsonb, integer) from public, anon;
revoke all on function public.sala_es_miembro(uuid, text) from public, anon;
grant execute on function public.sala_crear_equipo(text, text) to authenticated;
grant execute on function public.sala_aceptar_invitaciones() to authenticated;
grant execute on function public.sala_guardar(uuid, text, jsonb, integer) to authenticated;
grant execute on function public.sala_es_miembro(uuid, text) to authenticated;

-- Permisos de la API (algunos proyectos nuevos no los dan solos). Las filas igual las filtra RLS.
grant usage on schema public to anon, authenticated;
grant select on public.sala_equipos to anon, authenticated;
grant select, delete on public.sala_miembros to authenticated;
grant select, insert, delete on public.sala_invitaciones to authenticated;
grant select on public.sala_documentos to authenticated;
