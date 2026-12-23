-- ---------- Helpers ----------

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Only the display name is taken from sign-up data; the role is always the default.
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100))
  on conflict (id) do nothing;
  return new;
end $$;

-- Cancelling an order puts its items back in stock. Cancelled is final, so
-- stock can never be returned twice.
create function private.on_order_status_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = old.status then return new; end if;
  if old.status = 'cancelled' then
    raise exception 'A cancelled order cannot be reopened. Ask the customer to order again.';
  end if;
  if new.status = 'cancelled' then
    update public.products p set stock = p.stock + i.quantity
    from public.order_items i
    where i.order_id = new.id and i.product_id = p.id;
  end if;
  if new.payment_method = 'cod' then
    new.payment_status := case when new.status = 'delivered' then 'paid' else 'pending' end;
  end if;
  return new;
end $$;

create function private.check_rate(p_action text, p_limit integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_ip text := nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip';
  v_hash text;
begin
  if v_ip is null then return; end if;
  v_hash := md5('matcha-grove:' || v_ip);
  if (select count(*) from private.request_log
      where action = p_action and ip_hash = v_hash and created_at > now() - interval '1 hour') >= p_limit then
    raise exception 'Too many attempts from this connection. Please try again in an hour.';
  end if;
  insert into private.request_log (action, ip_hash) values (p_action, v_hash);
end $$;

create function private.order_summary(p_order_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  -- Leaves out name, address, email and phone: anyone with a receipt can see this.
  select jsonb_build_object(
    'order_number', o.order_number, 'status', o.status, 'created_at', o.created_at,
    'payment_method', o.payment_method, 'payment_status', o.payment_status,
    'subtotal_inr', o.subtotal_inr, 'shipping_inr', o.shipping_inr, 'total_inr', o.total_inr,
    'items', (select jsonb_agg(jsonb_build_object(
        'product_name', i.product_name, 'quantity', i.quantity,
        'unit_price_inr', i.unit_price_inr, 'line_total_inr', i.line_total_inr) order by i.product_name)
      from public.order_items i where i.order_id = o.id))
  from public.orders o where o.id = p_order_id;
$$;

-- ---------- Order functions the storefront may call ----------

create function public.place_order(
  p_client_request_id uuid,
  p_items jsonb,
  p_customer jsonb,
  p_payment_method text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := btrim(coalesce(p_customer ->> 'name', ''));
  v_email text := lower(btrim(coalesce(p_customer ->> 'email', '')));
  v_phone text := btrim(coalesce(p_customer ->> 'phone', ''));
  v_line1 text := btrim(coalesce(p_customer ->> 'address_line1', ''));
  v_line2 text := btrim(coalesce(p_customer ->> 'address_line2', ''));
  v_city text := btrim(coalesce(p_customer ->> 'city', ''));
  v_state text := btrim(coalesce(p_customer ->> 'state', ''));
  v_pincode text := btrim(coalesce(p_customer ->> 'pincode', ''));
  v_notes text := btrim(coalesce(p_customer ->> 'notes', ''));
  v_order_id uuid;
  v_subtotal integer := 0;
  v_shipping integer := 0; -- Delivery is free. Change this line to start charging for it.
  v_item record;
  v_product public.products;
begin
  if p_client_request_id is null then raise exception 'Missing order reference.'; end if;

  -- A repeated submit (double tap, retry after a lost connection) returns the first order.
  perform pg_advisory_xact_lock(hashtextextended(p_client_request_id::text, 0));
  select id into v_order_id from public.orders where client_request_id = p_client_request_id;
  if found then return private.order_summary(v_order_id); end if;

  if char_length(v_name) not between 2 and 100 then raise exception 'Enter your full name.'; end if;
  if char_length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address.'; end if;
  if v_phone !~ '^[6-9][0-9]{9}$' then raise exception 'Enter a 10-digit Indian mobile number.'; end if;
  if char_length(v_line1) not between 5 and 200 then raise exception 'Enter your street address.'; end if;
  if char_length(v_line2) > 200 then raise exception 'Landmark is too long.'; end if;
  if char_length(v_city) not between 2 and 80 then raise exception 'Enter your city.'; end if;
  if char_length(v_state) not between 2 and 80 then raise exception 'Choose your state.'; end if;
  if v_pincode !~ '^[1-9][0-9]{5}$' then raise exception 'Enter a 6-digit PIN code.'; end if;
  if char_length(v_notes) > 500 then raise exception 'Order note is too long.'; end if;
  if p_payment_method is null or p_payment_method not in ('cod', 'demo') then raise exception 'Choose a payment method.'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'Your cart is empty.';
  end if;

  perform private.check_rate('place_order', 10);

  insert into public.orders (
    order_number, client_request_id, user_id, customer_name, email, phone,
    address_line1, address_line2, city, state, pincode, notes,
    subtotal_inr, shipping_inr, total_inr, payment_method, payment_status
  ) values (
    'MG-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
    p_client_request_id, (select auth.uid()), v_name, v_email, v_phone,
    v_line1, v_line2, v_city, v_state, v_pincode, v_notes,
    0, v_shipping, 0, p_payment_method,
    case when p_payment_method = 'demo' then 'demo' else 'pending' end
  ) returning id into v_order_id;

  -- Products are locked in a fixed order so two checkouts cannot deadlock or oversell.
  for v_item in
    select (e ->> 'product_id')::uuid as product_id, sum((e ->> 'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) e group by 1 order by 1
  loop
    if v_item.quantity is null or v_item.quantity not between 1 and 20 then
      raise exception 'You can order between 1 and 20 of each product.';
    end if;
    select * into v_product from public.products where id = v_item.product_id and active for update;
    if not found then raise exception 'A product in your cart is no longer available.'; end if;
    if v_product.stock < v_item.quantity then
      raise exception '%', case when v_product.stock = 0 then v_product.name || ' is sold out.'
        else 'Only ' || v_product.stock || ' left of ' || v_product.name || '.' end;
    end if;
    update public.products set stock = stock - v_item.quantity where id = v_product.id;
    insert into public.order_items (order_id, product_id, product_name, unit_price_inr, quantity)
    values (v_order_id, v_product.id, v_product.name, v_product.price_inr, v_item.quantity);
    v_subtotal := v_subtotal + v_product.price_inr * v_item.quantity;
  end loop;

  update public.orders set subtotal_inr = v_subtotal, total_inr = v_subtotal + v_shipping where id = v_order_id;
  return private.order_summary(v_order_id);
end $$;

create function public.track_order(p_order_number text, p_phone text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform private.check_rate('track_order', 60);
  select id into v_id from public.orders
  where order_number = upper(btrim(p_order_number)) and phone = btrim(p_phone);
  return private.order_summary(v_id);
end $$;

-- ---------- Triggers ----------

create trigger profiles_touch before update on public.profiles for each row execute function private.touch_updated_at();
create trigger products_touch before update on public.products for each row execute function private.touch_updated_at();
create trigger orders_touch before update on public.orders for each row execute function private.touch_updated_at();
create trigger orders_status before update of status on public.orders for each row execute function private.on_order_status_change();
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();

-- Anyone who signed up before this migration.
insert into public.profiles (id) select id from auth.users on conflict do nothing;
