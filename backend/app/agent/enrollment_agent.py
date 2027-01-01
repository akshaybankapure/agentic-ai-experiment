import logging
import re
from typing import Any, Dict, List, Optional
from app.agent.gemini_client import gemini_client
from app.agent.prompts import build_system_prompt
from app.models.schemas import ChatResponse, SessionStateResponse, ToolTrace
from app.repositories.mock_repository import mock_repository
from app.services.session_service import session_service
from app.tools.registry import tool_registry

logger = logging.getLogger(__name__)


class EnrollmentAgent:
    """
    Core agent orchestrating session retrieval, context resolution,
    Gemini native tool decision loop, tool execution, and session state persistence.
    """

    def __init__(self, client=None, registry=None, sessions=None) -> None:
        self.client = client or gemini_client
        self.registry = registry or tool_registry
        self.sessions = sessions or session_service

    def process_message(self, user_message: str, session_id: Optional[str] = None) -> ChatResponse:
        session = self.sessions.get_or_create_session(session_id)
        current_session_id = session.session_id

        # Record user turn
        self.sessions.add_user_message(current_session_id, user_message)

        # Build context-aware system instruction
        context_str = self.sessions.build_context_prompt(session)
        system_prompt = build_system_prompt(context_str)

        tool_declarations = self.registry.get_tool_declarations()
        traces: List[ToolTrace] = []

        try:
            final_text, tool_traces = self._run_gemini_agent_loop(
                user_message=user_message,
                session=session,
                system_prompt=system_prompt,
                tool_declarations=tool_declarations
            )
            traces.extend(tool_traces)
        except Exception as e:
            logger.warning(f"Gemini agent loop encountered an error or unconfigured API: {e}. Executing deterministic fallback.")
            final_text, fallback_traces = self._deterministic_fallback_loop(
                user_message=user_message,
                session=session
            )
            traces.extend(fallback_traces)

        # Save assistant message
        self.sessions.add_assistant_message(current_session_id, final_text)

        # Refresh session object for current snapshot
        updated_session = self.sessions.get_session(current_session_id) or session

        session_state = SessionStateResponse(
            session_id=current_session_id,
            applicant_id=updated_session.applicant_id,
            current_program=updated_session.current_program,
            applicant_name=updated_session.applicant_name,
            application_status=updated_session.application_status,
            next_step=updated_session.next_step,
            last_tool=updated_session.last_tool
        )

        return ChatResponse(
            session_id=current_session_id,
            message=final_text,
            trace=traces,
            session_state=session_state
        )

    def _run_gemini_agent_loop(
        self,
        user_message: str,
        session: Any,
        system_prompt: str,
        tool_declarations: List[Dict[str, Any]]
    ) -> tuple[str, List[ToolTrace]]:
        from google.genai import types

        traces: List[ToolTrace] = []

        # Build contents from recent message history
        contents: List[Any] = []
        for msg in session.history[-6:]:
            role = "user" if msg.role == "user" else "model"
            contents.append(types.Content(
                role=role,
                parts=[types.Part.from_text(text=msg.content)]
            ))

        max_iterations = 5
        iteration = 0
        final_text = ""

        while iteration < max_iterations:
            iteration += 1
            response = self.client.generate_with_tools(
                contents=contents,
                system_instruction=system_prompt,
                tool_declarations=tool_declarations
            )

            candidate = response.candidates[0] if response.candidates else None
            if not candidate or not candidate.content:
                break

            function_calls = response.function_calls

            # If no function calls, extract text and complete
            if not function_calls:
                final_text = response.text or ""
                break

            # Append model turn with function calls to contents
            contents.append(candidate.content)

            # Process function calls
            function_response_parts = []
            for call in function_calls:
                tool_name = call.name
                arguments = dict(call.args) if call.args else {}

                # Context resolution if parameters are vague or missing
                arguments = self._resolve_arguments_from_context(tool_name, arguments, session)

                tool_result = self.registry.execute(tool_name, arguments)
                traces.append(ToolTrace(
                    tool=tool_name,
                    arguments=arguments,
                    result=tool_result
                ))

                self.sessions.update_from_tool_execution(
                    session.session_id,
                    tool_name,
                    arguments,
                    tool_result
                )

                function_response_parts.append(
                    types.Part.from_function_response(
                        name=tool_name,
                        response={"result": tool_result}
                    )
                )

            # Send tool execution results back to model
            contents.append(types.Content(
                role="user",
                parts=function_response_parts
            ))

        if not final_text:
            final_text = response.text if hasattr(response, "text") and response.text else "I have processed your request based on university records."

        return final_text, traces

    def _resolve_arguments_from_context(
        self,
        tool_name: str,
        arguments: Dict[str, Any],
        session: Any
    ) -> Dict[str, Any]:
        args = dict(arguments)
        if tool_name in ["get_program_info", "get_deadlines"]:
            prog = args.get("program_name", "")
            if not prog or prog.lower() in ["that", "it", "this", "the program", "the course"]:
                if session.current_program:
                    args["program_name"] = session.current_program

        elif tool_name == "check_application_status":
            app_id = args.get("applicant_id", "")
            if not app_id or app_id.lower() in ["that", "it", "my id", "mine"]:
                if session.applicant_id:
                    args["applicant_id"] = session.applicant_id
        return args

    def _resolve_program_name(self, user_message: str, session: Any) -> str:
        """Pick the program named in the message, then the one under discussion, then a default."""
        named = mock_repository.find_program(user_message)
        if named:
            return named["program_name"]
        msg_lower = user_message.lower()
        if "mba" in msg_lower or "business" in msg_lower:
            return "MBA"
        return session.current_program or "MS Computer Science"

    def _deterministic_fallback_loop(
        self,
        user_message: str,
        session: Any
    ) -> tuple[str, List[ToolTrace]]:
        """
        Deterministic rule-based agent emulator used for offline unit testing
        and local environments without a live GEMINI_API_KEY.
        """
        msg_lower = user_message.lower().strip()
        traces: List[ToolTrace] = []

        # Fee waiver or unsupported question check
        if "fee waiver" in msg_lower or "waive fee" in msg_lower or "application fee waiver" in msg_lower:
            return (
                "I do not have access to fee-waiver eligibility information. I recommend speaking with an enrollment counselor. Would you like me to connect you?",
                traces
            )

        # Check for applicant status request
        mentions_applicant_id = "app-" in msg_lower or re.search(r"\bapp_?\d", msg_lower)
        if mentions_applicant_id or "application status" in msg_lower or "my status" in msg_lower or "already applied" in msg_lower:
            # Never guess an ID, because the record belongs to a specific person
            if not session.applicant_id:
                return (
                    "I can check that for you. Please share your applicant ID, which is APP- followed by four digits.",
                    traces
                )

            args = {"applicant_id": session.applicant_id}
            result = self.registry.execute("check_application_status", args)
            traces.append(ToolTrace(tool="check_application_status", arguments=args, result=result))
            self.sessions.update_from_tool_execution(session.session_id, "check_application_status", args, result)

            if result.get("found", True):
                return (
                    f"Hello {result['applicant_name']}. Your application for the {result['program_applied']} program is currently {result['status']}. Next step: {result['next_step']}",
                    traces
                )
            else:
                return (result.get("message", "Application record not found."), traces)

        # Check for missing document question (Turn 5 behavior)
        if ("document" in msg_lower or "submit" in msg_lower or "transcript" in msg_lower) and session.applicant_id:
            args = {"applicant_id": session.applicant_id}
            result = self.registry.execute("check_application_status", args)
            traces.append(ToolTrace(tool="check_application_status", arguments=args, result=result))
            self.sessions.update_from_tool_execution(session.session_id, "check_application_status", args, result)

            return (
                f"Based on your application record ({session.applicant_id}), you still need to complete the following: {result['next_step']}",
                traces
            )

        # Check for deadline query (Turn 2 behavior)
        if "deadline" in msg_lower or "when do i need to" in msg_lower or "when will i hear" in msg_lower or "due" in msg_lower:
            args = {"program_name": self._resolve_program_name(user_message, session)}
            result = self.registry.execute("get_deadlines", args)
            traces.append(ToolTrace(tool="get_deadlines", arguments=args, result=result))
            self.sessions.update_from_tool_execution(session.session_id, "get_deadlines", args, result)

            if result.get("found", True):
                return (
                    f"The application deadline for {result['program_name']} is {result['application_deadline']}. The document submission deadline is {result['document_submission_deadline']}, and decision notifications are released by {result['decision_notification_date']}.",
                    traces
                )
            else:
                return (result.get("message", "Deadline information not found."), traces)

        # Check for program info query (Turn 1 behavior)
        if "program" in msg_lower or "computer science" in msg_lower or "data science" in msg_lower or "mba" in msg_lower or "cost" in msg_lower or "tuition" in msg_lower or "duration" in msg_lower:
            args = {"program_name": self._resolve_program_name(user_message, session)}
            result = self.registry.execute("get_program_info", args)
            traces.append(ToolTrace(tool="get_program_info", arguments=args, result=result))
            self.sessions.update_from_tool_execution(session.session_id, "get_program_info", args, result)

            if result.get("found", True):
                return (
                    f"We offer the {result['program_name']} program. Duration is {result['duration']}, with an estimated tuition of {result['tuition']}. Prerequisites: {result['prerequisites']}",
                    traces
                )
            else:
                return (result.get("message", "Program information not found."), traces)

        # Default greeting / general inquiry
        return (
            "Hello! I am the university Student Enrollment Assistant. I can help you with degree program details, tuition, prerequisites, application deadlines, and checking your application status. How may I assist you today?",
            traces
        )


enrollment_agent = EnrollmentAgent()
