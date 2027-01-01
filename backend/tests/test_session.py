import pytest
from app.services.session_service import SessionService
from app.tools.application_tools import check_application_status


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


@pytest.fixture
def alex_session():
    """A session in which the record for APP-1042 (Alex Chen) was looked up."""
    svc = SessionService()
    session = svc.get_or_create_session()
    args = {"applicant_id": "APP-1042"}
    svc.update_from_tool_execution(
        session.session_id, "check_application_status", args, check_application_status(**args)
    )
    assert session.applicant_name == "Alex Chen"
    return svc, session


@pytest.mark.parametrize("new_id", ["APP-1001", "APP-9999"])
def test_new_id_in_message_clears_previous_applicant(alex_session, new_id):
    svc, session = alex_session
    svc.add_user_message(session.session_id, f"Now check {new_id}")

    assert session.applicant_id == new_id
    assert session.applicant_name is None
    assert session.application_status is None
    assert session.next_step is None
    assert "check_application_status" not in session.relevant_tool_context
    assert "Alex Chen" not in svc.build_context_prompt(session)


@pytest.mark.parametrize("new_id, name", [("APP-1001", "Sarah Jenkins"), ("APP-9999", None)])
def test_new_id_in_tool_call_replaces_previous_applicant(alex_session, new_id, name):
    svc, session = alex_session
    args = {"applicant_id": new_id}
    result = check_application_status(**args)
    svc.update_from_tool_execution(session.session_id, "check_application_status", args, result)

    assert session.applicant_id == new_id
    assert session.applicant_name == name
    assert session.relevant_tool_context["check_application_status"] == result
    assert "Alex Chen" not in svc.build_context_prompt(session)


@pytest.mark.parametrize("message", ["APP-1042 again", "It is app1042", "What about the MBA?"])
def test_same_or_missing_id_keeps_applicant_details(alex_session, message):
    svc, session = alex_session
    svc.add_user_message(session.session_id, message)

    assert session.applicant_id == "APP-1042"
    assert session.applicant_name == "Alex Chen"
    assert session.next_step is not None


def test_same_id_in_other_case_keeps_applicant_details(alex_session):
    svc, session = alex_session
    svc.update_from_tool_execution(
        session.session_id, "get_deadlines", {"applicant_id": " app-1042 "}, {"found": False}
    )

    assert session.applicant_id == "APP-1042"
    assert session.applicant_name == "Alex Chen"
