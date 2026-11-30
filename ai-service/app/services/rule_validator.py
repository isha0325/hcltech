"""Non-AI rule-based validation for missing fields and expired dates (Subproblem 3)."""

from __future__ import annotations

from datetime import date, datetime
from typing import Optional

from app.schemas.analysis import RuleValidationRequest, RuleValidationResult

_SUPPORTED_DATE_FORMATS = (
    "%Y-%m-%d",
    "%d/%m/%Y",
    "%d-%m-%Y",
    "%Y/%m/%d",
    "%d %b %Y",
    "%d %B %Y",
)


def parse_flexible_date(raw_value: str) -> Optional[date]:
    """Parse common document date formats deterministically; return None if invalid."""
    cleaned = " ".join((raw_value or "").strip().split())
    if not cleaned:
        return None
    for fmt in _SUPPORTED_DATE_FORMATS:
        try:
            return datetime.strptime(cleaned, fmt).date()
        except ValueError:
            continue
    return None


def validate_document_rules(
    request: RuleValidationRequest,
    today: Optional[date] = None,
) -> RuleValidationResult:
    """
    Validate mandatory checklist fields, date formats, and expiry/age rules without AI.
    """
    ref_date = today or date.today()
    missing_fields: list[str] = []
    invalid_dates: list[str] = []
    issues: list[str] = []
    tips: list[str] = []

    # 1. Check required fields against configured checklist (and ensure non-empty)
    for field_name in request.required_fields:
        value = request.extracted_fields.get(field_name)
        if value is None or not str(value).strip():
            missing_fields.append(field_name)

    if missing_fields:
        readable = ", ".join(missing_fields)
        issues.append(f"Missing or empty mandatory fields: {readable}.")
        tips.append(
            f"Ensure the document clearly shows {readable} and is not obscured or cut off."
        )

    # 2. Validate expiry date format and compare against current date
    is_expired = False
    if request.expiry_date is not None and request.expiry_date.strip():
        parsed_expiry = parse_flexible_date(request.expiry_date)
        if parsed_expiry is None:
            invalid_dates.append("expiry_date")
            issues.append(f"Invalid expiry date format: '{request.expiry_date}'.")
            tips.append("Verify the expiry date is clearly legible in DD/MM/YYYY or YYYY-MM-DD format.")
        elif parsed_expiry < ref_date:
            is_expired = True
            issues.append(f"Document expired on {parsed_expiry.isoformat()}.")
            tips.append("Please upload a currently valid, non-expired document.")

    # 3. Validate issue date format and optional max_age_days
    is_too_old = False
    if request.issue_date is not None and request.issue_date.strip():
        parsed_issue = parse_flexible_date(request.issue_date)
        if parsed_issue is None:
            invalid_dates.append("issue_date")
            issues.append(f"Invalid issue date format: '{request.issue_date}'.")
            tips.append("Verify the issue date is clearly legible in DD/MM/YYYY or YYYY-MM-DD format.")
        elif parsed_issue > ref_date:
            invalid_dates.append("issue_date")
            issues.append(f"Issue date ({parsed_issue.isoformat()}) cannot be in the future.")
            tips.append("Check that the document issue date was read correctly and is not a future date.")
        elif request.max_age_days is not None:
            age_days = (ref_date - parsed_issue).days
            if age_days > request.max_age_days:
                is_too_old = True
                issues.append(
                    f"Document is {age_days} days old, exceeding the maximum allowed {request.max_age_days} days."
                )
                tips.append(
                    f"Please upload a more recent document issued within the last {request.max_age_days} days."
                )

    passed = not (missing_fields or invalid_dates or is_expired or is_too_old)

    return RuleValidationResult(
        passed=passed,
        missing_fields=missing_fields,
        invalid_dates=invalid_dates,
        is_expired=is_expired,
        is_too_old=is_too_old,
        issues=issues,
        improvement_tips=tips,
    )
