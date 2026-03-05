use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, specta::Type, Clone, Debug, Copy)]
pub enum AppSettingsVersion {
    V1,
}

impl AppSettingsVersion {
    pub fn latest() -> AppSettingsVersion {
        AppSettingsVersion::V1
    }
}
