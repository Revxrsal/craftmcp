use common::actions::{action_repository, ActionId};
use common::runner::generated::load_api_types;
use serde_json::Value;
use specta::specta;
use std::collections::HashMap;
use tauri::command;

#[command]
#[specta]
pub async fn get_params_schema(action_id: ActionId) -> Result<Value, String> {
    let action = action_repository().action(&action_id).await;
    if action.is_none() {
        return Err("Action not found".to_string());
    }
    let action = action.unwrap();
    action.schema().await
}

#[command]
#[specta]
pub async fn execute_user_script(action_id: ActionId, params: Value) -> Result<Value, String> {
    let action = action_repository().action(&action_id).await;
    if action.is_none() {
        return Err("Action not found".to_string());
    }
    let action = action.unwrap();
    action.execute(params).await
}

#[specta]
#[command]
pub fn get_api_types() -> HashMap<String, String> {
    load_api_types()
        .into_iter()
        .map(|(k, v)| (k.to_string(), v.to_string()))
        .collect()
}
