begin;
do $$
declare result jsonb; first_id uuid:=gen_random_uuid(); second_id uuid:=gen_random_uuid(); contact uuid; n integer;
begin
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname like 'wine_mail_%' and c.relkind='r' and not c.relrowsecurity) then raise exception 'RLS missing'; end if;
 if exists(select 1 from information_schema.table_privileges where table_schema='public' and table_name like 'wine_mail_%' and grantee in ('PUBLIC','anon','authenticated')) then raise exception 'Public table grant'; end if;
 if exists(select 1 from information_schema.routine_privileges where routine_schema='public' and routine_name like 'wine_mail_%' and grantee in ('PUBLIC','anon','authenticated')) then raise exception 'Public function grant'; end if;
 update public.wine_mail_settings set enabled=true where id='main';
 result:=public.wine_mail_claim(first_id,'oneoff@example.invalid','wine','[{"id":"test","name":"Test","price":"€ 1,00"}]'::jsonb,false,repeat('a',64),repeat('b',64),repeat('c',64),repeat('d',64),'test','test-only');
 if result->>'send'<>'true' or result->>'confirmationNeeded'<>'false' then raise exception 'One-off claim'; end if;
 select id into contact from public.wine_mail_contacts where email='oneoff@example.invalid';
 if (select newsletter_status from public.wine_mail_contacts where id=contact)<>'none' then raise exception 'Automatic opt-in'; end if;
 if exists(select 1 from public.wine_mail_tokens where contact_id=contact) then raise exception 'Unexpected one-off token'; end if;
 if not public.wine_mail_finish(first_id,'sent') then raise exception 'Finish failed'; end if;
 result:=public.wine_mail_claim(first_id,'oneoff@example.invalid','wine','[{"id":"test"}]'::jsonb,false,repeat('a',64),repeat('b',64),repeat('c',64),repeat('d',64),'test','test-only');
 if result->>'send'<>'false' or result->>'status'<>'sent' then raise exception 'Idempotency failed'; end if;
 update public.wine_mail_requests set created_at=now()-interval '6 minutes' where id=first_id;
 insert into public.wine_mail_requests(id,contact_id,source,wines,newsletter_requested,delivery_status,created_at)
 values(gen_random_uuid(),contact,'wine','[{"id":"test"}]',false,'sent',now()-interval '12 minutes'),
       (gen_random_uuid(),contact,'wine','[{"id":"test"}]',false,'sent',now()-interval '18 minutes');
 result:=public.wine_mail_claim(gen_random_uuid(),'oneoff@example.invalid','wine','[{"id":"test"}]'::jsonb,false,repeat('a',64),repeat('b',64),repeat('c',64),repeat('d',64),'test','test-only');
 if result->>'error'<>'rate_limited' then raise exception 'Per-address hourly limit missing'; end if;
 result:=public.wine_mail_claim(second_id,'doi@example.invalid','sommelier','[{"id":"test"}]'::jsonb,true,repeat('e',64),repeat('f',64),repeat('1',64),repeat('2',64),'test','Test consent');
 if result->>'confirmationNeeded'<>'true' then raise exception 'DOI missing'; end if;
 select id into contact from public.wine_mail_contacts where email='doi@example.invalid';
 if (select newsletter_status from public.wine_mail_contacts where id=contact)<>'pending' then raise exception 'DOI preconfirmed'; end if;
 if not public.wine_mail_finish(second_id,'sent') then raise exception 'DOI finish'; end if;
 result:=public.wine_mail_token_action(repeat('e',64),'confirm',repeat('1',64));
 if result->>'ok'<>'true' or (select newsletter_status from public.wine_mail_contacts where id=contact)<>'confirmed' then raise exception 'Confirmation failed'; end if;
 if (select expires_at from public.wine_mail_contacts where id=contact) is not null then raise exception 'Confirmed contact expires'; end if;
 result:=public.wine_mail_token_action(repeat('e',64),'confirm',repeat('1',64));
 if result->>'ok'<>'true' then raise exception 'Confirmation not idempotent'; end if;
 select count(*) into n from public.wine_mail_consent_events where contact_ref=contact and kind='confirmed';
 if n<>1 then raise exception 'Duplicate confirmation evidence'; end if;
 result:=public.wine_mail_token_action(repeat('f',64),'unsubscribe',repeat('1',64));
 if result->>'ok'<>'true' or (select newsletter_status from public.wine_mail_contacts where id=contact)<>'unsubscribed' then raise exception 'Unsubscribe failed'; end if;
 result:=public.wine_mail_token_action(repeat('e',64),'confirm',repeat('1',64));
 if result->>'ok'='true' then raise exception 'Old link resubscribed'; end if;
 update public.wine_mail_contacts set expires_at=now()-interval '1 second' where id=contact;
 perform public.wine_mail_cleanup();
 if exists(select 1 from public.wine_mail_contacts where id=contact) then raise exception 'Retention failed'; end if;
 if not exists(select 1 from public.wine_mail_consent_events where contact_ref=contact) then raise exception 'Evidence lost'; end if;
end $$;
set local role anon;
do $$ begin
 begin perform email from public.wine_mail_contacts; raise exception 'Anonymous read succeeded';
 exception when insufficient_privilege then null; end;
 begin perform public.wine_mail_cleanup(); raise exception 'Anonymous RPC succeeded';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
select (not exists(select 1 from public.wine_mail_contacts where email in ('oneoff@example.invalid','doi@example.invalid'))) as no_test_contacts_remain,
       (select enabled from public.wine_mail_settings where id='main') as collection_enabled;
