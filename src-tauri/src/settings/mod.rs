pub mod persist;
pub mod version;

use crate::ai::model::ChatModel;
use crate::settings::version::AppSettingsVersion;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use specta::Type;

#[derive(Clone, Serialize, Deserialize, Debug, Type)]
pub struct AppSettings {
    pub version: AppSettingsVersion,
    pub code_font: String,
    pub code_font_size: u16,
    pub line_height: f32,
    pub run_on_startup: bool,
    pub run_mcp_server_on_startup: bool,
    pub kb_new_action: String,
    pub kb_run_action: String,
    pub kb_format_code: String,
    pub kb_expand_selection: String,
    pub kb_shrink_selection: String,
    pub kb_delete_line: String,
    pub prettier_enabled: bool,
    pub prettier_config: Value,
    pub chat_models: Vec<ChatModel>,
}

impl Default for AppSettings {
    fn default() -> Self {
        AppSettings {
            version: AppSettingsVersion::latest(),
            code_font: "JetBrains Mono".to_string(),
            code_font_size: 13,
            line_height: 1.5,
            run_on_startup: true,
            run_mcp_server_on_startup: true,
            kb_new_action: "Ctrl+N".to_string(),
            kb_run_action: "Ctrl+R".to_string(),
            kb_format_code: "Ctrl+Alt+L".to_string(),
            kb_expand_selection: "Ctrl+W".to_string(),
            kb_shrink_selection: "Ctrl+Shift+W".to_string(),
            kb_delete_line: "Ctrl+Y".to_string(),
            prettier_enabled: true,
            prettier_config: json!({
                "semi": true,
                "singleQuote": true,
                "tabWidth": 2,
                "trailingComma": "es5",
            }),
            chat_models: vec![],
        }
    }
}
