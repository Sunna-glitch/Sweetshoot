-- =====================================================================
-- Sweetshot · Seguridad y funciones nuevas
-- Ejecutar DESPUÉS de 20261125000000_admin_carrito_pedidos.sql.
--
-- - Pedidos pendientes que caducan (devuelven el stock) y límites por pedido.
-- - Notas, hora de recogida y teléfono del cliente en los pedidos.
-- - Teléfono en el perfil.
-- - Solicitudes de contacto para Servicios y "¿Quieres crecer?".
-- - Registro de correos enviados (confirmación, listo, cancelado).
-- - Límites de tamaño y tipo en las imágenes subidas.
-- - Las funciones (RPC) solo las pueden usar usuarios con sesión.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Ajustes generales
-- ---------------------------------------------------------------------

-- Horas que puede estar un pedido "pendiente" antes de caducar.
create function public.order_expiry_hours()
returns integer
language sql
immutable
as $$ select 24 $$;

-- ---------------------------------------------------------------------
-- Perfil: teléfono de contacto
-- ---------------------------------------------------------------------

alter table public.profiles
  add column phone text check (phone is null or length(phone) <= 30);

revoke update on public.profiles from authenticated, anon;
grant update (name, phone) on public.profiles to authenticated;

-- ---------------------------------------------------------------------
-- Pedidos: notas, hora de recogida, caducidad y correos enviados
-- ---------------------------------------------------------------------

alter table public.orders
  add column notes text check (notes is null or length(notes) <= 300),
  add column pickup_at timestamptz,
  add column customer_phone text,
  add column expires_at timestamptz,
  add column cancel_reason text,
  add column confirmation_sent_at timestamptz,
  add column cancel_notified_at timestamptz;

create index orders_expires_idx on public.orders (expires_at) where status = 'pendiente';

-- Lógica común para cancelar: devuelve el stock y marca el pedido.
create function public.cancel_order_internal(target_order bigint, reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.products p
  set stock = p.stock + i.quantity, updated_at = now()
  from (
    select product_id, sum(quantity) as quantity
    from public.order_items
    where order_items.order_id = target_order
    group by product_id
  ) i
  where p.id = i.product_id;

  update public.orders
  set status = 'cancelado', cancel_reason = reason
  where id = target_order;
end;
$$;

create or replace function public.cancel_order(order_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = order_id for update;

  if not found then
    raise exception 'No existe el pedido %.', order_id;
  end if;

  if public.is_staff() then
    if v_order.status in ('entregado', 'cancelado') then
      raise exception 'Este pedido ya no se puede cancelar.';
    end if;
    perform public.cancel_order_internal(v_order.id, 'tienda');
  else
    if v_order.customer_id is distinct from auth.uid() then
      raise exception 'Este pedido no es tuyo.';
    end if;
    if v_order.status <> 'pendiente' then
      raise exception 'Solo puedes cancelar pedidos que aún no están listos.';
    end if;
    perform public.cancel_order_internal(v_order.id, 'cliente');
  end if;
end;
$$;

-- Caduca los pedidos pendientes vencidos (lo ejecuta pg_cron cada 15 min).
create function public.expire_pending_orders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
  v_count integer := 0;
begin
  for v_id in
    select id from public.orders
    where status = 'pendiente' and expires_at is not null and expires_at < now()
    for update skip locked
  loop
    perform public.cancel_order_internal(v_id, 'caducado');
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- Nueva versión de place_order: notas, hora de recogida, límites y caducidad.
drop function public.place_order(jsonb, text);

create function public.place_order(
  items jsonb,
  pickup text default 'presencial',
  notes text default null,
  pickup_at timestamptz default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_profile public.profiles;
  v_order_id bigint;
  v_total numeric(10, 2) := 0;
  v_item jsonb;
  v_product public.products;
  v_quantity integer;
  v_pending integer;
  v_notes text := nullif(trim(coalesce(notes, '')), '');
begin
  if v_user is null then
    raise exception 'Debes iniciar sesión para hacer un pedido.';
  end if;

  if items is null or jsonb_array_length(items) = 0 then
    raise exception 'El pedido está vacío.';
  end if;

  if jsonb_array_length(items) > 30 then
    raise exception 'Demasiados productos distintos en un pedido.';
  end if;

  if pickup not in ('virtual', 'presencial') then
    raise exception 'Modalidad no válida.';
  end if;

  if v_notes is not null and length(v_notes) > 300 then
    raise exception 'Las notas no pueden pasar de 300 caracteres.';
  end if;

  if pickup_at is not null and (pickup_at < now() - interval '5 minutes' or pickup_at > now() + interval '7 days') then
    raise exception 'La hora de recogida debe ser entre ahora y dentro de 7 días.';
  end if;

  -- Evita acaparar stock: como mucho 3 pedidos pendientes a la vez.
  select count(*) into v_pending
  from public.orders
  where customer_id = v_user and status = 'pendiente';

  if v_pending >= 3 then
    raise exception 'Ya tienes 3 pedidos pendientes. Espera a recogerlos o cancela alguno.';
  end if;

  select * into v_profile from public.profiles where id = v_user;

  insert into public.orders (
    customer_id, customer_name, customer_email, customer_phone,
    pickup_mode, notes, pickup_at, expires_at
  )
  values (
    v_user, coalesce(v_profile.name, ''), v_profile.email, v_profile.phone,
    pickup, v_notes, pickup_at,
    coalesce(pickup_at, now()) + make_interval(hours => public.order_expiry_hours())
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(items)
  loop
    v_quantity := (v_item ->> 'quantity')::integer;

    if v_quantity is null or v_quantity < 1 then
      raise exception 'Cantidad no válida.';
    end if;

    if v_quantity > 20 then
      raise exception 'Como máximo 20 unidades de cada producto por pedido.';
    end if;

    select * into v_product
    from public.products
    where id = v_item ->> 'product_id' and active
    for update;

    if not found then
      raise exception 'Ese producto ya no está disponible.';
    end if;

    if v_product.stock < v_quantity then
      raise exception 'No hay suficiente "%": quedan %.', v_product.name, v_product.stock;
    end if;

    update public.products
    set stock = stock - v_quantity, updated_at = now()
    where id = v_product.id;

    insert into public.order_items (order_id, product_id, product_name, quantity, unit_price)
    values (v_order_id, v_product.id, v_product.name, v_quantity, v_product.price);

    v_total := v_total + v_product.price * v_quantity;
  end loop;

  update public.orders set total = v_total where id = v_order_id;

  return v_order_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Solicitudes de contacto (Servicios y "¿Quieres crecer?")
-- ---------------------------------------------------------------------

create table public.contact_requests (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  name text not null check (length(trim(name)) between 1 and 120),
  email text not null check (length(email) <= 200),
  phone text check (phone is null or length(phone) <= 30),
  service text not null check (service in ('fotos', 'creador', 'electricidad', 'crecer', 'otro')),
  message text not null check (length(trim(message)) between 1 and 2000),
  status text not null default 'nuevo' check (status in ('nuevo', 'atendido')),
  created_at timestamptz not null default now()
);

alter table public.contact_requests enable row level security;

create policy "El personal ve las solicitudes"
  on public.contact_requests for select
  using (public.is_staff());

create policy "El personal marca las solicitudes como atendidas"
  on public.contact_requests for update
  using (public.is_staff());

revoke insert, delete on public.contact_requests from authenticated, anon;

-- Enviar una solicitud (como mucho 5 al día por cuenta).
create function public.submit_contact_request(
  name text,
  email text,
  service text,
  message text,
  phone text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_recent integer;
  v_id bigint;
begin
  if v_user is null then
    raise exception 'Debes iniciar sesión para enviar una solicitud.';
  end if;

  select count(*) into v_recent
  from public.contact_requests
  where user_id = v_user and created_at > now() - interval '1 day';

  if v_recent >= 5 then
    raise exception 'Ya enviaste varias solicitudes hoy. Te responderemos pronto.';
  end if;

  insert into public.contact_requests (user_id, name, email, phone, service, message)
  values (v_user, trim(name), trim(email), nullif(trim(coalesce(phone, '')), ''), service, trim(message))
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Imágenes: máximo 5 MB y solo formatos de imagen.
-- ---------------------------------------------------------------------

update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
where id = 'images';

-- ---------------------------------------------------------------------
-- Permisos de las funciones: nada para visitantes sin sesión.
-- (Las funciones auxiliares is_admin / is_staff / my_role se quedan
--  públicas porque las usan los permisos de las tablas.)
-- ---------------------------------------------------------------------

revoke execute on function public.place_order(jsonb, text, text, timestamptz) from public, anon;
grant execute on function public.place_order(jsonb, text, text, timestamptz) to authenticated;

revoke execute on function public.set_order_status(bigint, text) from public, anon;
grant execute on function public.set_order_status(bigint, text) to authenticated;

revoke execute on function public.cancel_order(bigint) from public, anon;
grant execute on function public.cancel_order(bigint) to authenticated;

revoke execute on function public.set_user_role(uuid, public.user_role) from public, anon;
grant execute on function public.set_user_role(uuid, public.user_role) to authenticated;

revoke execute on function public.submit_contact_request(text, text, text, text, text) from public, anon;
grant execute on function public.submit_contact_request(text, text, text, text, text) to authenticated;

-- Solo para uso interno (pg_cron y las funciones de arriba).
revoke execute on function public.cancel_order_internal(bigint, text) from public, anon, authenticated;
revoke execute on function public.expire_pending_orders() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Tiempo real para la bandeja de solicitudes del admin.
-- ---------------------------------------------------------------------

alter publication supabase_realtime add table public.contact_requests;

-- ---------------------------------------------------------------------
-- Tarea programada: caducar pedidos pendientes cada 15 minutos.
-- ---------------------------------------------------------------------

create extension if not exists pg_cron with schema pg_catalog;

select cron.unschedule(jobid) from cron.job where jobname = 'caducar-pedidos';

select cron.schedule('caducar-pedidos', '*/15 * * * *', $$ select public.expire_pending_orders(); $$);

-- Los pedidos pendientes que ya existían también caducan.
update public.orders
set expires_at = coalesce(pickup_at, created_at) + make_interval(hours => public.order_expiry_hours())
where status = 'pendiente' and expires_at is null;

-- ---------------------------------------------------------------------
-- Las fotos propias del collage pasan de .jpg a .webp (más ligeras).
-- ---------------------------------------------------------------------

update public.site_settings
set value = (
  select jsonb_agg(
    case when elem like '/collage/%.jpg' then regexp_replace(elem, '\.jpg$', '.webp') else elem end
    order by ord
  )
  from jsonb_array_elements_text(value) with ordinality as t(elem, ord)
)
where key = 'loginCollage';
