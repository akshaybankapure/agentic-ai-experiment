import time
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class MessageRecord(BaseModel):
    role: str
    content: str
    timestamp: float = Field(default_factory=time.time)


class SessionData(BaseModel):
    session_id: str
    applicant_id: Optional[str] = None
    current_program: Optional[str] = None
    applicant_name: Optional[str] = None
    application_status: Optional[str] = None
    next_step: Optional[str] = None
    last_tool: Optional[str] = None
    relevant_tool_context: Dict[str, Any] = Field(default_factory=dict)
    history: List[MessageRecord] = Field(default_factory=list)
    created_at: float = Field(default_factory=time.time)
    updated_at: float = Field(default_factory=time.time)

    def update_timestamp(self) -> None:
        self.updated_at = time.time()
