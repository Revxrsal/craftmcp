pub mod manifest;
pub mod repository;
pub mod slug;

use crate::actions::manifest::ActionManifest;
use crate::actions::repository::ActionRepository;
use crate::actions_dir;
use crate::editor::file_saver;
use crate::runner::sidecar::Runner;
use crate::runner::types::Capability;
use once_cell::sync::Lazy;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use specta::Type;
use std::fmt::{Display, Formatter};
use std::fs::*;
use std::io::Write;
use std::path::PathBuf;
use std::sync::Arc;

static REPOSITORY: Lazy<Arc<ActionRepository>> = Lazy::new(|| {
    let dir = actions_dir();
    if !dir.exists() {
        create_dir_all(&dir).unwrap();
    }
    Arc::from(ActionRepository::new(&dir).unwrap())
});

#[derive(Debug, Clone, PartialEq, Eq, Hash, Type, Serialize, Deserialize)]
pub struct ActionId(pub String);

impl Display for ActionId {
    fn fmt(&self, f: &mut Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.0.to_string())
    }
}

#[derive(Debug, Clone, Type, Serialize, Deserialize)]
pub struct Action {
    pub id: ActionId,
    pub dir: PathBuf,

    pub manifest: ActionManifest,

    pub code_path: PathBuf,
    pub manifest_path: PathBuf,
}

impl Action {
    pub fn save_manifest(&mut self) -> anyhow::Result<()> {
        let tmp_path = self.manifest_path.with_extension("json.tmp");

        let json = serde_json::to_vec_pretty(&self.manifest)?;

        {
            let mut file = File::create(&tmp_path)?;
            file.write_all(&json)?;
            file.sync_all()?;
        }

        rename(tmp_path, &self.manifest_path)?;

        let dir_name = format!("{}__{}", self.manifest.slug, self.id.0);
        let new_dir = actions_dir().join(dir_name);
        if !self.dir.eq(&new_dir) {
            rename(&self.dir, &new_dir)?;
            self.manifest_path = new_dir.join("action-manifest.json");
            self.code_path = new_dir.join("action.ts");
            self.dir = new_dir;
        }
        Ok(())
    }

    pub fn read_code(&self) -> anyhow::Result<String> {
        let latest = file_saver().latest(&self.code_path)?;
        Ok(String::from_utf8(latest)?)
    }

    pub fn write_code(&self, code: &str) -> anyhow::Result<()> {
        file_saver().put(&self.code_path, code.as_bytes().to_vec());
        Ok(())
    }

    pub fn delete_files(&self) -> anyhow::Result<()> {
        remove_dir_all(&self.dir)?;
        Ok(())
    }

    pub fn capabilities(&self) -> Vec<Capability> {
        let mut cap = vec![];
        if self.manifest.scope_file_system {
            cap.push(Capability::FileSystem);
        }
        if self.manifest.scope_internet {
            cap.push(Capability::Internet);
        }
        if self.manifest.scope_shell {
            cap.push(Capability::Shell);
        }
        cap.push(Capability::Os);
        cap
    }

    pub async fn schema(&self) -> Result<Value, String> {
        let runner = Runner::new(&self.code_path);
        runner.generate_schema().await
    }

    pub async fn execute(&self, parameters: Value) -> Result<Value, String> {
        let runner = Runner::new(&self.code_path);
        runner.execute(parameters, &self.capabilities()).await
    }
}

pub fn action_repository() -> &'static ActionRepository {
    &REPOSITORY
}
