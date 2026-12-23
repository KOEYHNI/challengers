-- v204 챌린저스 가이드 서버 DB 상태 (Cloudflare D1)
-- 사용법: npx wrangler d1 execute challengers-state --file=./migrations/0001_character_state.sql --remote
-- (또는 Cloudflare 대시보드 D1 콘솔에 붙여 넣어 실행)
CREATE TABLE IF NOT EXISTS character_state (
  name TEXT PRIMARY KEY,
  json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
