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


@pytest.fixture
def offline_agent(monkeypatch):
    """Agent that always uses the rule-based fallback, even if an API key is configured."""
    agent = EnrollmentAgent(sessions=SessionService())

    def unavailable(**kwargs):
        raise RuntimeError("Gemini is unavailable")

    monkeypatch.setattr(agent, "_run_gemini_agent_loop", unavailable)
    return agent


@pytest.mark.parametrize("message", [
    "What is my status?",
    "Can you check my application status?",
    "I already applied. What happens next?",
    "My ID is APP-12, what is my status?",
])
def test_status_without_valid_id_asks_for_it(offline_agent, message):
    res = offline_agent.process_message(message)

    assert res.trace == []
    assert "applicant ID" in res.message
    assert res.session_state.applicant_id is None
    assert res.session_state.applicant_name is None
    assert res.session_state.application_status is None


@pytest.mark.parametrize("reply", ["APP-1042", "app1042", "It is APP_1042"])
def test_status_is_returned_once_id_is_given(offline_agent, reply):
    first = offline_agent.process_message("What is my status?")
    res = offline_agent.process_message(reply, session_id=first.session_id)

    assert [t.arguments for t in res.trace] == [{"applicant_id": "APP-1042"}]
    assert "Documents Pending" in res.message


def test_status_for_unknown_id_is_not_found(offline_agent):
    res = offline_agent.process_message("My ID is APP-9999. What is my status?")

    assert "No application record found" in res.message
    assert res.session_state.applicant_name is None


@pytest.mark.parametrize("message, program, expected", [
    ("What is the deadline for the MBA?", "MBA", "December 1, 2026"),
    ("When is the data science application due?", "MS Data Science", "February 15, 2027"),
    ("What is the deadline for MSDS?", "MS Data Science", "February 15, 2027"),
    ("How much does the business program cost?", "MBA", "$54,000"),
    ("What is the tuition for MBAs?", "MBA", "$54,000"),
    ("What is the tuition for data science?", "MS Data Science", "$38,500"),
])
def test_program_named_in_message_is_used(offline_agent, message, program, expected):
    first = offline_agent.process_message("Tell me about computer science")
    res = offline_agent.process_message(message, session_id=first.session_id)

    assert [t.arguments for t in res.trace] == [{"program_name": program}]
    assert expected in res.message
    assert res.session_state.current_program == program


@pytest.mark.parametrize("message, expected", [
    ("What is the tuition cost?", "$54,000"),
    ("What is the duration?", "48 credits"),
    ("What is the deadline?", "December 1, 2026"),
])
def test_follow_up_uses_program_under_discussion(offline_agent, message, expected):
    first = offline_agent.process_message("Tell me about the MBA")
    res = offline_agent.process_message(message, session_id=first.session_id)

    assert [t.arguments for t in res.trace] == [{"program_name": "MBA"}]
    assert expected in res.message


def test_default_program_when_none_is_known(offline_agent):
    res = offline_agent.process_message("What is the deadline?")

    assert "MS Computer Science" in res.message
