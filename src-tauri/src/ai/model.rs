use crate::ai::create_openai_client;
use crate::ai::prompt::create_system_prompt;
use crate::ai::tools::{propose_diff_tool, web_search_tool};
use async_openai::config::OpenAIConfig;
use async_openai::error::OpenAIError;
use async_openai::types::responses::{CreateResponse, CreateResponseArgs, InputParam};
use async_openai::Client;
use serde::{Deserialize, Serialize};
use specta::Type;
use uuid::Uuid;

#[derive(Serialize, Deserialize, Debug, Type, Clone)]
pub struct ChatModel {
    id: Uuid,
    name: String,
    model: String,
    api_key: String,
    api_base: Option<String>,
    project_id: Option<String>,
    org_id: Option<String>,
}

impl ChatModel {
    pub fn new(
        name: String,
        model: String,
        api_key: String,
        api_base: Option<String>,
        project_id: Option<String>,
        org_id: Option<String>,
    ) -> Self {
        Self {
            id: Uuid::new_v4(),
            name,
            model,
            api_key,
            api_base,
            project_id,
            org_id,
        }
    }

    pub fn id(&self) -> Uuid {
        self.id
    }

    pub fn model(&self) -> &str {
        &self.model
    }

    pub fn api_key(&self) -> &str {
        &self.api_key
    }

    pub fn api_base(&self) -> &Option<String> {
        &self.api_base
    }

    pub fn project_id(&self) -> &Option<String> {
        &self.project_id
    }

    pub fn org_id(&self) -> &Option<String> {
        &self.org_id
    }

    pub fn create_client(&self) -> Client<OpenAIConfig> {
        create_openai_client(self)
    }

    pub fn request(&self, file_content: String, prompt: InputParam) -> Result<CreateResponse, OpenAIError> {
        CreateResponseArgs::default()
            .model(self.model())
            .stream(true)
            .input(prompt)
            .instructions(create_system_prompt(file_content))
            .tools(vec![propose_diff_tool(), web_search_tool()])
            .build()
    }
}
