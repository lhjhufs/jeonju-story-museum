-- 2026-12-11 역사극장 문장별 지도 연출표
alter table public.works add column if not exists map_cues jsonb;
comment on column public.works.map_cues is '역사극장 문장별 지도 연출표(카메라·핀·경로·말풍선). 원본: platform/etl/cues/{work_id}.json';
-- 데이터: update works set map_cues = <etl/cues/SVW-002.json> where work_id='SVW-002';
