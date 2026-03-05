use crate::actions::preset::PresetAction;
use common::actions::{action_repository, Action, ActionId};
use std::fs;
use std::path::PathBuf;

pub async fn create_from_preset(preset_id: &str) -> anyhow::Result<Action> {
    let repository = action_repository();
    if let Some(preset) = PresetAction::get(preset_id) {
        let action = create_action_from_preset(repository.root_directory(), &preset).await?;
        repository.push_action(action.clone()).await;
        return Ok(action);
    }
    Err(anyhow::anyhow!("Preset not found"))
}

pub async fn create_action_from_preset(
    actions_root: &PathBuf,
    preset: &PresetAction,
) -> anyhow::Result<Action> {
    let manifest = preset.to_manifest();
    let id = manifest.id.clone();
    let slug = manifest.slug.clone();

    let dir_name = format!("{}__{}", slug, id);
    let dir = actions_root.join(dir_name);

    fs::create_dir_all(&dir)?;

    let manifest_path = dir.join("action-manifest.json");
    let code_path = dir.join("action.ts");

    fs::write(&manifest_path, serde_json::to_string_pretty(&manifest)?)?;
    fs::write(&code_path, &preset.code)?;

    Ok(Action {
        id: ActionId(id),
        dir,
        manifest,
        code_path,
        manifest_path,
    })
}
