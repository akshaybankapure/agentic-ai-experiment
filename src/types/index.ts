export interface ToolTrace {
  tool: string;
  arguments: Record<string, any>;
  result: Record<string, any>;
}

export interface SessionState {
  session_id: string;
  applicant_id?: string | null;
  current_program?: string | null;
  applicant_name?: string | null;
  application_status?: string | null;
  next_step?: string | null;
  last_tool?: string | null;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  trace?: ToolTrace[];
  error?: boolean;
}

export interface ChatResponse {
  session_id: string;
  message: string;
  trace: ToolTrace[];
  session_state?: SessionState;
}

export interface HealthResponse {
  status: string;
  version: string;
  service: string;
}
