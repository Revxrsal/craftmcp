use crate::actions::builtin_presets::registry;
use common::actions::manifest::ActionManifest;
use common::actions::slug::slugify;
use serde::{Deserialize, Serialize};
use specta::Type;
use uuid::Uuid;

#[derive(Debug, Serialize, Deserialize, Type, Clone)]
pub struct PresetAction {
    pub name: String,
    pub description: String,
    pub code: String,
    pub scope_file_system: bool,
    pub scope_internet: bool,
    pub scope_shell: bool,
    pub confirm_before_run: bool,
}

impl PresetAction {
    pub fn get(key: &str) -> Option<&PresetAction> {
        registry().presets().get(key)
    }

    pub fn to_manifest(&self) -> ActionManifest {
        let id = Uuid::new_v4().to_string()[..6].to_string();
        let slug = slugify(self.name.as_str());
        ActionManifest {
            id,
            slug,
            name: self.name.clone(),
            description: self.description.clone(),
            exposed: true,
            scope_file_system: self.scope_file_system,
            scope_internet: self.scope_internet,
            scope_shell: self.scope_shell,
            confirm_before_run: self.confirm_before_run,
        }
    }
}
