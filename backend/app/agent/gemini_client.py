import os
from typing import Any, Dict, List, Optional
from app.config import settings


class GeminiClient:
    """
    Client wrapper for Google Gemini Gen AI SDK native tool calling.
    """

    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None) -> None:
        self.api_key = api_key or settings.gemini_api_key or os.getenv("GEMINI_API_KEY", "")
        self.model = model or settings.gemini_model
        self._client = None

    def _get_client(self):
        if self._client is None:
            if not self.api_key:
                raise ValueError("GEMINI_API_KEY is not configured.")
            try:
                from google import genai
                self._client = genai.Client(api_key=self.api_key)
            except Exception as e:
                raise RuntimeError(f"Failed to initialize Google Gen AI client: {str(e)}")
        return self._client

    def generate_with_tools(
        self,
        contents: List[Any],
        system_instruction: str,
        tool_declarations: List[Dict[str, Any]],
    ) -> Any:
        """
        Calls Gemini API with native function calling tool declarations.
        """
        client = self._get_client()
        from google.genai import types

        # Build function declarations for SDK
        function_declarations = []
        for decl in tool_declarations:
            function_declarations.append(
                types.FunctionDeclaration(
                    name=decl["name"],
                    description=decl["description"],
                    parameters=decl.get("parameters")
                )
            )

        tools = [types.Tool(function_declarations=function_declarations)]
        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
            tools=tools,
            temperature=0.1,
        )

        response = client.models.generate_content(
            model=self.model,
            contents=contents,
            config=config,
        )
        return response


gemini_client = GeminiClient()
