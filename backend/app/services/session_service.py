import re
import uuid
from typing import Any, Dict, Optional
from app.models.session import MessageRecord, SessionData


class SessionService:
    """
    In-memory session service maintaining structured multi-turn conversation context.
    Designed with a clean interface so it can be swapped with Redis or a persistent store.
    """

    def __init__(self) -> None:
        self._sessions: Dict[str, SessionData] = {}

    def get_or_create_session(self, session_id: Optional[str] = None) -> SessionData:
        if session_id and session_id in self._sessions:
            session = self._sessions[session_id]
            session.update_timestamp()
            return session

        new_id = session_id if session_id else str(uuid.uuid4())
        session = SessionData(session_id=new_id)
        self._sessions[new_id] = session
        return session

    def get_session(self, session_id: str) -> Optional[SessionData]:
        return self._sessions.get(session_id)

    def delete_session(self, session_id: str) -> bool:
        if session_id in self._sessions:
            del self._sessions[session_id]
            return True
        return False

    def add_user_message(self, session_id: str, message: str) -> None:
        session = self.get_or_create_session(session_id)
        session.history.append(MessageRecord(role="user", content=message))
        self._extract_entities_from_message(session, message)
        session.update_timestamp()

    def add_assistant_message(self, session_id: str, message: str) -> None:
        session = self.get_or_create_session(session_id)
        session.history.append(MessageRecord(role="assistant", content=message))
        session.update_timestamp()

    def update_from_tool_execution(
        self,
        session_id: str,
        tool_name: str,
        arguments: Dict[str, Any],
        result: Dict[str, Any]
    ) -> None:
        session = self.get_or_create_session(session_id)
        # Set the ID first, so a new applicant starts without the previous one's details
        if arguments.get("applicant_id"):
            self._set_applicant_id(session, arguments["applicant_id"])

        session.last_tool = tool_name
        session.relevant_tool_context[tool_name] = result

        # Update program context
        if "program_name" in result and result.get("found", True):
            session.current_program = result["program_name"]
        elif "program_applied" in result and result.get("found", True):
            session.current_program = result["program_applied"]
        elif "program_name" in arguments:
            session.current_program = arguments["program_name"]

        # Update applicant context
        if "applicant_name" in result and result.get("found", True):
            session.applicant_name = result["applicant_name"]
        if "status" in result and result.get("found", True):
            session.application_status = result["status"]
        if "next_step" in result and result.get("found", True):
            session.next_step = result["next_step"]

        session.update_timestamp()

    def build_context_prompt(self, session: SessionData) -> str:
        """
        Builds a concise summary of current session memory to inject into model context.
        """
        parts = []
        if session.current_program:
            parts.append(f"Current Program Discussed: {session.current_program}")
        if session.applicant_id:
            parts.append(f"Known Applicant ID: {session.applicant_id}")
        if session.applicant_name:
            parts.append(f"Applicant Name: {session.applicant_name}")
        if session.application_status:
            parts.append(f"Application Status: {session.application_status}")
        if session.next_step:
            parts.append(f"Application Next Step: {session.next_step}")
        if session.last_tool:
            parts.append(f"Last Tool Invoked: {session.last_tool}")

        if not parts:
            return "No prior context established in this session."
        return "\n".join(parts)

    def _set_applicant_id(self, session: SessionData, applicant_id: str) -> None:
        """Store the applicant ID and forget the previous applicant's details if it changed."""
        new_id = applicant_id.strip().upper()
        if new_id != session.applicant_id:
            session.applicant_name = None
            session.application_status = None
            session.next_step = None
            session.relevant_tool_context.pop("check_application_status", None)
        session.applicant_id = new_id

    def _extract_entities_from_message(self, session: SessionData, message: str) -> None:
        # Check for applicant ID pattern like APP-1042 or APP1042
        match = re.search(r"\b(APP[-_]?\d{4})\b", message, re.IGNORECASE)
        if match:
            raw_id = match.group(1).upper()
            if "-" not in raw_id and "_" not in raw_id:
                raw_id = f"APP-{raw_id[3:]}"
            self._set_applicant_id(session, raw_id.replace("_", "-"))


session_service = SessionService()
