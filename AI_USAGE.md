# 생성형 AI 사용 기록

한국콘텐츠학회 투고규정 제6조 ⑫항, 연구윤리규정 제14조 ③항에 따른 공개용 기록.

| 날짜 | 도구 | 용도 | 산출물 | 사람의 검토 |
|---|---|---|---|---|
| 2026-12-11 | Claude (Anthropic) | 플랫폼 설계 정리, CLAUDE.md 갱신, 스키마·이관 스크립트·웹 앱 코드 작성 보조 | `CLAUDE.md`, `platform/` | 연구자 검토 예정 |
| 2026-12-11 | Claude (Anthropic) | 3계층 스키마·접근 정책, 이관 스크립트(build_seed.py, load_rest.py), React 웹 앱(홈·스토리 저장고·사료 기록관·역사극장·검토·소개) 작성 | `platform/supabase`, `platform/etl`, `platform/web` | 화면 캡처로 동작 확인, 연구자 검토 예정 |
| 2026-12-11 | ElevenLabs TTS (eleven_multilingual_v2) | SVW-002 「왕의 얼굴과 한 줌의 쌀」 38개 문장 음성 생성(효과음 1개 제외). 내레이터 Park Hyun-mi, 순덕 Bomisori, 개동 Chris, 최 영감 Namchun, 분녀 Haemi, 박 서방 Gauli, 젊은 군졸 Krys. 목소리는 연구자가 샘플을 듣고 선택. 스크립트 `audio/gen_svw002.py`, 기록 `web/public/audio/SVW-002/manifest.json` | 대사 원문은 수정하지 않음. 화면에 'ElevenLabs로 생성' 표기 |
| 2026-12-11 | Google Flow (Nano Banana 3) + Claude(프롬프트 작성) | SVW-002 장면 삽화 6장(S1~S6). Claude가 장면별 삽화 설명을 바탕으로 프롬프트 작성(`images/flow_prompts_SVW-002.md`), 연구자가 Google Flow에서 직접 생성·선택. 원본은 `images/originals/SVW-002/`, 웹용 1600px WebP는 `web/public/scenes/` | 창작 삽화(CR). 화면에 'AI 생성 삽화(Google Flow, Nano Banana) · 창작 / 사료 이미지가 아닙니다' 표기. 고증 단순화(뒷모습·풍경 위주) |

이전 단계의 사료 분석(지역 관련성 선별·상세 추출)에 쓰인 AI 사용 내역은 `../research/data_collection_report.md`와 `../evidence/execution_environment_stage6.json`에 기록되어 있다.

---

본 문서는 작성자의 검토 의견을 토대로 생성형 AI(Claude, Anthropic, 2026)의 도움을 받아 작성되었으며, 내용에 대한 최종 책임은 작성자에게 있습니다.
