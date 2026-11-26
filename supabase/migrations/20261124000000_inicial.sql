-- =====================================================================
-- Sweetshot · Esquema inicial de la base de datos (Supabase / Postgres)
-- Pegar entero en Supabase → SQL Editor → Run. Se puede ejecutar una vez.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Perfiles y roles
-- ---------------------------------------------------------------------

create type public.user_role as enum ('buyer', 'seller', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text,
  role public.user_role not null default 'buyer',
  created_at timestamptz not null default now()
);

-- Cada cuenta nueva (correo, Google, Apple, teléfono) recibe un perfil de cliente.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', ''),
    new.email
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Rol del usuario que hace la petición (para los permisos).
create function public.my_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid()
$$;

create function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(public.my_role() = 'admin', false)
$$;

create function public.is_staff()
returns boolean
language sql
stable
as $$
  select coalesce(public.my_role() in ('seller', 'admin'), false)
$$;

alter table public.profiles enable row level security;

create policy "Cada usuario ve su perfil; el personal ve todos"
  on public.profiles for select
  using (id = auth.uid() or public.is_staff());

create policy "Cada usuario edita su propio perfil"
  on public.profiles for update
  using (id = auth.uid());

-- Nadie puede cambiarse el rol desde la app: solo se puede editar el nombre.
-- Los roles se cambian desde el panel de Supabase (ver docs/SUPABASE.md).
revoke update on public.profiles from authenticated, anon;
grant update (name) on public.profiles to authenticated;

-- ---------------------------------------------------------------------
-- Productos
-- ---------------------------------------------------------------------

create table public.products (
  id text primary key,
  category text not null check (category in ('postres', 'pines')),
  name text not null,
  description text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  color text,
  featured boolean not null default false,
  position integer not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;

create policy "Todos ven los productos activos"
  on public.products for select
  using (active or public.is_admin());

create policy "El administrador crea productos"
  on public.products for insert
  with check (public.is_admin());

create policy "El administrador edita productos"
  on public.products for update
  using (public.is_admin());

create policy "El administrador borra productos"
  on public.products for delete
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- Ajustes del sitio (imágenes editables: fondo de Postres, collage del login)
-- ---------------------------------------------------------------------

create table public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

create policy "Todos ven los ajustes del sitio"
  on public.site_settings for select
  using (true);

create policy "El administrador crea ajustes"
  on public.site_settings for insert
  with check (public.is_admin());

create policy "El administrador edita ajustes"
  on public.site_settings for update
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- Pedidos
-- ---------------------------------------------------------------------

create table public.orders (
  id bigint generated always as identity primary key,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  customer_name text not null default '',
  customer_email text,
  status text not null default 'pendiente'
    check (status in ('pendiente', 'listo', 'entregado', 'cancelado')),
  pickup_mode text not null default 'presencial'
    check (pickup_mode in ('virtual', 'presencial')),
  total numeric(10, 2) not null default 0,
  created_at timestamptz not null default now(),
  ready_at timestamptz,
  delivered_at timestamptz,
  notified_at timestamptz
);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  product_id text not null references public.products (id),
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10, 2) not null
);

create index orders_customer_idx on public.orders (customer_id);
create index orders_status_idx on public.orders (status);
create index order_items_order_idx on public.order_items (order_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "El cliente ve sus pedidos; el personal ve todos"
  on public.orders for select
  using (customer_id = auth.uid() or public.is_staff());

create policy "El cliente ve los productos de sus pedidos; el personal ve todos"
  on public.order_items for select
  using (
    public.is_staff()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = auth.uid()
    )
  );

-- Los pedidos no se insertan ni se modifican directamente: se usan las
-- funciones de abajo, que comprueban stock, precios y permisos.
revoke insert, update, delete on public.orders, public.order_items from authenticated, anon;

-- Crea un pedido. Los precios salen de la base de datos (no del navegador)
-- y el stock se descuenta en el mismo paso, sin riesgo de vender de más.
-- items: [{ "product_id": "flan", "quantity": 2 }, ...]
create function public.place_order(items jsonb, pickup text default 'presencial')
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
begin
  if v_user is null then
    raise exception 'Debes iniciar sesión para hacer un pedido.';
  end if;

  if items is null or jsonb_array_length(items) = 0 then
    raise exception 'El pedido está vacío.';
  end if;

  if pickup not in ('virtual', 'presencial') then
    raise exception 'Modalidad no válida.';
  end if;

  select * into v_profile from public.profiles where id = v_user;

  insert into public.orders (customer_id, customer_name, customer_email, pickup_mode)
  values (v_user, coalesce(v_profile.name, ''), v_profile.email, pickup)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(items)
  loop
    v_quantity := (v_item ->> 'quantity')::integer;

    if v_quantity is null or v_quantity < 1 then
      raise exception 'Cantidad no válida.';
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

-- El personal cambia el estado de un pedido (pendiente → listo → entregado).
create function public.set_order_status(order_id bigint, new_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'Solo el personal puede cambiar pedidos.';
  end if;

  if new_status not in ('pendiente', 'listo', 'entregado', 'cancelado') then
    raise exception 'Estado no válido.';
  end if;

  update public.orders
  set
    status = new_status,
    ready_at = case when new_status = 'listo' then now() else ready_at end,
    delivered_at = case when new_status = 'entregado' then now() else delivered_at end
  where id = order_id;

  if not found then
    raise exception 'No existe el pedido %.', order_id;
  end if;
end;
$$;

revoke execute on function public.place_order(jsonb, text) from anon;
revoke execute on function public.set_order_status(bigint, text) from anon;

-- ---------------------------------------------------------------------
-- Imágenes (Storage)
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('images', 'images', true)
on conflict (id) do nothing;

create policy "Todos ven las imágenes"
  on storage.objects for select
  using (bucket_id = 'images');

create policy "El administrador sube imágenes"
  on storage.objects for insert
  with check (bucket_id = 'images' and public.is_admin());

create policy "El administrador reemplaza imágenes"
  on storage.objects for update
  using (bucket_id = 'images' and public.is_admin());

create policy "El administrador borra imágenes"
  on storage.objects for delete
  using (bucket_id = 'images' and public.is_admin());

-- ---------------------------------------------------------------------
-- Tiempo real: la tienda se actualiza sola cuando cambian estos datos.
-- ---------------------------------------------------------------------

alter publication supabase_realtime add table public.products, public.site_settings, public.orders;

-- ---------------------------------------------------------------------
-- Datos iniciales (productos y fotos provisionales)
-- ---------------------------------------------------------------------

insert into public.products (id, category, name, description, price, stock, image_url, color, featured, position) values
  ('dulces-enchilados', 'postres', 'Dulces enchilados', 'Gomitas cubiertas de chile y chamoy. Bolsa de 250 g.', 90, 20,
    'https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?auto=format&fit=crop&w=900&q=70', null, true, 1),
  ('flan', 'postres', 'Flan', 'Flan casero de vainilla con caramelo. Porción individual.', 60, 12,
    'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=70', null, true, 2),
  ('galletitas', 'postres', 'Galletitas', 'Galletas con chispas de chocolate, recién horneadas. Paquete de 6.', 75, 30,
    'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=900&q=70', null, true, 3),
  ('bizcocho', 'postres', 'Pedazo de bizcocho', 'Bizcocho esponjoso relleno de crema y fresas. Una porción.', 55, 10,
    'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=900&q=70', null, true, 4),
  ('pin-cupcake', 'pines', 'Pin cupcake', 'Pin metálico esmaltado de 3 cm con cierre de mariposa.', 120, 25, null, 'frosting', true, 5),
  ('pin-fresa', 'pines', 'Pin fresa', 'Pin metálico esmaltado de 3 cm.', 120, 25, null, 'fresa', false, 6),
  ('pin-chocolate', 'pines', 'Pin chocolate', 'Pin metálico esmaltado de 3 cm.', 120, 25, null, 'choco', false, 7);

insert into public.site_settings (key, value) values
  ('dessertsBand', to_jsonb('https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1920&q=70'::text)),
  ('loginCollage', jsonb_build_array(
    'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=500&q=60',
    'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=500&q=60',
    'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=500&q=60',
    'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=500&q=60',
    'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=500&q=60',
    'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=500&q=60',
    'https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?auto=format&fit=crop&w=500&q=60',
    'https://images.unsplash.com/photo-1612203985729-70726954388c?auto=format&fit=crop&w=500&q=60',
    'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=500&q=60',
    'https://images.unsplash.com/photo-1486427944299-d1955d23e34d?auto=format&fit=crop&w=500&q=60',
    'https://images.unsplash.com/photo-1528975604071-b4dc52a2d18c?auto=format&fit=crop&w=500&q=60',
    'https://images.unsplash.com/photo-1570145820259-b5b80c5c8bd6?auto=format&fit=crop&w=500&q=60'
  ));
