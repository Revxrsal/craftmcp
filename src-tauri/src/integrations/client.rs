use crate::integrations::config::{McpServerConfig};
use crate::integrations::mcp_host_path;
use anyhow::bail;
use dirs_next::{config_dir, home_dir};
use serde::{Deserialize, Serialize};
use serde_json::{to_string_pretty, Map, Value};
use specta::Type;
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, Type)]
pub enum McpClient {
    Claude,
    Windsurf,
}

impl McpClient {
    fn config_path(&self) -> anyhow::Result<PathBuf> {
        match self {
            McpClient::Claude => {
                let config_dir =
                    config_dir().ok_or_else(|| anyhow::anyhow!("Config directory not found"))?;
                Ok(config_dir.join("Claude").join("claude_desktop_config.json"))
            }
            McpClient::Windsurf => {
                let home_dir =
                    home_dir().ok_or_else(|| anyhow::anyhow!("Home directory not found"))?;
                Ok(home_dir
                    .join(".codeium")
                    .join("windsurf")
                    .join("mcp_config.json"))
            }
        }
    }

    fn display_name(&self) -> &'static str {
        match self {
            McpClient::Claude => "Claude Desktop",
            McpClient::Windsurf => "Windsurf",
        }
    }

    fn find_suitable_config(&self) -> anyhow::Result<McpServerConfig> {
        let config = match self {
            McpClient::Claude => McpServerConfig::stdio(mcp_host_path()?),
            McpClient::Windsurf => McpServerConfig::stdio(mcp_host_path()?),
        };
        Ok(config)
    }
}

pub fn register_mcp_config(client: McpClient) -> anyhow::Result<()> {
    let config_path = client.config_path()?;

    // Ensure parent directory exists
    if let Some(parent) = config_path.parent() {
        if !parent.exists() {
            bail!(
                "{} not installed (config directory not found)",
                client.display_name()
            );
        }
    }

    // Create config if it doesn't exist (mainly for Windsurf)
    if !config_path.exists() {
        let initial_config = serde_json::json!({
            "mcpServers": {}
        });
        fs::write(&config_path, to_string_pretty(&initial_config)?)?;
    }

    // Read existing config
    let config_content = fs::read_to_string(&config_path)?;
    let mut config: Value = serde_json::from_str(&config_content)?;

    // Get or create mcpServers object
    let config_obj = config
        .as_object_mut()
        .ok_or_else(|| anyhow::anyhow!("Config root is not an object"))?;

    let mcp_servers = config_obj
        .entry("mcpServers")
        .or_insert_with(|| Value::Object(Map::new()))
        .as_object_mut()
        .ok_or_else(|| anyhow::anyhow!("mcpServers is not an object"))?;

    // Add our server
    let stdio_config = client.find_suitable_config()?;

    mcp_servers.insert("craftmcp".to_string(), serde_json::to_value(stdio_config)?);

    // Write back
    fs::write(&config_path, to_string_pretty(&config)?)?;

    Ok(())
}
