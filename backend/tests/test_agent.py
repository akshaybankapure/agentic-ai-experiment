import pytest
from app.agent.enrollment_agent import EnrollmentAgent
from app.services.session_service import SessionService


def test_required_five_turn_conversation():
    session_svc = SessionService()
    agent = EnrollmentAgent(sessions=session_svc)
    session = session_svc.get_or_create_session()
    sid = session.session_id

    # Turn 1: Program inquiry
    res1 = agent.process_message("Hi, what programs do you offer in computer science?", session_id=sid)
    assert res1.session_id == sid
    assert any(t.tool == "get_program_info" for t in res1.trace)
    assert "MS Computer Science" in res1.message
    assert res1.session_state.current_program == "MS Computer Science"

    # Turn 2: Deadline for "that"
    res2 = agent.process_message("What's the application deadline for that?", session_id=sid)
    assert any(t.tool == "get_deadlines" for t in res2.trace)
    assert "January 15, 2027" in res2.message

    # Turn 3: Application status check with ID
    res3 = agent.process_message("I already applied. My ID is APP-1042. What's my status?", session_id=sid)
    assert any(t.tool == "check_application_status" for t in res3.trace)
    assert "Documents Pending" in res3.message
    assert res3.session_state.applicant_id == "APP-1042"

    # Turn 4: Unsupported fee waiver request (no tool call, graceful escalation)
    res4 = agent.process_message("Can I get a fee waiver?", session_id=sid)
    assert len(res4.trace) == 0
    assert "fee-waiver" in res4.message.lower() or "counselor" in res4.message.lower()

    # Turn 5: Document submission query using prior APP-1042 context
    res5 = agent.process_message("What documents do I still need to submit?", session_id=sid)
    assert any(t.tool == "check_application_status" for t in res5.trace)
    assert "transcript" in res5.message.lower()
    # Confirm it did not ask for applicant ID again
    assert "what is your id" not in res5.message.lower()
    assert "provide your applicant id" not in res5.message.lower()
