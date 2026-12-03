-- Template only. Existing production setup verified 2026-12-03. Do not rerun without inspection.

create schema sommelier_private;
revoke all on schema sommelier_private from public;
create table sommelier_private.settings(id boolean primary key default true check(id), token_hash text not null);
create table sommelier_private.requests(id uuid primary key, created_at timestamptz not null default now(), ip_hash text not null, reserved integer not null check(reserved between 1 and 9000000), cost integer not null, settled boolean not null default false);
alter table sommelier_private.settings enable row level security;
alter table sommelier_private.requests enable row level security;
revoke all on all tables in schema sommelier_private from public,anon,authenticated;
insert into sommelier_private.settings values(true,'REPLACE_WITH_PRIVATE_SHA256');
create index on sommelier_private.requests(created_at);
create function sommelier_private.quota(p_token text,p_action text,p_id uuid,p_iphash text,p_reserve integer,p_actual integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t timestamptz:=clock_timestamp(); r sommelier_private.requests%rowtype;
begin
 if p_token is null or length(p_token)<>64 or not exists(select 1 from sommelier_private.settings where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')) then raise exception 'not authorized' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(71622003);
 if p_action='reserve' then
  if p_id is null or p_iphash !~ '^[a-f0-9]{64}$' or p_reserve is null or p_reserve<1 or p_reserve>1000000 then raise exception 'invalid quota request'; end if;
  if exists(select 1 from sommelier_private.requests where id=p_id) then return jsonb_build_object('allowed',false,'reason','duplicate'); end if;
  if (select count(*) from sommelier_private.requests where created_at>t-interval '60 seconds' and ip_hash=p_iphash)>=6 or (select count(*) from sommelier_private.requests where created_at>t-interval '60 seconds')>=20 or (select count(*) from sommelier_private.requests where created_at>t-interval '90 seconds' and not settled)>=8 then return jsonb_build_object('allowed',false,'reason','rate_limit'); end if;
  if coalesce((select sum(cost) from sommelier_private.requests where created_at>=date_trunc('day',t at time zone 'UTC') at time zone 'UTC'),0)+p_reserve>1000000 or coalesce((select sum(cost) from sommelier_private.requests where created_at>=date_trunc('month',t at time zone 'UTC') at time zone 'UTC'),0)+p_reserve>9000000 then return jsonb_build_object('allowed',false,'reason','budget'); end if;
  delete from sommelier_private.requests where created_at<t-interval '45 days';
  insert into sommelier_private.requests(id,ip_hash,reserved,cost) values(p_id,p_iphash,p_reserve,p_reserve);
  return jsonb_build_object('allowed',true);
 elsif p_action='settle' then
  select * into r from sommelier_private.requests where id=p_id;
  if not found then return jsonb_build_object('settled',false); end if;
  if p_actual is null or p_actual<0 or p_actual>r.reserved then raise exception 'invalid cost'; end if;
  update sommelier_private.requests set cost=p_actual,settled=true where id=p_id and not settled;
  return jsonb_build_object('settled',true);
 end if;
 raise exception 'invalid action';
end $$;
revoke all on function sommelier_private.quota(text,text,uuid,text,integer,integer) from public;
grant usage on schema sommelier_private to anon;
grant execute on function sommelier_private.quota(text,text,uuid,text,integer,integer) to anon;
create function public.sommelier_quota(p_token text,p_action text,p_id uuid,p_iphash text default '',p_reserve integer default 0,p_actual integer default null) returns jsonb
language sql security invoker set search_path='' as $$ select sommelier_private.quota(p_token,p_action,p_id,p_iphash,p_reserve,p_actual) $$;
revoke all on function public.sommelier_quota(text,text,uuid,text,integer,integer) from public;
grant execute on function public.sommelier_quota(text,text,uuid,text,integer,integer) to anon;
notify pgrst,'reload schema';
