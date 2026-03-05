use async_openai::types::responses::{FunctionTool, Tool, WebSearchTool};
use serde::{Deserialize, Serialize};
use serde_json::json;

#[derive(Serialize, Deserialize, Debug)]
pub struct ProposeDiffArgs {
    pub description: String,
    pub patch: String,
}

pub fn propose_diff_tool() -> Tool {
    Tool::Function(FunctionTool {
        name: "propose_diff".to_string(),
        description: Some(
            "Propose a code change as a unified diff. \
                 Call this whenever you want to suggest modifying the user's code. \
                 Do NOT embed diffs in markdown — always use this tool."
                .to_string(),
        ),
        parameters: Some(json!({
            "type": "object",
            "properties": {
                "description": {
                    "type": "string",
                    "description": "One sentence explaining what this change does."
                },
                "patch": {
                    "type": "string",
                    "description": "A unified diff (--- / +++ / @@ format). \
                                    Context lines must exactly match the file."
                }
            },
            "required": ["description", "patch"],
            "additionalProperties": false
        })),
        strict: Some(true),
    })
}

pub fn web_search_tool() -> Tool {
    Tool::WebSearch(WebSearchTool::default())
}
