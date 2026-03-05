use crate::runner::types::LogLevel;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use specta::Type;
use tauri_specta::Event;

#[derive(Serialize, Deserialize, Clone, Debug, Type, Event)]
pub struct UserModuleLogEvent {
    pub level: LogLevel,
    pub payload: Value,
}
