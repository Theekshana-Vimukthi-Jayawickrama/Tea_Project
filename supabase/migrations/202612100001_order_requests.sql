create table if not exists public.order_requests (
  id uuid primary key,
  reference text not null unique default ('SABRA-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16))),
  name text not null check (length(name) between 2 and 100),
  phone text not null check (length(phone) between 7 and 24),
  quantity smallint not null check (quantity between 1 and 100),
  delivery_address text not null check (length(delivery_address) between 5 and 600),
  phone_bucket text not null,
  network_bucket text,
  created_at timestamptz not null default now()
);

create index if not exists order_requests_phone_time
  on public.order_requests (phone_bucket, created_at desc);
create index if not exists order_requests_network_time
  on public.order_requests (network_bucket, created_at desc) where network_bucket is not null;

alter table public.order_requests enable row level security;
revoke all on public.order_requests from public, anon, authenticated;

create or replace function public.submit_order_request(
  p_request_id uuid, p_name text, p_phone text, p_address text, p_quantity integer,
  p_phone_bucket text, p_network_bucket text
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  prior public.order_requests%rowtype;
  assigned_reference text;
begin
  -- Serialize retries for this ID and concurrent requests for the same caller.
  perform pg_catalog.pg_advisory_xact_lock(1, pg_catalog.hashtext(p_request_id::text));
  perform pg_catalog.pg_advisory_xact_lock(2, pg_catalog.hashtext(p_phone_bucket));
  if p_network_bucket is not null then
    perform pg_catalog.pg_advisory_xact_lock(3, pg_catalog.hashtext(p_network_bucket));
  end if;

  select * into prior from public.order_requests where id = p_request_id;
  if found then
    if (prior.name, prior.phone, prior.delivery_address, prior.quantity)
      is distinct from (p_name, p_phone, p_address, p_quantity) then
      return 'conflict';
    end if;
    return prior.reference;
  end if;

  if exists (
    select 1 from public.order_requests
    where phone_bucket = p_phone_bucket and created_at >= now() - interval '1 minute'
  ) or (
    p_network_bucket is not null and (
      select count(*) from public.order_requests
      where network_bucket = p_network_bucket and created_at >= now() - interval '1 minute'
    ) >= 5
  ) then
    return 'limited';
  end if;

  insert into public.order_requests (
    id, name, phone, delivery_address, quantity, phone_bucket, network_bucket
  ) values (
    p_request_id, p_name, p_phone, p_address, p_quantity, p_phone_bucket, p_network_bucket
  ) returning reference into assigned_reference;
  return assigned_reference;
end;
$$;

revoke all on function public.submit_order_request(uuid, text, text, text, integer, text, text)
  from public, anon, authenticated;
grant execute on function public.submit_order_request(uuid, text, text, text, integer, text, text)
  to service_role;
