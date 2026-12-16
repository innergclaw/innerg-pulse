-- Add THE MAGAZINE list. Additive only: no column, row or function is dropped.
-- STAGED: not applied to production. Apply only with Mr G's approval, before deploying the magazine-aware innerg-pulse.
alter table public.pulse_subscribers add column if not exists wants_magazine boolean not null default false;

-- New 8-argument overload. The 4-, 6- and 7-argument versions stay as they are, so the live innerg-pulse keeps working
-- unchanged until it is replaced. Confirming adds lists to an active subscriber and never removes one.
create or replace function public.pulse_activate_lists(p_email text, p_auth_user_id uuid, p_pulse boolean, p_tech boolean, p_wisdom boolean, p_ownyourweb boolean, p_labor boolean, p_magazine boolean)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  clean_email text;
  want_pulse boolean := coalesce(p_pulse, false);
  want_tech boolean := coalesce(p_tech, false);
  want_wisdom boolean := coalesce(p_wisdom, false);
  want_oyw boolean := coalesce(p_ownyourweb, false);
  want_labor boolean := coalesce(p_labor, false);
  want_magazine boolean := coalesce(p_magazine, false);
begin
  clean_email := public.pulse_normalize_email(p_email);
  if clean_email is null then
    return jsonb_build_object('status', 'invalid_email');
  end if;
  if not (want_pulse or want_tech or want_wisdom or want_oyw or want_labor or want_magazine) then
    want_pulse := true;
  end if;
  insert into public.pulse_subscribers (email, status, unsubscribe_token, confirmed_at, auth_user_id, wants_pulse, wants_tech, wants_wisdom, wants_ownyourweb, wants_labor, wants_magazine)
  values (clean_email, 'active', encode(extensions.gen_random_bytes(32), 'hex'), pg_catalog.now(), p_auth_user_id, want_pulse, want_tech, want_wisdom, want_oyw, want_labor, want_magazine)
  on conflict (email) do update set
    wants_pulse = want_pulse or (public.pulse_subscribers.status = 'active' and public.pulse_subscribers.wants_pulse),
    wants_tech = want_tech or (public.pulse_subscribers.status = 'active' and public.pulse_subscribers.wants_tech),
    wants_wisdom = want_wisdom or (public.pulse_subscribers.status = 'active' and public.pulse_subscribers.wants_wisdom),
    wants_ownyourweb = want_oyw or (public.pulse_subscribers.status = 'active' and public.pulse_subscribers.wants_ownyourweb),
    wants_labor = want_labor or (public.pulse_subscribers.status = 'active' and public.pulse_subscribers.wants_labor),
    wants_magazine = want_magazine or (public.pulse_subscribers.status = 'active' and public.pulse_subscribers.wants_magazine),
    status = 'active',
    confirmed_at = coalesce(public.pulse_subscribers.confirmed_at, pg_catalog.now()),
    unsubscribed_at = null,
    auth_user_id = coalesce(p_auth_user_id, public.pulse_subscribers.auth_user_id),
    updated_at = pg_catalog.now();
  return jsonb_build_object('status', 'confirmed');
end;
$function$;
revoke all on function public.pulse_activate_lists(text, uuid, boolean, boolean, boolean, boolean, boolean, boolean) from public, anon, authenticated;
grant execute on function public.pulse_activate_lists(text, uuid, boolean, boolean, boolean, boolean, boolean, boolean) to service_role;

-- Same signature as before; now also accepts 'magazine' and counts wants_magazine in the "anything left?" check.
-- Without this, a Magazine-only subscriber who leaves one other list would be marked unsubscribed.
create or replace function public.pulse_unsubscribe_list(p_token text, p_ip text, p_list text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  token text := lower(pg_catalog.btrim(coalesce(p_token, '')));
  list text := lower(coalesce(p_list, 'all'));
  sub public.pulse_subscribers%rowtype;
  keep_pulse boolean; keep_tech boolean; keep_wisdom boolean; keep_oyw boolean; keep_labor boolean; keep_magazine boolean;
begin
  if not public.pulse_rate_allow('unsubscribe_ip', p_ip) then
    return jsonb_build_object('status', 'rate_limited');
  end if;
  if token !~ '^[a-f0-9]{64}$' or list not in ('pulse', 'tech', 'wisdom', 'ownyourweb', 'labor', 'magazine', 'all') then
    return jsonb_build_object('status', 'invalid_token');
  end if;
  select * into sub from public.pulse_subscribers where unsubscribe_token = token for update;
  if not found then
    return jsonb_build_object('status', 'invalid_token');
  end if;
  keep_pulse := sub.wants_pulse and list not in ('all', 'pulse');
  keep_tech := sub.wants_tech and list not in ('all', 'tech');
  keep_wisdom := sub.wants_wisdom and list not in ('all', 'wisdom');
  keep_oyw := sub.wants_ownyourweb and list not in ('all', 'ownyourweb');
  keep_labor := sub.wants_labor and list not in ('all', 'labor');
  keep_magazine := sub.wants_magazine and list not in ('all', 'magazine');
  update public.pulse_subscribers
  set wants_pulse = keep_pulse, wants_tech = keep_tech, wants_wisdom = keep_wisdom, wants_ownyourweb = keep_oyw, wants_labor = keep_labor, wants_magazine = keep_magazine,
      status = case when keep_pulse or keep_tech or keep_wisdom or keep_oyw or keep_labor or keep_magazine then status else 'unsubscribed' end,
      unsubscribed_at = case when keep_pulse or keep_tech or keep_wisdom or keep_oyw or keep_labor or keep_magazine then unsubscribed_at else coalesce(unsubscribed_at, pg_catalog.now()) end,
      updated_at = pg_catalog.now()
  where id = sub.id;
  return jsonb_build_object('status', 'unsubscribed', 'list', list);
end;
$function$;
