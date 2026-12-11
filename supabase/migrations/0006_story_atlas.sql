-- 2026-12-11 이야기 지도(첫 화면)용 위치·연도·대표 인용
alter table public.story_sources add column if not exists atlas jsonb;
comment on column public.story_sources.atlas is '이야기 지도용 연도·시대·장소(근거 수준)·대표 인용. 원본: platform/etl/atlas/stories.json';
