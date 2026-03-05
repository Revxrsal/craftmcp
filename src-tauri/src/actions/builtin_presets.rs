use crate::actions::preset::PresetAction;
use once_cell::sync::Lazy;
use std::collections::BTreeMap;

pub struct PresetActionRegistry {
    presets: BTreeMap<String, PresetAction>,
}

impl PresetActionRegistry {
    pub fn new() -> Self {
        let mut registry = Self {
            presets: BTreeMap::new(),
        };
        registry.register(PresetAction {
            name: "Zip Folder".to_string(),
            description: "Zips entries in a directory".to_string(),
            code: include_str!("../../presets/zip-folder.ts").to_string(),
            scope_file_system: true,
            scope_internet: false,
            scope_shell: false,
            confirm_before_run: false,
        });
        registry.register(PresetAction {
            name: "Launch Application".to_string(),
            description: "Launches an application".to_string(),
            code: include_str!("../../presets/launch-application.ts").to_string(),
            scope_file_system: true,
            scope_internet: false,
            scope_shell: true,
            confirm_before_run: false,
        });
        registry.register(PresetAction {
            name: "Clear All Files With Extension".to_string(),
            description: "Deletes all files that have a specific extension".to_string(),
            code: include_str!("../../presets/clear-all-files-with-extension.ts").to_string(),
            scope_file_system: true,
            scope_internet: false,
            scope_shell: false,
            confirm_before_run: true,
        });
        registry
    }

    pub fn register(&mut self, preset: PresetAction) {
        self.presets.insert(preset.name.clone(), preset);
    }

    pub fn presets(&self) -> &BTreeMap<String, PresetAction> {
        &self.presets
    }
}

static REGISTRY: Lazy<PresetActionRegistry> = Lazy::new(|| PresetActionRegistry::new());

pub fn registry() -> &'static PresetActionRegistry {
    &REGISTRY
}
