-- Classement mondial et par pays de Croki. Le jeu n'accède jamais aux tables : seulement à ces trois fonctions.
create table if not exists public.joueurs(
  id uuid primary key, cle text not null, nom text not null, pays char(2) not null, lang char(2) not null default 'fr',
  rec integer not null default 0, sem integer not null default 0, semaine date not null default date_trunc('week',now())::date,
  maj timestamptz not null default now(), cree timestamptz not null default now(), banni boolean not null default false);
create index if not exists joueurs_rec on public.joueurs(rec desc) where not banni;
create index if not exists joueurs_pays on public.joueurs(pays,rec desc) where not banni;
create index if not exists joueurs_sem on public.joueurs(semaine,sem desc) where not banni;
alter table public.joueurs enable row level security;
revoke all on public.joueurs from public,anon,authenticated;

-- mes places : monde et pays, record et semaine
create or replace function public.croki_places(p_id uuid) returns json language sql stable security definer set search_path='' as $$
  select json_build_object(
    'm',(select count(*)+1 from public.joueurs x where not x.banni and x.rec>j.rec),
    'p',(select count(*)+1 from public.joueurs x where not x.banni and x.pays=j.pays and x.rec>j.rec),
    'pays',j.pays,'rec',j.rec) from public.joueurs j where j.id=p_id$$;

create or replace function public.croki_score(p_id uuid,p_cle text,p_nom text,p_pays text,p_lang text,p_rec integer,p_sem integer)
returns json language plpgsql security definer set search_path='' as $$
declare h text; j public.joueurs; w date:=date_trunc('week',now())::date; n text:=btrim(regexp_replace(coalesce(p_nom,''),'\s+',' ','g'));
begin
  if p_id is null or length(coalesce(p_cle,'')) not between 20 and 80 then raise exception 'cle'; end if;
  if length(n) not between 2 and 14 or n ~ '[[:cntrl:]<>]' then raise exception 'nom'; end if;
  if translate(lower(n),'0134578@$àâäéèêëîïôöùûü .-_','oieastbasaaaeeeeiioouuu') ~ '(encul|salope|putain|nigger|hitler|fuck|bitch|cunt|whore|stronz|pedoph)|^(pute|puta|nazi|negre|hure|troia|mierda|fotze|bite)s?$' then raise exception 'nom'; end if;
  if p_pays is null or p_lang is null or p_pays !~ '^[A-Z]{2}$' or p_lang !~ '^[a-z]{2}$' then raise exception 'pays'; end if;
  if p_rec is null or p_sem is null or p_rec not between 0 and 3000000 or p_sem not between 0 and 3000000 then raise exception 'score'; end if;
  h:=encode(sha256(convert_to(p_cle,'UTF8')),'hex');
  select * into j from public.joueurs where id=p_id for update;
  if not found then
    insert into public.joueurs(id,cle,nom,pays,lang,rec,sem,semaine) values(p_id,h,n,p_pays,p_lang,greatest(p_rec,p_sem),p_sem,w);
  else
    if j.cle<>h then raise exception 'cle'; end if;
    update public.joueurs set nom=n,pays=p_pays,lang=p_lang,rec=greatest(j.rec,p_rec,p_sem),sem=greatest(case when j.semaine=w then j.sem else 0 end,p_sem),semaine=w,maj=now() where id=p_id;
  end if;
  return public.croki_places(p_id);
end$$;

create or replace function public.croki_rangs(p_id uuid,p_pays text,p_semaine boolean) returns json language sql stable security definer set search_path='' as $$
  with w as(select date_trunc('week',now())::date d),
  t as(select x.id,x.nom,x.pays,case when p_semaine then x.sem else x.rec end s from public.joueurs x,w
       where not x.banni and(p_pays is null or x.pays=p_pays)and(not p_semaine or x.semaine=w.d)),
  r as(select *,rank()over(order by s desc) k from t where s>0)
  select json_build_object('total',(select count(*) from r),
    'top',coalesce((select json_agg(json_build_object('k',k,'n',nom,'p',pays,'s',s,'moi',coalesce(id=p_id,false))order by k,nom) from(select * from r order by k,nom limit 50)q),'[]'::json),
    'moi',(select json_build_object('k',k,'n',nom,'p',pays,'s',s) from r where id=p_id))$$;

create or replace function public.croki_partir(p_id uuid,p_cle text) returns boolean language plpgsql security definer set search_path='' as $$
begin delete from public.joueurs where id=p_id and cle=encode(sha256(convert_to(p_cle,'UTF8')),'hex'); return found; end$$;

revoke all on function public.croki_score(uuid,text,text,text,text,integer,integer),public.croki_places(uuid),public.croki_rangs(uuid,text,boolean),public.croki_partir(uuid,text) from public,anon,authenticated;
grant execute on function public.croki_score(uuid,text,text,text,text,integer,integer),public.croki_rangs(uuid,text,boolean),public.croki_partir(uuid,text) to anon;
