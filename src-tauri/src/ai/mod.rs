use crate::ai::model::ChatModel;
use crate::http::http_client;
use async_openai::config::OpenAIConfig;
use async_openai::Client;

pub mod model;
pub mod prompt;
pub mod tools;

pub fn create_openai_client(model: &ChatModel) -> Client<OpenAIConfig> {
    let mut config = OpenAIConfig::new().with_api_key(model.api_key());
    if let Some(api_base) = model.api_base() {
        config = config.with_api_base(api_base);
    }
    if let Some(project_id) = model.project_id() {
        config = config.with_project_id(project_id);
    }
    if let Some(org_id) = model.org_id() {
        config = config.with_org_id(org_id);
    }
    Client::build(http_client(), config, Default::default())
}
