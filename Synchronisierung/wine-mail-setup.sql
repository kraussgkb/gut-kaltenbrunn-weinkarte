-- WINEFUNDAY_WINE_MAIL_V1: private, server-only contact and consent storage.
create table public.wine_mail_settings (
 id text primary key check (id='main'),
 controller jsonb not null default '{}'::jsonb,
 enabled boolean not null default false,
 created_at timestamptz not null default now()
);
insert into public.wine_mail_settings(id) values ('main');
create table public.wine_mail_contacts (
 id uuid primary key default gen_random_uuid(),
 email text not null unique check(length(email) between 3 and 254 and email=lower(btrim(email))),
 created_at timestamptz not null default now(),
 last_sent_at timestamptz,
 newsletter_status text not null default 'none' check(newsletter_status in ('none','pending','confirmed','unsubscribed')),
 requested_at timestamptz,
 confirmed_at timestamptz,
 withdrawn_at timestamptz,
 expires_at timestamptz default now()+interval '29 days'
);
create table public.wine_mail_requests (
 id uuid primary key,
 contact_id uuid not null references public.wine_mail_contacts(id) on delete cascade,
 source text not null check(source in ('wine','sommelier','wishlist')),
 wines jsonb not null check(jsonb_typeof(wines)='array' and jsonb_array_length(wines) between 1 and case when source='wishlist' then 100 else 4 end),
 newsletter_requested boolean not null,
 delivery_status text not null default 'sending' check(delivery_status in ('sending','sent','failed','uncertain')),
 created_at timestamptz not null default now(),
 sent_at timestamptz,
 expires_at timestamptz not null default now()+interval '29 days'
);
create table public.wine_mail_tokens (
 token_hash text primary key check(token_hash ~ '^[a-f0-9]{64}$'),
 contact_id uuid not null references public.wine_mail_contacts(id) on delete cascade,
 request_id uuid references public.wine_mail_requests(id) on delete set null,
 kind text not null check(kind in ('confirm','unsubscribe')),
 consent_version text,
 consent_text text,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null,
 used_at timestamptz
);
create table public.wine_mail_consent_events (
 id uuid primary key default gen_random_uuid(),
 contact_ref uuid not null,
 email_hash text not null check(email_hash ~ '^[a-f0-9]{64}$'),
 kind text not null check(kind in ('requested','confirmed','unsubscribed')),
 consent_version text not null,
 consent_text text not null,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+(interval '3 years'-interval '1 day')
);
create table public.wine_mail_limits (
 scope text not null,
 bucket timestamptz not null,
 hits integer not null check(hits>0),
 primary key(scope,bucket)
);
create index wine_mail_requests_contact_created on public.wine_mail_requests(contact_id,created_at desc);
create index wine_mail_tokens_request on public.wine_mail_tokens(request_id);
create index wine_mail_tokens_expiry on public.wine_mail_tokens(expires_at);
create index wine_mail_requests_expiry on public.wine_mail_requests(expires_at);
create index wine_mail_tokens_contact on public.wine_mail_tokens(contact_id,kind);
create index wine_mail_contacts_expiry on public.wine_mail_contacts(expires_at) where expires_at is not null;
create index wine_mail_events_expiry on public.wine_mail_consent_events(expires_at);

alter table public.wine_mail_settings enable row level security;
alter table public.wine_mail_contacts enable row level security;
alter table public.wine_mail_requests enable row level security;
alter table public.wine_mail_tokens enable row level security;
alter table public.wine_mail_consent_events enable row level security;
alter table public.wine_mail_limits enable row level security;
revoke all on public.wine_mail_settings,public.wine_mail_contacts,public.wine_mail_requests,public.wine_mail_tokens,public.wine_mail_consent_events,public.wine_mail_limits from public,anon,authenticated;
grant select,insert,update,delete on public.wine_mail_settings,public.wine_mail_contacts,public.wine_mail_requests,public.wine_mail_tokens,public.wine_mail_consent_events,public.wine_mail_limits to service_role;

create function public.wine_mail_claim(
 p_request uuid,p_email text,p_source text,p_wines jsonb,p_newsletter boolean,
 p_confirm_hash text,p_unsubscribe_hash text,p_email_hash text,p_ip_hash text,
 p_consent_version text,p_consent_text text
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare c public.wine_mail_contacts; r public.wine_mail_requests; n integer; doi boolean; unsub boolean;
begin
 if not exists(select 1 from public.wine_mail_settings where id='main' and enabled) then
  return jsonb_build_object('error','unavailable');
 end if;
 if p_email<>lower(btrim(p_email)) or length(p_email)>254 or p_email !~ '^[^[:space:]@<>]+@[^[:space:]@<>]+[.][^[:space:]@<>]+$'
 or p_source not in ('wine','sommelier','wishlist') or p_ip_hash !~ '^[a-f0-9]{64}$'
 or p_confirm_hash !~ '^[a-f0-9]{64}$' or p_unsubscribe_hash !~ '^[a-f0-9]{64}$'
 or p_email_hash !~ '^[a-f0-9]{64}$' then return jsonb_build_object('error','invalid'); end if;
 perform pg_advisory_xact_lock(hashtextextended('wine-mail:'||p_email,0));
 select q.* into r from public.wine_mail_requests q join public.wine_mail_contacts x on x.id=q.contact_id where q.id=p_request and x.email=p_email;
 if found then return jsonb_build_object('send',false,'status',r.delivery_status); end if;
 select * into c from public.wine_mail_contacts where email=p_email for update;
 if c.id is not null and ((select count(*) from public.wine_mail_requests where contact_id=c.id and created_at>now()-interval '1 day')>=6 or (select count(*) from public.wine_mail_requests where contact_id=c.id and created_at>now()-interval '1 hour')>=3) then
  return jsonb_build_object('error','rate_limited');
 end if;
 if c.id is not null and exists(select 1 from public.wine_mail_requests where contact_id=c.id and created_at>now()-interval '5 minutes') then
  return jsonb_build_object('error','rate_limited');
 end if;
 insert into public.wine_mail_limits(scope,bucket,hits) values('ip:'||p_ip_hash,date_trunc('hour',now()),1)
 on conflict(scope,bucket) do update set hits=public.wine_mail_limits.hits+1 returning hits into n;
 if n>15 then return jsonb_build_object('error','rate_limited'); end if;
 insert into public.wine_mail_limits(scope,bucket,hits) values('all',date_trunc('day',now()),1)
 on conflict(scope,bucket) do update set hits=public.wine_mail_limits.hits+1 returning hits into n;
 if n>300 then return jsonb_build_object('error','rate_limited'); end if;
 if c.id is null then
  insert into public.wine_mail_contacts(email) values(p_email) returning * into c;
 end if;
 doi:=p_newsletter and c.newsletter_status<>'confirmed';
 unsub:=p_newsletter or c.newsletter_status='confirmed';
 if doi then
  update public.wine_mail_contacts set newsletter_status='pending',requested_at=now(),expires_at=now()+interval '29 days' where id=c.id;
  delete from public.wine_mail_tokens where contact_id=c.id and kind='confirm';
  insert into public.wine_mail_consent_events(contact_ref,email_hash,kind,consent_version,consent_text)
  values(c.id,p_email_hash,'requested',p_consent_version,p_consent_text);
 elsif c.newsletter_status<>'confirmed' then
  update public.wine_mail_contacts set expires_at=now()+interval '29 days' where id=c.id;
 end if;
 insert into public.wine_mail_requests(id,contact_id,source,wines,newsletter_requested)
 values(p_request,c.id,p_source,p_wines,p_newsletter);
 if doi then
  insert into public.wine_mail_tokens(token_hash,contact_id,request_id,kind,consent_version,consent_text,expires_at)
  values(p_confirm_hash,c.id,p_request,'confirm',p_consent_version,p_consent_text,now()+interval '48 hours');
 end if;
 if unsub then
  insert into public.wine_mail_tokens(token_hash,contact_id,request_id,kind,expires_at)
  values(p_unsubscribe_hash,c.id,p_request,'unsubscribe',now()+(interval '3 years'-interval '1 day'));
 end if;
 return jsonb_build_object('send',true,'confirmationNeeded',doi,'unsubscribeIncluded',unsub);
end $$;

create function public.wine_mail_finish(p_request uuid,p_status text) returns boolean
language plpgsql security invoker set search_path='' as $$
declare c uuid;
begin
 if p_status not in ('sent','failed','uncertain') then return false; end if;
 update public.wine_mail_requests set delivery_status=p_status,sent_at=case when p_status='sent' then now() else null end
 where id=p_request and delivery_status='sending' returning contact_id into c;
 if c is null then return false; end if;
 if p_status='sent' then update public.wine_mail_contacts set last_sent_at=now() where id=c; end if;
 return true;
end $$;

create function public.wine_mail_token_action(p_hash text,p_action text,p_email_hash text) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare t public.wine_mail_tokens; c public.wine_mail_contacts;
begin
 if p_action not in ('confirm','unsubscribe') or p_hash !~ '^[a-f0-9]{64}$' then return jsonb_build_object('ok',false); end if;
 select * into t from public.wine_mail_tokens where token_hash=p_hash and kind=p_action and expires_at>now() for update;
 if t.contact_id is null then return jsonb_build_object('ok',false); end if;
 select * into c from public.wine_mail_contacts where id=t.contact_id for update;
 if p_action='confirm' then
  if t.used_at is not null then return jsonb_build_object('ok',c.newsletter_status='confirmed'); end if;
  if c.newsletter_status<>'pending' or not exists(select 1 from public.wine_mail_requests where id=t.request_id and delivery_status in ('sent','uncertain','sending')) then return jsonb_build_object('ok',false); end if;
  update public.wine_mail_contacts set newsletter_status='confirmed',confirmed_at=now(),expires_at=null where id=c.id;
 else
  if c.newsletter_status='unsubscribed' then return jsonb_build_object('ok',true); end if;
  update public.wine_mail_contacts set newsletter_status='unsubscribed',withdrawn_at=now(),expires_at=now()+interval '29 days' where id=c.id;
  delete from public.wine_mail_tokens where contact_id=c.id and kind='confirm';
 end if;
 update public.wine_mail_tokens set used_at=coalesce(used_at,now()) where token_hash=p_hash;
 insert into public.wine_mail_consent_events(contact_ref,email_hash,kind,consent_version,consent_text)
 values(c.id,p_email_hash,case when p_action='confirm' then 'confirmed' else 'unsubscribed' end,coalesce(t.consent_version,'wine-mail-v1'),coalesce(t.consent_text,'Newsletter abbestellt.'));
 return jsonb_build_object('ok',true);
end $$;

create function public.wine_mail_cleanup() returns void language plpgsql security invoker set search_path='' as $$
begin
 update public.wine_mail_contacts c set newsletter_status='none'
 where newsletter_status='pending' and not exists(select 1 from public.wine_mail_tokens t where t.contact_id=c.id and t.kind='confirm' and t.expires_at>now());
 delete from public.wine_mail_tokens where expires_at<now();
 delete from public.wine_mail_requests where expires_at<now();
 delete from public.wine_mail_contacts where expires_at<now();
 delete from public.wine_mail_consent_events where expires_at<now();
 delete from public.wine_mail_limits where bucket<now()-interval '1 day';
end $$;

revoke all on function public.wine_mail_claim(uuid,text,text,jsonb,boolean,text,text,text,text,text,text) from public,anon,authenticated;
revoke all on function public.wine_mail_finish(uuid,text) from public,anon,authenticated;
revoke all on function public.wine_mail_token_action(text,text,text) from public,anon,authenticated;
revoke all on function public.wine_mail_cleanup() from public,anon,authenticated;
grant execute on function public.wine_mail_claim(uuid,text,text,jsonb,boolean,text,text,text,text,text,text),public.wine_mail_finish(uuid,text),public.wine_mail_token_action(text,text,text),public.wine_mail_cleanup() to service_role;
-- A narrow data-retention job, not a marketing or notification schedule.
select cron.schedule('wine-mail-retention-v1','17 3 * * *','select public.wine_mail_cleanup()');
