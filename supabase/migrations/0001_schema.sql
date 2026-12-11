-- 전주 이야기 박물관: 3계층 스키마
-- Layer 1 역사적 사실 / Layer 2 서사적 소재 / Layer 3 창작 콘텐츠 + 검증 상태

-- 공통: 검증 상태 값
create type public.research_status as enum ('ai_candidate','in_review','confirmed','disputed','rejected');
create type public.info_label as enum ('HF','HI','CR','FC','FD','FS','UV','NOTICE');

-- ============ Layer 1 ============
create table public.articles (
  article_id text primary key,
  annals_name text not null,
  king_name text,
  record_type text,
  volume text,
  reign_year text,
  date_original text,
  title_ko text,
  original_text text not null,
  text_chars int,
  source_url text not null,
  license text not null default '공공누리 제1유형(출처표시)',
  attribution text not null default '국사편찬위원회 조선왕조실록 원문(공공데이터포털)'
);

create table public.keywords (
  keyword_id text primary key,
  term text not null,
  term_kind text,
  note text
);

create table public.article_keyword_matches (
  article_id text references public.articles on delete cascade,
  keyword_id text references public.keywords,
  matched_field text,
  primary key (article_id, keyword_id, matched_field)
);

create table public.relevance_categories (
  code text primary key,           -- R1..R5
  name_ko text not null,
  definition text,
  decision_rule text
);

create table public.heritage_types (
  type_id text primary key,        -- HT01..HT13
  name_ko text not null,
  definition text
);

-- AI 1차 선별(지역 관련성)
create table public.screenings (
  screening_id bigint primary key,
  article_id text not null references public.articles on delete cascade,
  relevance_code text references public.relevance_categories,
  relevance_reason text,
  boundary_note text,
  evidence_type text,
  entity_type text,
  actual_referent text,
  mismatch_type text,
  prompt_version text,
  analysis_run text,
  research_status public.research_status not null default 'ai_candidate'
);
create index on public.screenings (article_id);
create index on public.screenings (relevance_code);

create table public.screening_quotes (
  id bigint primary key,
  screening_id bigint not null references public.screenings on delete cascade,
  quote_text text not null,
  supports text,
  evidence_type text,
  verified_in_original boolean,
  normalization_used boolean
);

-- 사건(사실 후보)
create table public.events (
  event_id text primary key,
  title_ko text not null,
  summary_ko text,
  occurred_text_original text,
  primary_type_id text references public.heritage_types,
  origin text,                      -- 어디서 만들어졌는지 (detail_v2, story_fact_skeleton 등)
  version int not null default 1,
  research_status public.research_status not null default 'ai_candidate'
);

create table public.event_sources (
  id bigserial primary key,
  event_id text not null references public.events on delete cascade,
  article_id text not null references public.articles,
  role text,                         -- primary / parallel / context
  record_date_original text,
  evidence_type text,
  quote_text text,
  quote_verified boolean,
  note text
);
create index on public.event_sources (event_id);
create index on public.event_sources (article_id);

-- ============ Layer 2 ============
create table public.story_sources (
  source_id text primary key,       -- SVS-001 ...
  parent_source_id text references public.story_sources,
  title text not null,
  one_line text,
  period text,
  historical_summary text,
  core_conflict text,
  conflict_codes text[],
  genre_candidates text[],
  mood text[],
  universal_themes text[],
  local_culture_codes text[],
  creative_zones jsonb,
  no_go_zones jsonb,
  narrative_questions jsonb,
  unverified jsonb,
  places jsonb,
  persons jsonb,
  media_expansion jsonb,
  rights jsonb,
  verification_note text,
  research_status public.research_status not null default 'ai_candidate',
  raw jsonb
);

create table public.source_events (
  source_id text references public.story_sources on delete cascade,
  event_id text references public.events on delete cascade,
  seq int,
  primary key (source_id, event_id)
);

create table public.source_articles (
  source_id text references public.story_sources on delete cascade,
  article_id text references public.articles,
  role text,
  seq int,
  primary key (source_id, article_id)
);

-- ============ Layer 3 ============
create table public.works (
  work_id text primary key,         -- SVW-002 ...
  source_id text references public.story_sources,
  title text not null,
  version text,
  content_status text,
  genre text,
  target_length text,
  disclaimer text,
  base_map_id text,
  presentation_rules jsonb,
  creative_elements jsonb,
  guardrail_checks jsonb,
  raw jsonb
);

create table public.work_sources (    -- 작품이 쓰는 보조 소재(다대다)
  work_id text references public.works on delete cascade,
  source_id text references public.story_sources,
  role text,
  primary key (work_id, source_id)
);

create table public.characters (
  work_id text references public.works on delete cascade,
  char_id text,
  name text not null,
  char_type text,                   -- narrator / fictional / historical
  label public.info_label,
  profile text,
  voice_id text,                    -- ElevenLabs 목소리 ID
  primary key (work_id, char_id)
);

create table public.scenes (
  work_id text references public.works on delete cascade,
  scene_id text,
  seq int not null,
  title text,
  time_label text,
  place_id text,
  camera jsonb,
  highlight_place_ids text[],
  sound jsonb,
  illustration_brief text,
  audio_path text,
  duration_sec numeric,
  primary key (work_id, scene_id)
);

create table public.segments (
  seg_id text primary key,
  work_id text not null,
  scene_id text not null,
  seq int not null,
  seg_type text,                    -- narration / dialogue / notice
  speaker text,
  label public.info_label not null,
  text text not null,
  consistent_with jsonb,
  audio_path text,
  start_sec numeric,
  end_sec numeric,
  foreign key (work_id, scene_id) references public.scenes on delete cascade
);
create index on public.segments (work_id, scene_id, seq);

create table public.segment_evidence (
  id bigserial primary key,
  seg_id text not null references public.segments on delete cascade,
  article_id text references public.articles,
  event_id text references public.events,
  quote_text text,
  quote_verified boolean
);

create table public.history_cards (
  card_id text,
  work_id text references public.works on delete cascade,
  seq int,
  title text,
  label public.info_label,
  text text,
  used_in text[],
  primary key (work_id, card_id)
);

create table public.card_evidence (
  id bigserial primary key,
  work_id text,
  card_id text,
  article_id text references public.articles,
  quote_text text,
  quote_verified boolean,
  foreign key (work_id, card_id) references public.history_cards on delete cascade
);

-- 근거 버전 스냅샷 (작품 제작 당시 근거 보존)
create table public.evidence_snapshots (
  id bigserial primary key,
  work_id text references public.works on delete cascade,
  event_id text references public.events,
  event_version int,
  article_id text references public.articles,
  quote_sha256 text,
  captured_at timestamptz not null default now()
);

-- ============ 지도 ============
create table public.maps (
  map_id text primary key,
  title_ko text not null,
  title_hanja text,
  holder text,
  accession text,
  date_text text,
  license text not null,
  source_url text,
  attribution text not null,
  width int,
  height int,
  dzi_path text,
  anachronism_note text
);

create table public.places (
  place_id text primary key,
  map_id text references public.maps,
  name_ko text,
  name_hanja text,
  kind text,
  image_x numeric,                 -- 고지도 이미지 좌표(없으면 표시하지 않음)
  image_y numeric,
  modern_lat numeric,
  modern_lon numeric,
  location_status text,            -- confirmed / approximate / unknown
  note text
);

-- ============ 검토 ============
create table public.admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

create table public.review_log (
  id bigserial primary key,
  entity_type text not null,       -- screening / event / story_source / work
  entity_id text not null,
  from_status public.research_status,
  to_status public.research_status not null,
  note text,
  reviewer uuid references auth.users,
  created_at timestamptz not null default now()
);
create index on public.review_log (entity_type, entity_id);
