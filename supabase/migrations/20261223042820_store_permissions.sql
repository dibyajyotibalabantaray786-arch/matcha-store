-- ---------- Permissions ----------


revoke all on public.profiles, public.products, public.orders, public.order_items from anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.place_order(uuid, jsonb, jsonb, text), public.track_order(text, text) from public;

grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function public.place_order(uuid, jsonb, jsonb, text), public.track_order(text, text) to anon, authenticated;

grant select on public.products to anon, authenticated;
grant insert, update on public.products to authenticated;   -- RLS limits this to admins
grant select on public.profiles, public.orders, public.order_items to authenticated;
grant update (full_name, phone) on public.profiles to authenticated; -- never role
grant update (status) on public.orders to authenticated;    -- RLS limits this to admins

create policy "Visitors read active products" on public.products for select to anon using (active);
create policy "Users read active products, admins read all" on public.products for select to authenticated
  using (active or (select private.is_admin()));
create policy "Admins add products" on public.products for insert to authenticated with check ((select private.is_admin()));
create policy "Admins update products" on public.products for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Users read own profile, admins read all" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "Users update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Users read own orders, admins read all" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "Admins update order status" on public.orders for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Users read own order items, admins read all" on public.order_items for select to authenticated
  using ((select private.is_admin()) or exists (
    select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));
