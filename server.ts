import express from "express";
import path from "path";
import { GoogleGenAI, Type, FunctionDeclaration } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// In-Memory University Mock Repository
interface ProgramData {
  program_name: string;
  duration: string;
  tuition: string;
  prerequisites: string;
  application_deadline: string;
  document_submission_deadline: string;
  decision_notification_date: string;
  aliases: string[];
}

interface ApplicantData {
  applicant_id: string;
  applicant_name: string;
  program_applied: string;
  status: string;
  next_step: string;
  pending_documents: string[];
}

const mockPrograms: Record<string, ProgramData> = {
  "MS Computer Science": {
    program_name: "MS Computer Science",
    duration: "2 years (4 semesters, 36 credits)",
    tuition: "$42,000 per academic year ($84,000 total estimated tuition)",
    prerequisites: "Bachelor's degree in Computer Science or related STEM field, minimum 3.0 GPA, coursework in Data Structures, Algorithms, and Discrete Mathematics, and statement of purpose.",
    application_deadline: "January 15, 2027",
    document_submission_deadline: "February 1, 2027",
    decision_notification_date: "March 15, 2027",
    aliases: ["computer science", "cs", "ms cs", "mscs", "ms in computer science", "master of science in computer science", "ms computer science"],
  },
  "MS Data Science": {
    program_name: "MS Data Science",
    duration: "1.5 years (3 semesters, 30 credits)",
    tuition: "$38,500 per academic year ($57,750 total estimated tuition)",
    prerequisites: "Bachelor's degree in quantitative field, minimum 3.0 GPA, proficiency in Python or R, coursework in Linear Algebra and Multivariable Calculus.",
    application_deadline: "February 15, 2027",
    document_submission_deadline: "March 1, 2027",
    decision_notification_date: "April 15, 2027",
    aliases: ["data science", "ds", "ms ds", "msds", "ms in data science", "master of science in data science", "ms data science"],
  },
  "MBA": {
    program_name: "MBA",
    duration: "2 years (4 semesters, 48 credits)",
    tuition: "$54,000 per academic year ($108,000 total estimated tuition)",
    prerequisites: "Bachelor's degree in any discipline, minimum 2 years of professional work experience, resume, two letters of recommendation, and GMAT or GRE score (waiver eligible).",
    application_deadline: "December 1, 2026",
    document_submission_deadline: "December 15, 2026",
    decision_notification_date: "February 1, 2027",
    aliases: ["mba", "business administration", "master of business administration"],
  },
};

const mockApplicants: Record<string, ApplicantData> = {
  "APP-1042": {
    applicant_id: "APP-1042",
    applicant_name: "Alex Chen",
    program_applied: "MS Computer Science",
    status: "Documents Pending",
    next_step: "Upload your official undergraduate transcript and proof of English-language proficiency to complete your dossier.",
    pending_documents: [
      "Official undergraduate transcript",
      "Proof of English-language proficiency",
    ],
  },
  "APP-1001": {
    applicant_id: "APP-1001",
    applicant_name: "Sarah Jenkins",
    program_applied: "MS Data Science",
    status: "Accepted",
    next_step: "Submit your enrollment deposit of $500 and accept your admission offer via the applicant portal by May 1.",
    pending_documents: [],
  },
  "APP-1088": {
    applicant_id: "APP-1088",
    applicant_name: "Marcus Rivera",
    program_applied: "MBA",
    status: "Under Review",
    next_step: "Admissions committee evaluation is currently in progress. Decision notification will be released by February 1, 2027.",
    pending_documents: [],
  },
};

// Lowercase text and reduce it to words separated by single spaces ("M.S. CS" -> "ms cs")
function normalizeText(text: string): string {
  return (text.toLowerCase().replace(/\./g, "").match(/[a-z0-9]+/g) || []).join(" ");
}

// Check whether phrase appears in text as whole words. Both must be normalized.
function containsPhrase(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `);
}

function findProgram(query: string): ProgramData | null {
  const q = normalizeText(query || "");
  if (!q) return null;
  const programs = Object.values(mockPrograms);

  // The query names a program, by full name or alias, possibly among other words
  const named = programs.find((p) => p.aliases.some((alias) => containsPhrase(q, alias)));
  if (named) return named;

  // The query is part of a name, such as "business". Skip words shared by
  // several programs, such as "science", because the match would be a guess.
  const partial = programs.filter((p) => p.aliases.some((alias) => containsPhrase(alias, q)));
  return partial.length === 1 ? partial[0] : null;
}

function getApplicant(id: string): ApplicantData | null {
  if (!id) return null;
  const norm = id.trim().toUpperCase();
  return mockApplicants[norm] || null;
}

// Tool implementations
function executeGetProgramInfo(program_name: string) {
  const p = findProgram(program_name);
  if (!p) {
    return {
      program_name,
      duration: "Unknown",
      tuition: "Unknown",
      prerequisites: "Unknown",
      found: false,
      message: `No program found matching '${program_name}'. Available programs: ${Object.keys(mockPrograms).join(", ")}.`,
    };
  }
  return {
    program_name: p.program_name,
    duration: p.duration,
    tuition: p.tuition,
    prerequisites: p.prerequisites,
    found: true,
  };
}

function executeCheckApplicationStatus(applicant_id: string) {
  const a = getApplicant(applicant_id);
  if (!a) {
    return {
      applicant_name: "Unknown",
      program_applied: "Unknown",
      status: "Not Found",
      next_step: "Please verify your applicant ID or contact the admissions office directly.",
      found: false,
      message: `No application record found for applicant ID '${applicant_id}'.`,
    };
  }
  return {
    applicant_name: a.applicant_name,
    program_applied: a.program_applied,
    status: a.status,
    next_step: a.next_step,
    found: true,
  };
}

function executeGetDeadlines(program_name: string) {
  const p = findProgram(program_name);
  if (!p) {
    return {
      program_name,
      application_deadline: "Unknown",
      document_submission_deadline: "Unknown",
      decision_notification_date: "Unknown",
      found: false,
      message: `No deadline information found for program '${program_name}'. Available programs: ${Object.keys(mockPrograms).join(", ")}.`,
    };
  }
  return {
    program_name: p.program_name,
    application_deadline: p.application_deadline,
    document_submission_deadline: p.document_submission_deadline,
    decision_notification_date: p.decision_notification_date,
    found: true,
  };
}

function executeTool(name: string, args: Record<string, any>): Record<string, any> {
  if (name === "get_program_info") {
    return executeGetProgramInfo(args.program_name || "");
  } else if (name === "check_application_status") {
    return executeCheckApplicationStatus(args.applicant_id || "");
  } else if (name === "get_deadlines") {
    return executeGetDeadlines(args.program_name || "");
  }
  return { error: `Tool ${name} not found`, found: false };
}

// Session State Management
interface SessionState {
  session_id: string;
  applicant_id?: string;
  current_program?: string;
  applicant_name?: string;
  application_status?: string;
  next_step?: string;
  last_tool?: string;
  relevant_tool_context: Record<string, any>;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  updated_at: number;
}

const sessions: Map<string, SessionState> = new Map();

function getOrCreateSession(sessionId?: string): SessionState {
  if (sessionId && sessions.has(sessionId)) {
    const s = sessions.get(sessionId)!;
    s.updated_at = Date.now();
    return s;
  }
  const newId = sessionId || `sess_${Math.random().toString(36).substring(2, 11)}`;
  const newSession: SessionState = {
    session_id: newId,
    relevant_tool_context: {},
    history: [],
    updated_at: Date.now(),
  };
  sessions.set(newId, newSession);
  return newSession;
}

// Store the applicant ID and forget the previous applicant's details if it changed
function setApplicantId(session: SessionState, applicantId: string) {
  const newId = applicantId.trim().toUpperCase();
  if (newId !== session.applicant_id) {
    session.applicant_name = undefined;
    session.application_status = undefined;
    session.next_step = undefined;
    delete session.relevant_tool_context["check_application_status"];
  }
  session.applicant_id = newId;
}

function extractEntitiesFromMessage(session: SessionState, message: string) {
  const match = message.match(/\b(APP[-_]?\d{4})\b/i);
  if (match) {
    let raw = match[1].toUpperCase();
    if (!raw.includes("-") && !raw.includes("_")) {
      raw = `APP-${raw.substring(3)}`;
    }
    setApplicantId(session, raw.replace("_", "-"));
  }
}

function updateSessionFromTool(
  session: SessionState,
  toolName: string,
  args: Record<string, any>,
  result: Record<string, any>
) {
  // Set the ID first, so a new applicant starts without the previous one's details
  if (args.applicant_id) {
    setApplicantId(session, args.applicant_id);
  }

  session.last_tool = toolName;
  session.relevant_tool_context[toolName] = result;

  if (result.program_name && result.found) {
    session.current_program = result.program_name;
  } else if (result.program_applied && result.found) {
    session.current_program = result.program_applied;
  } else if (args.program_name) {
    session.current_program = args.program_name;
  }

  if (result.applicant_name && result.found) {
    session.applicant_name = result.applicant_name;
  }
  if (result.status && result.found) {
    session.application_status = result.status;
  }
  if (result.next_step && result.found) {
    session.next_step = result.next_step;
  }
  session.updated_at = Date.now();
}

function buildSessionContextString(session: SessionState): string {
  const parts: string[] = [];
  if (session.current_program) parts.push(`Current Program Discussed: ${session.current_program}`);
  if (session.applicant_id) parts.push(`Known Applicant ID: ${session.applicant_id}`);
  if (session.applicant_name) parts.push(`Applicant Name: ${session.applicant_name}`);
  if (session.application_status) parts.push(`Application Status: ${session.application_status}`);
  if (session.next_step) parts.push(`Application Next Step: ${session.next_step}`);
  if (session.last_tool) parts.push(`Last Tool Invoked: ${session.last_tool}`);
  return parts.length ? parts.join("\n") : "No prior context established in this session.";
}

// Gemini Tool Definitions
const programInfoDeclaration: FunctionDeclaration = {
  name: "get_program_info",
  description: "Retrieve comprehensive details for an academic degree program including duration, tuition, and prerequisite requirements.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      program_name: {
        type: Type.STRING,
        description: "The name of the academic program (e.g., 'MS Computer Science', 'Data Science', 'MBA').",
      },
    },
    required: ["program_name"],
  },
};

const applicationStatusDeclaration: FunctionDeclaration = {
  name: "check_application_status",
  description: "Retrieve admission application status, applicant name, applied program, and required next steps / missing documents using the applicant ID.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      applicant_id: {
        type: Type.STRING,
        description: "The unique applicant ID code such as 'APP-1042' or 'APP-1001'.",
      },
    },
    required: ["applicant_id"],
  },
};

const deadlinesDeclaration: FunctionDeclaration = {
  name: "get_deadlines",
  description: "Retrieve important admission dates for an academic program including application deadline, document submission deadline, and decision notification date.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      program_name: {
        type: Type.STRING,
        description: "The name of the academic program (e.g., 'MS Computer Science', 'MBA').",
      },
    },
    required: ["program_name"],
  },
};

const tools = [
  {
    functionDeclarations: [
      programInfoDeclaration,
      applicationStatusDeclaration,
      deadlinesDeclaration,
    ],
  },
];

const BASE_SYSTEM_INSTRUCTION = `You are the official Student Enrollment Assistant for the university admissions office.

Your role is to assist prospective and current applicants with accurate, official information regarding degree programs, application deadlines, admission requirements, and application statuses.

CORE OPERATIONAL RULES:
1. ALWAYS use the available tools to retrieve university-specific information (program details, tuition, prerequisites, deadlines, applicant records, status, and required documents).
2. NEVER invent, assume, or hallucinate programs, tuition rates, durations, prerequisites, deadlines, decision dates, applicant names, application statuses, next steps, or required documents.
3. Use relevant session context when available.
4. If a program or applicant ID is already known in the session context, use that context immediately. For example:
   - If the user asks 'What's the application deadline for that?' after discussing MS Computer Science, look up deadlines for 'MS Computer Science'.
   - If the user asks 'What documents do I still need to submit?' after looking up their application status with ID APP-1042, check their status for APP-1042 or use the already retrieved next step information. DO NOT ask the user to provide their applicant ID again.
5. If a user asks a question that is NOT supported by the available tools (such as fee waivers, scholarship applications, housing, or transfer credit evaluations), clearly state that you do not have access to that information in your system and recommend contacting an enrollment counselor.
6. Keep your responses natural, polite, helpful, and concise.`;

// Pick the program named in the message, then the one under discussion, then a default
function resolveProgramName(userMessage: string, session: SessionState): string {
  const named = findProgram(userMessage);
  if (named) return named.program_name;
  const msgLower = userMessage.toLowerCase();
  if (msgLower.includes("mba") || msgLower.includes("business")) return "MBA";
  return session.current_program || "MS Computer Science";
}

// Deterministic fallback agent for offline or test mode
function runDeterministicFallback(userMessage: string, session: SessionState) {
  const msgLower = userMessage.toLowerCase().trim();
  const traces: Array<{ tool: string; arguments: any; result: any }> = [];

  if (msgLower.includes("fee waiver") || msgLower.includes("waive fee") || msgLower.includes("application fee waiver")) {
    return {
      message: "I do not have access to fee-waiver eligibility information. I recommend speaking with an enrollment counselor. Would you like me to connect you?",
      traces,
    };
  }

  const mentionsApplicantId = msgLower.includes("app-") || /\bapp_?\d/.test(msgLower);
  if (mentionsApplicantId || msgLower.includes("application status") || msgLower.includes("my status") || msgLower.includes("already applied")) {
    // Never guess an ID, because the record belongs to a specific person
    if (!session.applicant_id) {
      return {
        message: "I can check that for you. Please share your applicant ID, which is APP- followed by four digits.",
        traces,
      };
    }

    const args = { applicant_id: session.applicant_id };
    const result = executeTool("check_application_status", args);
    traces.push({ tool: "check_application_status", arguments: args, result });
    updateSessionFromTool(session, "check_application_status", args, result);

    if (result.found) {
      return {
        message: `Hello ${result.applicant_name}. Your application for the ${result.program_applied} program is currently ${result.status}. Next step: ${result.next_step}`,
        traces,
      };
    }
    return { message: result.message || "Application record not found.", traces };
  }

  if ((msgLower.includes("document") || msgLower.includes("submit") || msgLower.includes("transcript")) && session.applicant_id) {
    const args = { applicant_id: session.applicant_id };
    const result = executeTool("check_application_status", args);
    traces.push({ tool: "check_application_status", arguments: args, result });
    updateSessionFromTool(session, "check_application_status", args, result);

    return {
      message: `Based on your application record (${session.applicant_id}), you still need to complete the following: ${result.next_step}`,
      traces,
    };
  }

  if (msgLower.includes("deadline") || msgLower.includes("when do i need to") || msgLower.includes("when will i hear") || msgLower.includes("due")) {
    const args = { program_name: resolveProgramName(userMessage, session) };
    const result = executeTool("get_deadlines", args);
    traces.push({ tool: "get_deadlines", arguments: args, result });
    updateSessionFromTool(session, "get_deadlines", args, result);

    if (result.found) {
      return {
        message: `The application deadline for ${result.program_name} is ${result.application_deadline}. The document submission deadline is ${result.document_submission_deadline}, and decision notifications are released by ${result.decision_notification_date}.`,
        traces,
      };
    }
    return { message: result.message || "Deadline information not found.", traces };
  }

  if (msgLower.includes("program") || msgLower.includes("computer science") || msgLower.includes("data science") || msgLower.includes("mba") || msgLower.includes("cost") || msgLower.includes("tuition") || msgLower.includes("duration")) {
    const args = { program_name: resolveProgramName(userMessage, session) };
    const result = executeTool("get_program_info", args);
    traces.push({ tool: "get_program_info", arguments: args, result });
    updateSessionFromTool(session, "get_program_info", args, result);

    if (result.found) {
      return {
        message: `We offer the ${result.program_name} program. Duration is ${result.duration}, with an estimated tuition of ${result.tuition}. Prerequisites: ${result.prerequisites}`,
        traces,
      };
    }
    return { message: result.message || "Program information not found.", traces };
  }

  return {
    message: "Hello! I am the university Student Enrollment Assistant. I can help you with degree program details, tuition, prerequisites, application deadlines, and checking your application status. How may I assist you today?",
    traces,
  };
}

// REST API Endpoints
app.get("/api/v1/health", (req, res) => {
  res.json({ status: "ok", version: "1.0.0", service: "student-enrollment-assistant" });
});

app.post("/api/v1/sessions", (req, res) => {
  const session = getOrCreateSession();
  res.json({
    session_id: session.session_id,
    applicant_id: session.applicant_id,
    current_program: session.current_program,
    applicant_name: session.applicant_name,
    application_status: session.application_status,
    next_step: session.next_step,
    last_tool: session.last_tool,
  });
});

app.get("/api/v1/sessions/:sessionId", (req, res) => {
  const session = sessions.get(req.params.sessionId);
  if (!session) {
    return res.status(404).json({ detail: "Session not found" });
  }
  res.json({
    session_id: session.session_id,
    applicant_id: session.applicant_id,
    current_program: session.current_program,
    applicant_name: session.applicant_name,
    application_status: session.application_status,
    next_step: session.next_step,
    last_tool: session.last_tool,
  });
});

app.delete("/api/v1/sessions/:sessionId", (req, res) => {
  const deleted = sessions.delete(req.params.sessionId);
  if (!deleted) {
    return res.status(404).json({ detail: "Session not found" });
  }
  res.json({ status: "success", message: `Session '${req.params.sessionId}' cleared.` });
});

app.post("/api/v1/chat", async (req, res) => {
  try {
    const { message, session_id } = req.body;
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ detail: "Message content cannot be empty." });
    }

    const session = getOrCreateSession(session_id);
    const userMessage = message.trim();

    // Record user message & extract entities like APP-1042
    session.history.push({ role: "user", content: userMessage });
    extractEntitiesFromMessage(session, userMessage);

    const apiKey = process.env.GEMINI_API_KEY;
    const traces: Array<{ tool: string; arguments: any; result: any }> = [];
    let finalMessage = "";

    if (apiKey && apiKey !== "YOUR_GEMINI_API_KEY" && apiKey !== "MY_GEMINI_API_KEY") {
      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              "User-Agent": "aistudio-build",
            },
          },
        });

        const contextStr = buildSessionContextString(session);
        const systemInstruction = `${BASE_SYSTEM_INSTRUCTION}\n\nCURRENT SESSION CONTEXT:\n${contextStr}`;

        // Format recent conversation history for Gemini
        const contents: any[] = [];
        const recent = session.history.slice(-6);
        for (const turn of recent) {
          contents.push({
            role: turn.role === "user" ? "user" : "model",
            parts: [{ text: turn.content }],
          });
        }

        let iteration = 0;
        const maxIterations = 5;

        while (iteration < maxIterations) {
          iteration++;
          const response = await ai.models.generateContent({
            model: "gemini-3.7-flash",
            contents,
            config: {
              systemInstruction,
              tools,
              temperature: 0.1,
            },
          });

          const functionCalls = response.functionCalls;
          if (!functionCalls || functionCalls.length === 0) {
            finalMessage = response.text || "";
            break;
          }

          // Add model turn with function calls to contents
          const candidateContent = response.candidates?.[0]?.content;
          if (candidateContent) {
            contents.push(candidateContent);
          }

          const functionResponseParts: any[] = [];
          for (const call of functionCalls) {
            const toolName = call.name;
            let args: Record<string, any> = { ...call.args };

            // Context resolution for pronouns or omitted parameters
            if (toolName === "get_program_info" || toolName === "get_deadlines") {
              const prog = args.program_name || "";
              if (!prog || ["that", "it", "this", "the program", "the course"].includes(prog.toLowerCase())) {
                if (session.current_program) {
                  args.program_name = session.current_program;
                }
              }
            } else if (toolName === "check_application_status") {
              const appId = args.applicant_id || "";
              if (!appId || ["that", "it", "my id", "mine"].includes(appId.toLowerCase())) {
                if (session.applicant_id) {
                  args.applicant_id = session.applicant_id;
                }
              }
            }

            const toolResult = executeTool(toolName, args);
            traces.push({
              tool: toolName,
              arguments: args,
              result: toolResult,
            });

            updateSessionFromTool(session, toolName, args, toolResult);

            functionResponseParts.push({
              functionResponse: {
                name: toolName,
                response: { result: toolResult },
              },
            });
          }

          contents.push({
            role: "user",
            parts: functionResponseParts,
          });
        }

        if (!finalMessage) {
          finalMessage = "I have processed your request based on university records.";
        }
      } catch (geminiError) {
        console.warn("Gemini API call error, falling back to deterministic agent:", geminiError);
        const fallback = runDeterministicFallback(userMessage, session);
        finalMessage = fallback.message;
        traces.push(...fallback.traces);
      }
    } else {
      const fallback = runDeterministicFallback(userMessage, session);
      finalMessage = fallback.message;
      traces.push(...fallback.traces);
    }

    session.history.push({ role: "assistant", content: finalMessage });

    return res.json({
      session_id: session.session_id,
      message: finalMessage,
      trace: traces,
      session_state: {
        session_id: session.session_id,
        applicant_id: session.applicant_id,
        current_program: session.current_program,
        applicant_name: session.applicant_name,
        application_status: session.application_status,
        next_step: session.next_step,
        last_tool: session.last_tool,
      },
    });
  } catch (err: any) {
    console.error("Error in /api/v1/chat:", err);
    return res.status(500).json({ detail: err.message || "Internal server error" });
  }
});

// Vite Middleware for development & static file serving for production
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // dist itself also holds this server's bundle and source map, so only the
    // client folder is public
    const distPath = path.join(process.cwd(), "dist", "client");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Student Enrollment Assistant Server running on http://0.0.0.0:${PORT}`);
  });
}

setupVite();
