use crate::integrations::client::{register_mcp_config, McpClient};
use crate::integrations::config::McpServerConfig;
use crate::integrations::mcp_host_path;
use crate::mcp::manager::{mcp_controller, mcp_controller_option};
use crate::mcp::status::McpServerStatus;
use serde::{Deserialize, Serialize};
use specta::{specta, Type};
use tauri::command;

#[command]
#[specta]
pub async fn mcp_start() -> Result<(), String> {
    mcp_controller().start().await
}

#[command]
#[specta]
pub async fn mcp_stop() -> Result<(), String> {
    mcp_controller().stop().await
}

#[command]
#[specta]
pub async fn mcp_restart() -> Result<(), String> {
    mcp_controller().restart().await
}

#[command]
#[specta]
pub async fn mcp_status() -> Result<McpServerStatus, String> {
    if let Some(controller) = mcp_controller_option() {
        return Ok(controller.get_status().await);
    }
    Ok(McpServerStatus::Stopped)
}

#[command]
#[specta]
pub async fn register_mcp(client: McpClient) -> Result<(), String> {
    register_mcp_config(client).map_err(|e| e.to_string())
}

#[derive(Serialize, Deserialize, Type, Debug, Clone, Copy)]
pub enum ConfigOption {
    Remote,
    Stdio,
}

#[command]
#[specta]
pub async fn get_mcp_config(option: ConfigOption) -> Result<McpServerConfig, String> {
    let config = match option {
        ConfigOption::Remote => McpServerConfig::remote("http://127.0.0.1:7981/mcp".into()),
        ConfigOption::Stdio => McpServerConfig::stdio(mcp_host_path().map_err(|e| e.to_string())?),
    };
    Ok(config)
}
