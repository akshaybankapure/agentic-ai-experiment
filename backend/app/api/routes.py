import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from app.agent.enrollment_agent import EnrollmentAgent
from app.api.dependencies import get_enrollment_agent, get_session_service
from app.models.schemas import (
    ChatRequest,
    ChatResponse,
    HealthResponse,
    SessionStateResponse,
)
from app.services.session_service import SessionService

router = APIRouter(prefix="/api/v1", tags=["enrollment"])


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    return HealthResponse(status="ok", version="1.0.0", service="student-enrollment-assistant")


@router.post("/chat", response_model=ChatResponse)
def chat_endpoint(
    request: ChatRequest,
    agent: EnrollmentAgent = Depends(get_enrollment_agent)
) -> ChatResponse:
    if not request.message.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message content cannot be empty."
        )
    return agent.process_message(
        user_message=request.message,
        session_id=request.session_id
    )


@router.post("/sessions", response_model=SessionStateResponse)
def create_session(
    session_svc: SessionService = Depends(get_session_service)
) -> SessionStateResponse:
    new_id = str(uuid.uuid4())
    session = session_svc.get_or_create_session(new_id)
    return SessionStateResponse(
        session_id=session.session_id,
        applicant_id=session.applicant_id,
        current_program=session.current_program,
        applicant_name=session.applicant_name,
        application_status=session.application_status,
        next_step=session.next_step,
        last_tool=session.last_tool
    )


@router.get("/sessions/{session_id}", response_model=SessionStateResponse)
def get_session_state(
    session_id: str,
    session_svc: SessionService = Depends(get_session_service)
) -> SessionStateResponse:
    session = session_svc.get_session(session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Session '{session_id}' was not found."
        )
    return SessionStateResponse(
        session_id=session.session_id,
        applicant_id=session.applicant_id,
        current_program=session.current_program,
        applicant_name=session.applicant_name,
        application_status=session.application_status,
        next_step=session.next_step,
        last_tool=session.last_tool
    )


@router.delete("/sessions/{session_id}")
def delete_session(
    session_id: str,
    session_svc: SessionService = Depends(get_session_service)
) -> dict:
    deleted = session_svc.delete_session(session_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Session '{session_id}' not found."
        )
    return {"status": "success", "message": f"Session '{session_id}' cleared."}
