use crate::events::mcp::McpStatusChangeEvent;
use crate::mcp::status::McpServerStatus;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use tauri_specta::Event;
use tokio::sync::{mpsc, RwLock};
use common::app::app_handle;

const DEFAULT_BUFFER_SIZE: usize = 32;

#[derive(Serialize, Deserialize, Debug, Clone, Copy)]
pub enum McpCommand {
    Start,
    Stop,
    Restart,
}

#[derive(Debug, Clone)]
pub struct McpServerController {
    command_tx: mpsc::Sender<McpCommand>,
    status: Arc<RwLock<McpServerStatus>>,
}

impl McpServerController {
    pub fn new() -> (Self, mpsc::Receiver<McpCommand>) {
        let (command_tx, command_rx) = mpsc::channel(DEFAULT_BUFFER_SIZE);
        let controller = Self {
            command_tx,
            status: Arc::new(Default::default()),
        };
        (controller, command_rx)
    }

    // Tauri commands call these methods
    pub async fn start(&self) -> Result<(), String> {
        self.command_tx
            .send(McpCommand::Start)
            .await
            .map_err(|e| format!("Failed to send start command: {}", e))
    }

    pub async fn stop(&self) -> Result<(), String> {
        self.command_tx
            .send(McpCommand::Stop)
            .await
            .map_err(|e| format!("Failed to send stop command: {}", e))
    }

    pub async fn restart(&self) -> Result<(), String> {
        self.command_tx
            .send(McpCommand::Restart)
            .await
            .map_err(|e| format!("Failed to send restart command: {}", e))
    }

    pub async fn get_status(&self) -> McpServerStatus {
        *self.status.read().await
    }

    pub async fn set_status(&self, status: McpServerStatus) {
        *self.status.write().await = status;
        let event = McpStatusChangeEvent { new_status: status };
        if let Err(why) = event.emit(app_handle()) {
            eprintln!("Failed to emit McpStatusChangeEvent: {}", why);
        }
    }
}
