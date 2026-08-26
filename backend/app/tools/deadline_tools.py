from typing import Any, Dict
from app.models.schemas import DeadlinesOutput
from app.repositories.mock_repository import mock_repository


def get_deadlines(program_name: str) -> Dict[str, Any]:
    """
    Retrieve application deadlines, document submission deadlines, and decision dates for a program.
    
    Args:
        program_name: Name or discipline of the academic program.
        
    Returns:
        Dictionary containing program name, application deadline, document submission deadline, and decision notification date.
    """
    data = mock_repository.find_program(program_name)
    if not data:
        available = ", ".join(mock_repository.get_all_program_names())
        return DeadlinesOutput(
            program_name=program_name,
            application_deadline="Unknown",
            document_submission_deadline="Unknown",
            decision_notification_date="Unknown",
            found=False,
            message=f"No deadline information found for program '{program_name}'. Available programs are: {available}."
        ).model_dump()

    return DeadlinesOutput(
        program_name=data["program_name"],
        application_deadline=data["application_deadline"],
        document_submission_deadline=data["document_submission_deadline"],
        decision_notification_date=data["decision_notification_date"],
        found=True
    ).model_dump()
