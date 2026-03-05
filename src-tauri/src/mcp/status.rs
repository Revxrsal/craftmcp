use serde::{Deserialize, Serialize};
use specta::Type;
use std::fmt::{Display, Formatter, Result};

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Type)]
pub enum McpServerStatus {
    Running,
    Starting,
    Stopping,
    Stopped,
    Error,
}

impl Default for McpServerStatus {
    fn default() -> Self {
        McpServerStatus::Stopped
    }
}

impl Display for McpServerStatus {
    fn fmt(&self, f: &mut Formatter<'_>) -> Result {
        let text = match self {
            McpServerStatus::Running => "Running",
            McpServerStatus::Starting => "Starting",
            McpServerStatus::Stopping => "Stopping",
            McpServerStatus::Stopped => "Stopped",
            McpServerStatus::Error => "Error",
        };
        write!(f, "{}", text)
    }
}
