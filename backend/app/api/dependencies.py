from app.agent.enrollment_agent import EnrollmentAgent, enrollment_agent
from app.services.session_service import SessionService, session_service


def get_session_service() -> SessionService:
    return session_service


def get_enrollment_agent() -> EnrollmentAgent:
    return enrollment_agent
