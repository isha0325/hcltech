-- Migration 004: Admin-configurable dynamic verification rules per document category
CREATE TABLE IF NOT EXISTS dynamic_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  required_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
  required_visual_elements JSONB NOT NULL DEFAULT '[]'::jsonb,
  accepted_subtypes JSONB NOT NULL DEFAULT '[]'::jsonb,
  validity_max_age_days INT,
  requires_expiry_date BOOLEAN NOT NULL DEFAULT FALSE,
  min_pages INT NOT NULL DEFAULT 1,
  id_number_regex TEXT,
  quality_thresholds JSONB NOT NULL DEFAULT '{}'::jsonb,
  weights JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  version INT NOT NULL DEFAULT 1,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dynamic_rules_category_active
  ON dynamic_rules (category, is_active);
