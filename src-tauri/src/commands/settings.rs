use common::app::app_handle;
use crate::events::settings::SettingsUpdatedFromBackendEvent;
use crate::settings::persist::{save_settings, settings};
use crate::settings::AppSettings;
use specta::specta;
use std::ops::Deref;
use tauri::command;
use tauri_plugin_dialog::DialogExt;
use tauri_specta::Event;

#[command]
#[specta]
pub async fn get_settings() -> Result<AppSettings, ()> {
    let settings = settings().read().await;
    Ok(settings.clone())
}

#[command]
#[specta]
pub async fn set_settings<'a>(app_settings: AppSettings) -> Result<(), String> {
    let mut settings = settings().write().await;
    *settings = app_settings;
    drop(settings);

    save_settings().await.map_err(|err| err.to_string())
}

#[command]
#[specta]
pub async fn import_data() -> Result<bool, String> {
    let src_path = app_handle()
        .dialog()
        .file()
        .add_filter("JSON files", &["json"])
        .blocking_pick_file();
    if let Some(path) = src_path {
        let path = path.into_path().map_err(|e| e.to_string())?;
        let vec = tokio::fs::read_to_string(&path)
            .await
            .map_err(|e| e.to_string())?;
        let settings = serde_json::from_str::<AppSettings>(&vec).map_err(|e| e.to_string())?;
        let _ = set_settings(settings.clone());
        let event = SettingsUpdatedFromBackendEvent { settings };
        event.emit(app_handle()).map_err(|e| e.to_string())?;
        return Ok(true);
    }
    Ok(false)
}

#[command]
#[specta]
pub async fn export_data() -> Result<Option<String>, String> {
    let settings = settings().read().await;
    let dest_path = app_handle()
        .dialog()
        .file()
        .add_filter("JSON files", &["json"])
        .blocking_save_file();
    if let Some(path) = dest_path {
        let vec = serde_json::to_vec(settings.deref()).map_err(|e| e.to_string())?;
        let path = path.into_path().map_err(|e| e.to_string())?;
        tokio::fs::write(&path, &vec)
            .await
            .map_err(|e| e.to_string())?;

        return Ok(Some(path.to_string_lossy().to_string()));
    }
    Ok(None)
}
