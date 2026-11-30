-- Migration 005: Cross-document consistency checks and admin manual review audit trail
CREATE TABLE IF NOT EXISTS consistency_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID UNIQUE NOT NULL REFERENCES onboarding_sessions(id) ON DELETE CASCADE,
  is_consistent BOOLEAN NOT NULL,
  compared_document_count INT NOT NULL DEFAULT 0,
  mismatches JSONB NOT NULL DEFAULT '[]'::jsonb,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS manual_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  reviewer_id TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('approve', 'reject', 'request_reupload')),
  reason TEXT NOT NULL,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_manual_reviews_document_id ON manual_reviews (document_id);
