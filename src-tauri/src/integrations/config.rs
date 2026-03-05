use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use specta::Type;

#[derive(Serialize, Deserialize, Type, Clone, Debug)]
#[serde(untagged)]
pub enum McpServerConfig {
    Stdio(StdioConfig),
    Remote(RemoteConfig),
}

#[derive(Serialize, Deserialize, Type, Clone, Debug)]
pub struct StdioConfig {
    pub command: PathBuf,
    #[serde(default)]
    pub args: Vec<String>,
    #[serde(default)]
    pub env: HashMap<String, String>,
}

#[derive(Serialize, Deserialize, Type, Clone, Debug)]
pub struct RemoteConfig {
    /// The URL endpoint - can be "url" or "serverUrl"
    #[serde(alias = "serverUrl")]
    pub url: String,

    /// Optional headers for authentication
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub headers: Option<HashMap<String, String>>,
}

impl McpServerConfig {
    /// Create a stdio config for local binary
    pub fn stdio(command: PathBuf) -> Self {
        Self::Stdio(StdioConfig {
            command,
            args: Vec::new(),
            env: HashMap::new(),
        })
    }

    /// Create a stdio config with args
    pub fn stdio_with_args(command: PathBuf, args: Vec<String>) -> Self {
        Self::Stdio(StdioConfig {
            command,
            args,
            env: HashMap::new(),
        })
    }

    /// Create a remote HTTP/SSE config
    pub fn remote(url: String) -> Self {
        Self::Remote(RemoteConfig { url, headers: None })
    }
}
