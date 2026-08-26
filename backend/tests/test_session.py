import pytest
from app.services.session_service import SessionService


def test_session_creation_and_retrieval():
    svc = SessionService()
    session = svc.get_or_create_session()
    assert session.session_id is not None
    retrieved = svc.get_session(session.session_id)
    assert retrieved is not None
    assert retrieved.session_id == session.session_id


def test_entity_extraction_applicant_id():
    svc = SessionService()
    session = svc.get_or_create_session()
    svc.add_user_message(session.session_id, "Hello, my applicant ID is APP-1042.")
    
    updated = svc.get_session(session.session_id)
    assert updated.applicant_id == "APP-1042"


def test_session_tool_state_update():
    svc = SessionService()
    session = svc.get_or_create_session()
    
    svc.update_from_tool_execution(
        session_id=session.session_id,
        tool_name="get_program_info",
        arguments={"program_name": "MS Computer Science"},
        result={
            "program_name": "MS Computer Science",
            "duration": "2 years",
            "tuition": "$42,000",
            "prerequisites": "BS in CS",
            "found": True
        }
    )
    
    updated = svc.get_session(session.session_id)
    assert updated.current_program == "MS Computer Science"
    assert updated.last_tool == "get_program_info"


def test_session_deletion():
    svc = SessionService()
    session = svc.get_or_create_session()
    assert svc.delete_session(session.session_id) is True
    assert svc.get_session(session.session_id) is None
