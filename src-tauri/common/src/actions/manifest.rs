use serde::{Deserialize, Serialize};
use specta::Type;

#[derive(Debug, Serialize, Deserialize, Type, Clone)]
pub struct ActionManifest {
    pub id: String,
    pub slug: String,

    pub name: String,
    pub description: String,

    pub exposed: bool,

    pub scope_file_system: bool,
    pub scope_internet: bool,
    pub scope_shell: bool,

    pub confirm_before_run: bool,
}
