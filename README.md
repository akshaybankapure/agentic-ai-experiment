# Student Enrollment Assistant Agent

A full-stack Student Enrollment Assistant built for university admissions offices, powered by Google Gemini native tool calling and FastAPI, accompanied by a React and TypeScript frontend.

## Overview

The Student Enrollment Assistant automates routine prospective student inquiries regarding academic degree programs, tuition costs, admission requirements, application deadlines, and live applicant statuses.

To prevent hallucinations, all university-specific facts (tuition figures, deadlines, prerequisites, applicant records, and pending documents) are grounded strictly in backend tool executions. The model formulates natural responses solely from verified tool outputs and structured session state.

## Architecture

The system uses a decoupled client-server architecture:

```
[ React + TypeScript Frontend (Vite) ]
               |
          HTTP / JSON
               |
 [ FastAPI Backend REST API (/api/v1) ]
               |
    [ EnrollmentAgent Loop ] <-----> [ Google Gemini (Native Tools) ]
               |
     +---------+---------+
     |                   |
[ Session Service ] [ Tool Registry ]
(In-Memory State)         |
                    [ University Mock Repo ]
                    (Programs / Applicants)
```

## Project Structure

```
student-enrollment-assistant/
├── backend/
│   ├── app/
│   │   ├── agent/
│   │   │   ├── __init__.py
│   │   │   ├── enrollment_agent.py
│   │   │   ├── gemini_client.py
│   │   │   └── prompts.py
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── dependencies.py
│   │   │   └── routes.py
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── schemas.py
│   │   │   └── session.py
│   │   ├── repositories/
│   │   │   ├── __init__.py
│   │   │   └── mock_repository.py
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   └── session_service.py
│   │   ├── tools/
│   │   │   ├── __init__.py
│   │   │   ├── application_tools.py
│   │   │   ├── deadline_tools.py
│   │   │   ├── program_tools.py
│   │   │   └── registry.py
│   │   ├── __init__.py
│   │   └── config.py
│   ├── tests/
│   │   ├── __init__.py
│   │   ├── test_agent.py
│   │   ├── test_api.py
│   │   ├── test_session.py
│   │   └── test_tools.py
│   ├── .env.example
│   ├── main.py
│   └── requirements.txt
├── src/
│   ├── api/
│   │   └── client.ts
│   ├── components/
│   │   ├── ChatInput.tsx
│   │   ├── ChatMessageItem.tsx
│   │   ├── Header.tsx
│   │   ├── SessionContextBar.tsx
│   │   ├── StarterPrompts.tsx
│   │   └── ToolTracePanel.tsx
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Agent Flow

Each user interaction follows a deterministic lifecycle:

1. Request Ingestion: The client submits `{ message, session_id }` to `POST /api/v1/chat`.
2. Session Resolution: The backend loads the active `SessionData` and injects conversation context into the system prompt.
3. Model Invocation: Gemini receives message history, system instructions, and typed tool declarations.
4. Tool Decision: Gemini selects and invokes one or more tools (`get_program_info`, `get_deadlines`, `check_application_status`).
5. Execution and Validation: The backend executes the requested tools against the repository and records invocation traces.
6. Context Update: Session state extracts applicant identifiers, programs discussed, and status updates.
7. Model Formulation: Tool execution results return to Gemini to generate the final user response.
8. Client Response: The API returns the message, tool execution trace, and updated session state snapshot.

## Gemini Tool Calling

The agent leverages Google Gemini native tool calling via function declarations:

- `get_program_info`: Input `program_name: str`. Returns program name, duration, tuition, and prerequisites.
- `check_application_status`: Input `applicant_id: str`. Returns applicant name, program applied to, admission status, and next step.
- `get_deadlines`: Input `program_name: str`. Returns application deadline, document submission deadline, and decision notification date.

Tool execution is handled in backend application code. If a user asks an unsupported question (e.g., fee waivers or housing), no tool is triggered, and the model explains the limitation and advises speaking with an enrollment counselor.

## Session Memory

The session layer maintains structured context across turns:

- `applicant_id`: Extracted and retained so subsequent questions do not ask the applicant to repeat their ID.
- `current_program`: Tracks the active degree program, allowing pronouns like "that" to resolve accurately.
- `application_status` and `next_step`: Retained to support follow-up questions regarding required documents.
- `history`: Maintains conversation turns for model context.

## Frontend

The frontend is a lightweight React + TypeScript application with Tailwind CSS:

- Conversation feed with distinct user and assistant messaging.
- Collapsible Tool Activity panel on assistant responses detailing invoked tools, parameters, and JSON results.
- Session Context Bar visually confirming active conversation state.
- Starter Prompts for rapid demonstration of standard queries.
- New Conversation control to reset backend and local state.

## Setup and Installation

### Prerequisites

- Python 3.10+
- Node.js 18+ and npm
- Google Gemini API Key

### Environment Variables

Create `.env` inside the `backend/` directory:

```bash
cp backend/.env.example backend/.env
```

Set your Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### Running Backend (FastAPI)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

The FastAPI documentation will be available at `http://localhost:8000/docs`.

### Running Frontend (React + Vite)

```bash
npm install
npm run dev
```

The application opens at `http://localhost:3000`.

To run the production build instead:

```bash
npm run build
NODE_ENV=production npm start
```

Without `NODE_ENV=production`, `npm start` serves the frontend through the Vite development server.

### Running Tests

Execute the backend automated test suite:

```bash
cd backend
pytest tests/ -v
```

## Required Demonstration Conversation

Below is the verified five-turn demonstration transcript generated by the system:

### Turn 1

USER:
Hi, what programs do you offer in computer science?

TOOL:
`get_program_info(program_name="MS Computer Science")`

RESULT:
```json
{
  "program_name": "MS Computer Science",
  "duration": "2 years (4 semesters, 36 credits)",
  "tuition": "$42,000 per academic year ($84,000 total estimated tuition)",
  "prerequisites": "Bachelor's degree in Computer Science or related STEM field, minimum 3.0 GPA, coursework in Data Structures, Algorithms, and Discrete Mathematics, and statement of purpose.",
  "found": true
}
```

AGENT:
We offer the MS Computer Science program. It is a 2-year program (4 semesters, 36 credits) with an estimated tuition of $42,000 per academic year ($84,000 total). Prerequisites include a Bachelor's degree in Computer Science or a related STEM field with a minimum 3.0 GPA, coursework in Data Structures, Algorithms, and Discrete Mathematics, and a statement of purpose.

---

### Turn 2

USER:
What's the application deadline for that?

TOOL:
`get_deadlines(program_name="MS Computer Science")`

RESULT:
```json
{
  "program_name": "MS Computer Science",
  "application_deadline": "January 15, 2027",
  "document_submission_deadline": "February 1, 2027",
  "decision_notification_date": "March 15, 2027",
  "found": true
}
```

AGENT:
The application deadline for the MS Computer Science program is January 15, 2027. The document submission deadline is February 1, 2027, and decision notifications will be released by March 15, 2027.

---

### Turn 3

USER:
I already applied. My ID is APP-1042. What's my status?

TOOL:
`check_application_status(applicant_id="APP-1042")`

RESULT:
```json
{
  "applicant_name": "Alex Chen",
  "program_applied": "MS Computer Science",
  "status": "Documents Pending",
  "next_step": "Upload your official undergraduate transcript and proof of English-language proficiency to complete your dossier.",
  "found": true
}
```

AGENT:
Hello Alex Chen. Your application for the MS Computer Science program is currently Documents Pending. Your required next step is to upload your official undergraduate transcript and proof of English-language proficiency to complete your dossier.

---

### Turn 4

USER:
Can I get a fee waiver?

TOOL:
(None. Handled via policy escalation rule.)

RESULT:
(No tool call required)

AGENT:
I do not have access to fee-waiver eligibility information in my system. I recommend speaking with an enrollment counselor. Would you like me to connect you with one?

---

### Turn 5

USER:
What documents do I still need to submit?

TOOL:
`check_application_status(applicant_id="APP-1042")`

RESULT:
```json
{
  "applicant_name": "Alex Chen",
  "program_applied": "MS Computer Science",
  "status": "Documents Pending",
  "next_step": "Upload your official undergraduate transcript and proof of English-language proficiency to complete your dossier.",
  "found": true
}
```

AGENT:
Based on your applicant record (APP-1042), you still need to submit your official undergraduate transcript and proof of English-language proficiency to complete your application.

---

## Design Decisions

1. Strict Tool Grounding: All university facts originate exclusively from backend tool lookups. The model system instruction strictly forbids synthesizing tuition rates, dates, or status details.
2. Explicit Context Resolution: The session layer maintains structured attributes (`applicant_id`, `current_program`) so pronouns like "that" and subsequent document queries (Turn 5) resolve without re-asking for student IDs.
3. Typed Contracts: Tool inputs and outputs use Pydantic models with clear error states rather than unhandled runtime exceptions.
4. Independent Service Boundaries: The SessionService interface is abstracted from storage, allowing in-memory dictionaries to be substituted with Redis or SQL stores.
5. Observable Agent Tracing: Tool invocations and arguments are captured and returned in API responses, enabling frontend inspection without exposing internal model reasoning.

## Limitations

- In-Memory State: Sessions reset upon backend process restart.
- No Direct Authentication: Application status lookups rely on applicant ID strings without multi-factor identity verification.
- Mock Repository: Admissions data resides in memory rather than an external Student Information System (SIS) database.

## Production Evolution

To transition this architecture into an enterprise production environment:

1. Enterprise Identity and Access Management: Introduce OAuth 2.0 / SAML 2.0 authentication before permitting access to applicant records (FERPA compliance).
2. Distributed State Store: Migrate `SessionService` to Redis with automated TTL expiration and session replication.
3. Live SIS Integration: Replace `MockUniversityRepository` with REST / GraphQL connectors to Banner, PeopleSoft, or Salesforce Education Cloud.
4. Counselor Handoff Workflow: Implement live-chat handoff via Zendesk or Salesforce Live Agent when users request escalation.
5. Observability and Auditing: Connect OpenTelemetry tracing and audit logging for FERPA record access tracking.
