use serde::{Deserialize, Serialize};
use serde_json::Value;
use specta::Type;
use std::fmt::Display;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub enum Capability {
    Internet,
    FileSystem,
    Os,
    Shell,
}

impl Display for Capability {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let str = match self {
            Capability::Internet => "Internet",
            Capability::FileSystem => "FileSystem",
            Capability::Os => "Os",
            Capability::Shell => "Shell",
        }
        .to_string();
        write!(f, "{}", str)
    }
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(untagged)]
pub enum IpcResult {
    Success { success: bool, result: Value },
    Failure { success: bool, error: String },
}

impl IpcResult {
    pub fn to_result(self) -> Result<Value, String> {
        match self {
            IpcResult::Success { result, .. } => Ok(result),
            IpcResult::Failure { error, .. } => Err(error),
        }
    }
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(tag = "type")]
pub enum SidecarMessage {
    Return { payload: IpcResult },
    Log { level: LogLevel, payload: Value },
}

#[derive(Debug, Serialize, Deserialize, Clone, Type)]
pub enum LogLevel {
    Info,
    Warn,
    Error,
    Debug,
    Success,
}

impl Display for LogLevel {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let str = match self {
            LogLevel::Info => "info".to_string(),
            LogLevel::Warn => "warn".to_string(),
            LogLevel::Error => "error".to_string(),
            LogLevel::Debug => "debug".to_string(),
            LogLevel::Success => "success".to_string(),
        };
        write!(f, "{}", str)
    }
}
