-- Migration 003: Per-document verification results and readiness scores
CREATE TABLE IF NOT EXISTS verification_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES onboarding_sessions(id) ON DELETE CASCADE,
  readiness_score INT NOT NULL CHECK (readiness_score >= 0 AND readiness_score <= 100),
  status TEXT NOT NULL CHECK (status IN ('accepted', 'review', 'rejected')),
  checks JSONB NOT NULL,
  extracted_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  cv_ocr_summary JSONB NOT NULL,
  gemini_analysis JSONB,
  correction_guidance JSONB NOT NULL,
  rule_version_used INT NOT NULL DEFAULT 1,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_verification_results_document_id ON verification_results (document_id);
CREATE INDEX IF NOT EXISTS idx_verification_results_session_id ON verification_results (session_id);
CREATE INDEX IF NOT EXISTS idx_verification_results_status ON verification_results (status);
