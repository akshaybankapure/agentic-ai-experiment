from typing import Any, Dict
from app.models.schemas import ApplicationStatusOutput
from app.repositories.mock_repository import mock_repository


def check_application_status(applicant_id: str) -> Dict[str, Any]:
    """
    Look up the admission application status and required next steps for an applicant.
    
    Args:
        applicant_id: The unique applicant ID code (e.g., APP-1042).
        
    Returns:
        Dictionary containing applicant name, program applied to, status, and next steps.
    """
    data = mock_repository.get_applicant(applicant_id)
    if not data:
        return ApplicationStatusOutput(
            applicant_name="Unknown",
            program_applied="Unknown",
            status="Not Found",
            next_step="Please verify your applicant ID or contact the admissions office directly.",
            found=False,
            message=f"No application record found for applicant ID '{applicant_id}'."
        ).model_dump()

    return ApplicationStatusOutput(
        applicant_name=data["applicant_name"],
        program_applied=data["program_applied"],
        status=data["status"],
        next_step=data["next_step"],
        found=True
    ).model_dump()
