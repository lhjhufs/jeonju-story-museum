-- 접근 정책: 공개 읽기, 관리자 쓰기
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

do $$
declare t text;
begin
  foreach t in array array['articles','keywords','article_keyword_matches','relevance_categories','heritage_types',
    'screenings','screening_quotes','events','event_sources','story_sources','source_events','source_articles',
    'works','work_sources','characters','scenes','segments','segment_evidence','history_cards','card_evidence',
    'evidence_snapshots','maps','places']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "admin write" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

alter table public.admins enable row level security;
create policy "admin self read" on public.admins for select to authenticated using (user_id = auth.uid());

alter table public.review_log enable row level security;
create policy "public read" on public.review_log for select to anon, authenticated using (true);
create policy "admin insert" on public.review_log for insert to authenticated with check (public.is_admin());

-- 검토 상태 변경 함수(상태 변경과 이력 기록을 한 번에)
create or replace function public.set_research_status(p_entity text, p_id text, p_to public.research_status, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_from public.research_status;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if p_entity = 'screening' then
    select research_status into v_from from screenings where screening_id = p_id::bigint;
    update screenings set research_status = p_to where screening_id = p_id::bigint;
  elsif p_entity = 'event' then
    select research_status into v_from from events where event_id = p_id;
    update events set research_status = p_to where event_id = p_id;
  elsif p_entity = 'story_source' then
    select research_status into v_from from story_sources where source_id = p_id;
    update story_sources set research_status = p_to where source_id = p_id;
  else raise exception 'unknown entity %', p_entity; end if;
  insert into review_log(entity_type, entity_id, from_status, to_status, note, reviewer)
  values (p_entity, p_id, v_from, p_to, p_note, auth.uid());
end $$;
revoke all on function public.set_research_status from public, anon;
grant execute on function public.set_research_status to authenticated;
