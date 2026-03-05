use crate::actions::builtin_presets::registry;
use crate::actions::preset::PresetAction;
use crate::actions::repository::create_from_preset;
use common::actions::manifest::ActionManifest;
use common::actions::slug::slugify;
use common::actions::{action_repository, Action, ActionId};
use common::server::notify_tools_changed;
use specta::specta;
use std::collections::BTreeMap;
use tauri::command;

#[command]
#[specta]
pub async fn get_actions() -> Result<Vec<Action>, String> {
    let actions = action_repository().actions().await.clone();
    Ok(actions)
}

#[command]
#[specta]
pub async fn create_action(name: String) -> Result<Action, String> {
    let action = action_repository()
        .create(&name)
        .await
        .map_err(|err| err.to_string())?;
    notify_tools_changed();
    Ok(action)
}

#[command]
#[specta]
pub fn get_presets() -> BTreeMap<String, PresetAction> {
    registry().presets().clone()
}

#[command]
#[specta]
pub async fn create_action_from_preset(preset_id: String) -> Result<Action, String> {
    let action = create_from_preset(&preset_id)
        .await
        .map_err(|err| err.to_string())?;
    notify_tools_changed();
    Ok(action)
}

#[command]
#[specta]
pub async fn delete_action(id: ActionId) -> Result<Option<ActionId>, String> {
    let result = action_repository()
        .delete(&id)
        .await
        .map_err(|err| err.to_string())?;
    if result.is_some() {
        notify_tools_changed();
        return Ok(result);
    }
    Err("Action not found".to_string())
}

#[command]
#[specta]
pub async fn update_manifest(id: ActionId, new_manifest: ActionManifest) -> Result<Action, String> {
    if let Some(action) = action_repository()
        .action_mut(&id, |action| {
            let new_slug = slugify(&new_manifest.name);
            action.manifest = new_manifest;
            action.manifest.slug = new_slug;
            action.save_manifest().map_err(|err| err.to_string())?;
            notify_tools_changed();
            Ok(action.clone())
        })
        .await
    {
        return action;
    }
    Err("Action not found".to_string())
}

#[command]
#[specta]
pub async fn save_code(id: ActionId, code: String) -> Result<(), String> {
    if let Some(action) = action_repository().action(&id).await {
        action.write_code(&code).map_err(|err| err.to_string())?;
        action_repository().invalidate_schema(&id);
        notify_tools_changed();
        return Ok(());
    }
    Err("Action not found".to_string())
}

#[command]
#[specta]
pub async fn read_code(id: ActionId) -> Result<String, String> {
    if let Some(action) = action_repository().action(&id).await {
        return action.read_code().map_err(|err| err.to_string());
    }
    Err("Action not found".to_string())
}
