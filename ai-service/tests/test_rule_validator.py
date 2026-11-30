"""Unit tests for non-AI rule-based missing-field and expiry validation (Subproblem 3)."""

from __future__ import annotations

from datetime import date
from fastapi.testclient import TestClient

from app.main import app
from app.schemas.analysis import RuleValidationRequest
from app.services.rule_validator import validate_document_rules

client = TestClient(app)


def test_rule_validator_flags_missing_and_empty_fields() -> None:
    req = RuleValidationRequest(
        required_fields=["name", "dob", "pan_number"],
        extracted_fields={"name": "Aanshikesh Rawat", "dob": "   ", "pan_number": None},
    )
    res = validate_document_rules(req, today=date(2026, 11, 30))
    assert res.passed is False
    assert res.missing_fields == ["dob", "pan_number"]
    assert len(res.issues) == 1


def test_rule_validator_flags_expired_document() -> None:
    req = RuleValidationRequest(
        required_fields=["passport_number"],
        extracted_fields={"passport_number": "Z1234567"},
        expiry_date="15/01/2025",
    )
    res = validate_document_rules(req, today=date(2026, 11, 30))
    assert res.passed is False
    assert res.is_expired is True


def test_rule_validator_flags_old_issue_date() -> None:
    req = RuleValidationRequest(
        required_fields=["authority_name"],
        extracted_fields={"authority_name": "Tehsildar"},
        issue_date="2025-01-01",
        max_age_days=365,
    )
    res = validate_document_rules(req, today=date(2026, 11, 30))
    assert res.passed is False
    assert res.is_too_old is True


def test_rule_validator_passes_valid_document() -> None:
    req = RuleValidationRequest(
        required_fields=["name", "pan_number"],
        extracted_fields={"name": "Isha Khandelwal", "pan_number": "ABCDE1234F"},
        issue_date="01/10/2026",
        expiry_date="2030-12-31",
        max_age_days=365,
    )
    res = validate_document_rules(req, today=date(2026, 11, 30))
    assert res.passed is True
    assert res.issues == []


def test_validate_rules_endpoint() -> None:
    resp = client.post(
        "/api/v1/validate-rules",
        json={
            "required_fields": ["name", "dob"],
            "extracted_fields": {"name": "Harsh Vardhan", "dob": ""},
            "expiry_date": "invalid-date",
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["passed"] is False
    assert body["missing_fields"] == ["dob"]
    assert body["invalid_dates"] == ["expiry_date"]
