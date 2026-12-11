-- 2026-12-11 장면 삽화(창작) 경로와 표기
alter table public.scenes add column if not exists image_path text, add column if not exists image_credit text;
comment on column public.scenes.image_path is '장면 삽화 경로(웹 public 기준). 창작 삽화이며 사료 이미지가 아님';
comment on column public.scenes.image_credit is '삽화 생성 도구·표기';
-- 데이터: SVW-002 S1~S6 → scenes/{scene_id}.webp, 'AI 생성 삽화(Google Flow, Nano Banana) · 창작'
