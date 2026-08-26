from typing import Any, Dict
from app.models.schemas import ProgramInfoOutput
from app.repositories.mock_repository import mock_repository


def get_program_info(program_name: str) -> Dict[str, Any]:
    """
    Retrieve academic program details including duration, tuition, and prerequisites.
    
    Args:
        program_name: Name or discipline of the academic program.
        
    Returns:
        Dictionary containing program name, duration, tuition, and prerequisites.
    """
    data = mock_repository.find_program(program_name)
    if not data:
        available = ", ".join(mock_repository.get_all_program_names())
        return ProgramInfoOutput(
            program_name=program_name,
            duration="Unknown",
            tuition="Unknown",
            prerequisites="Unknown",
            found=False,
            message=f"No program found matching '{program_name}'. Available programs are: {available}."
        ).model_dump()

    return ProgramInfoOutput(
        program_name=data["program_name"],
        duration=data["duration"],
        tuition=data["tuition"],
        prerequisites=data["prerequisites"],
        found=True
    ).model_dump()
