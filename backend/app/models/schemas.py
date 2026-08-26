from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, description="User query or message")
    session_id: Optional[str] = Field(
        default=None,
        description="Optional existing session identifier to continue conversation"
    )


class ToolTrace(BaseModel):
    tool: str = Field(..., description="Name of the invoked tool")
    arguments: Dict[str, Any] = Field(default_factory=dict, description="Arguments passed to the tool")
    result: Dict[str, Any] = Field(default_factory=dict, description="Result returned from the tool execution")


class SessionStateResponse(BaseModel):
    session_id: str
    applicant_id: Optional[str] = None
    current_program: Optional[str] = None
    applicant_name: Optional[str] = None
    application_status: Optional[str] = None
    next_step: Optional[str] = None
    last_tool: Optional[str] = None


class ChatResponse(BaseModel):
    session_id: str
    message: str
    trace: List[ToolTrace] = Field(default_factory=list)
    session_state: Optional[SessionStateResponse] = None


class HealthResponse(BaseModel):
    status: str = "ok"
    version: str = "1.0.0"
    service: str = "student-enrollment-assistant"


class ProgramInfoInput(BaseModel):
    program_name: str = Field(..., description="The name of the academic program to look up")


class ProgramInfoOutput(BaseModel):
    program_name: str
    duration: str
    tuition: str
    prerequisites: str
    found: bool = True
    message: Optional[str] = None


class ApplicationStatusInput(BaseModel):
    applicant_id: str = Field(..., description="The unique applicant identification code (e.g., APP-1042)")


class ApplicationStatusOutput(BaseModel):
    applicant_name: str
    program_applied: str
    status: str
    next_step: str
    found: bool = True
    message: Optional[str] = None


class DeadlinesInput(BaseModel):
    program_name: str = Field(..., description="The name of the academic program to look up deadlines for")


class DeadlinesOutput(BaseModel):
    program_name: str
    application_deadline: str
    document_submission_deadline: str
    decision_notification_date: str
    found: bool = True
    message: Optional[str] = None
