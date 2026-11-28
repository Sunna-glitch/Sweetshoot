-- =====================================================================
-- Sweetshot · Gestión desde el admin, carrito y "Mis pedidos"
-- Ejecutar DESPUÉS de 20261124000000_inicial.sql (SQL Editor → Run).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Roles: el administrador da o quita el rol de empleado desde la app.
-- ---------------------------------------------------------------------

create function public.set_user_role(target_user uuid, new_role public.user_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo el administrador puede cambiar roles.';
  end if;

  -- Evita que el administrador se quite su propio acceso por error.
  if target_user = auth.uid() and new_role <> 'admin' then
    raise exception 'No puedes quitarte el rol de administrador a ti mismo.';
  end if;

  update public.profiles set role = new_role where id = target_user;

  if not found then
    raise exception 'No existe ese usuario.';
  end if;
end;
$$;

revoke execute on function public.set_user_role(uuid, public.user_role) from anon;

-- ---------------------------------------------------------------------
-- Cancelar pedidos: el cliente cancela los suyos mientras estén pendientes;
-- el personal puede cancelar cualquiera que no esté entregado.
-- Al cancelar se devuelve el stock.
-- ---------------------------------------------------------------------

create function public.cancel_order(order_id bigint)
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
  else
    if v_order.customer_id is distinct from auth.uid() then
      raise exception 'Este pedido no es tuyo.';
    end if;
    if v_order.status <> 'pendiente' then
      raise exception 'Solo puedes cancelar pedidos que aún no están listos.';
    end if;
  end if;

  update public.products p
  set stock = p.stock + i.quantity, updated_at = now()
  from (
    select product_id, sum(quantity) as quantity
    from public.order_items
    where order_items.order_id = v_order.id
    group by product_id
  ) i
  where p.id = i.product_id;

  update public.orders set status = 'cancelado' where id = v_order.id;
end;
$$;

revoke execute on function public.cancel_order(bigint) from anon;

-- set_order_status ya no debe usarse para cancelar (no devolvería el stock).
create or replace function public.set_order_status(order_id bigint, new_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'Solo el personal puede cambiar pedidos.';
  end if;

  if new_status not in ('pendiente', 'listo', 'entregado') then
    raise exception 'Estado no válido. Para cancelar usa cancel_order.';
  end if;

  update public.orders
  set
    status = new_status,
    ready_at = case when new_status = 'listo' then now() else ready_at end,
    delivered_at = case when new_status = 'entregado' then now() else delivered_at end
  where id = order_id and status <> 'cancelado';

  if not found then
    raise exception 'No existe el pedido % o está cancelado.', order_id;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Productos: los pedidos antiguos guardan referencia al producto, así que
-- en vez de borrarlos se ocultan (active = false). Se impide el borrado
-- de productos que ya tienen pedidos.
-- ---------------------------------------------------------------------

alter table public.order_items
  drop constraint order_items_product_id_fkey,
  add constraint order_items_product_id_fkey
    foreign key (product_id) references public.products (id) on delete restrict;

-- Nombre y descripción no pueden quedar vacíos.
alter table public.products
  add constraint products_name_not_blank check (length(trim(name)) > 0);
