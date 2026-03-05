use crate::mcp::status::McpServerStatus;
use serde::{Deserialize, Serialize};
use specta::Type;
use tauri_specta::Event;

#[derive(Serialize, Deserialize, Clone, Debug, Type, Event)]
pub struct McpStatusChangeEvent {
    pub new_status: McpServerStatus,
}
