# 전주 이야기 박물관 (Jeonju Story Museum) — 플랫폼

「생성형 AI 기반 지역 역사문화 원천스토리 창작 지원 플랫폼」의 구현 코드.

- `etl/` : 기존 연구 DB(`../database/*.db`)와 소재·작품 JSON(`../story_vault/`)을 읽어 3계층 데이터를 만드는 Python 스크립트. 원본은 읽기만 한다.
- `supabase/` : PostgreSQL 스키마(마이그레이션)와 접근 정책
- `web/` : React + TypeScript (Vite) 웹 앱
- `AI_USAGE.md` : 생성형 AI 사용 기록(논문 공개용)

규칙은 상위 폴더의 `CLAUDE.md`를 따른다.

---

본 문서는 작성자의 검토 의견을 토대로 생성형 AI(Claude, Anthropic, 2026)의 도움을 받아 작성되었으며, 내용에 대한 최종 책임은 작성자에게 있습니다.
