from typing import Any, Callable, Dict, List
from app.tools.program_tools import get_program_info
from app.tools.application_tools import check_application_status
from app.tools.deadline_tools import get_deadlines


class ToolRegistry:
    """
    Registry for agent tools providing execution dispatching and schemas for Gemini function calling.
    """

    def __init__(self) -> None:
        self._handlers: Dict[str, Callable[..., Dict[str, Any]]] = {
            "get_program_info": get_program_info,
            "check_application_status": check_application_status,
            "get_deadlines": get_deadlines,
        }

    def execute(self, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        handler = self._handlers.get(tool_name)
        if not handler:
            return {
                "error": f"Tool '{tool_name}' not found.",
                "available_tools": list(self._handlers.keys()),
                "found": False
            }
        try:
            return handler(**arguments)
        except TypeError as e:
            return {
                "error": f"Invalid arguments for tool '{tool_name}': {str(e)}",
                "provided_arguments": arguments,
                "found": False
            }
        except Exception as e:
            return {
                "error": f"Error executing tool '{tool_name}': {str(e)}",
                "found": False
            }

    def get_tool_declarations(self) -> List[Dict[str, Any]]:
        """
        Returns OpenAPI-compatible FunctionDeclaration schemas for Gemini native tool calling.
        """
        return [
            {
                "name": "get_program_info",
                "description": "Retrieve comprehensive details for an academic degree program, including duration, tuition, and prerequisite requirements.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "program_name": {
                            "type": "STRING",
                            "description": "The exact or colloquial name of the program (e.g., 'MS Computer Science', 'Data Science', 'MBA')."
                        }
                    },
                    "required": ["program_name"]
                }
            },
            {
                "name": "check_application_status",
                "description": "Retrieve admission application status, applicant name, applied program, and required next steps or pending documents using the applicant ID.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "applicant_id": {
                            "type": "STRING",
                            "description": "The unique applicant identification code, such as 'APP-1042' or 'APP-1001'."
                        }
                    },
                    "required": ["applicant_id"]
                }
            },
            {
                "name": "get_deadlines",
                "description": "Retrieve important admission dates for an academic program, including application submission deadline, document deadline, and decision notification date.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "program_name": {
                            "type": "STRING",
                            "description": "The name or discipline of the academic program to get deadlines for (e.g., 'MS Computer Science', 'MBA')."
                        }
                    },
                    "required": ["program_name"]
                }
            }
        ]


tool_registry = ToolRegistry()
