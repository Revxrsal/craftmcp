use crate::settings::AppSettings;
use serde::{Deserialize, Serialize};
use specta::Type;
use tauri_specta::Event;

#[derive(Serialize, Deserialize, Clone, Debug, Type, Event)]
pub struct SettingsUpdatedFromBackendEvent {
    pub settings: AppSettings,
}
