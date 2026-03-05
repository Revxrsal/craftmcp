use crate::actions::manifest::ActionManifest;
use crate::actions::slug::slugify;
use crate::actions::{Action, ActionId};
use crate::actions_dir;
use dashmap::DashMap;
use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use tokio::sync::{RwLock, RwLockReadGuard};
use uuid::Uuid;

const DEFAULT_ACTION_TEMPLATE: &str = include_str!("action-template.ts");

pub struct ActionRepository {
    root_directory: PathBuf,
    actions: RwLock<Vec<Action>>,
    schema_cache: DashMap<ActionId, Value>,
}

impl ActionRepository {
    pub fn new(actions_root: &PathBuf) -> anyhow::Result<Self> {
        let actions = load_actions(actions_root)?;
        Ok(Self {
            root_directory: actions_root.clone(),
            actions: RwLock::new(actions),
            schema_cache: DashMap::new(),
        })
    }

    pub async fn create(&self, action_name: &str) -> anyhow::Result<Action> {
        let action = create_action(&self.root_directory, action_name)?;

        // acquire write lock to push the new action
        let mut actions = self.actions.write().await;
        actions.push(action.clone());

        Ok(action)
    }

    pub async fn action(&self, id: &ActionId) -> Option<Action> {
        let actions = self.actions.read().await;
        actions.iter().find(|a| a.id == *id).cloned()
    }

    pub async fn push_action(&self, action: Action) {
        let mut actions = self.actions.write().await;
        actions.push(action);
    }

    pub async fn action_mut<F, R>(&self, id: &ActionId, f: F) -> Option<R>
    where
        F: FnOnce(&mut Action) -> R,
    {
        let mut actions = self.actions.write().await;
        if let Some(action) = actions.iter_mut().find(|a| a.id == *id) {
            Some(f(action))
        } else {
            None
        }
    }

    pub async fn delete(&self, id: &ActionId) -> anyhow::Result<Option<ActionId>> {
        let mut actions = self.actions.write().await;
        if let Some(pos) = actions.iter().position(|action| action.id == *id) {
            let action = actions.remove(pos);
            action.delete_files()?;
            return Ok(Some(action.id));
        }
        Ok(None)
    }

    pub async fn actions(&self) -> RwLockReadGuard<'_, Vec<Action>> {
        self.actions.read().await
    }

    pub fn root_directory(&self) -> &PathBuf {
        &self.root_directory
    }

    pub async fn cache_schema(&self) {
        for action in { self.actions.read().await }.iter() {
            let schema = action.schema().await;
            if let Err(why) = schema {
                eprintln!(
                    "Failed to generate schema for action {}: {}",
                    action.id, why
                );
                continue;
            }
            self.schema_cache.insert(action.id.clone(), schema.unwrap());
        }
    }

    pub fn schema_cache(&self) -> &DashMap<ActionId, Value> {
        &self.schema_cache
    }

    pub fn invalidate_schema(&self, id: &ActionId) {
        self.schema_cache.remove(id);
    }

    pub async fn get_schema(&self, action: &Action) -> Result<Value, String> {
        if let Some(cached_value) = self.schema_cache.get(&action.id) {
            return Ok(cached_value.value().clone());
        }
        let schema = action.schema().await?;
        self.schema_cache.insert(action.id.clone(), schema.clone());
        Ok(schema)
    }

    pub async fn reload(&self) -> anyhow::Result<()> {
        let new_actions = load_actions(&self.root_directory)?;

        // replace the Vec in one write lock acquisition
        {
            let mut actions = self.actions.write().await;
            *actions = new_actions;
        }

        // cache schema async work outside of lock
        self.cache_schema().await;

        Ok(())
    }
}

impl Default for ActionRepository {
    fn default() -> Self {
        ActionRepository {
            root_directory: actions_dir(),
            actions: RwLock::new(Vec::new()),
            schema_cache: DashMap::new(),
        }
    }
}

fn load_actions(actions_root: &PathBuf) -> anyhow::Result<Vec<Action>> {
    let mut actions = Vec::new();

    for entry in fs::read_dir(actions_root)? {
        let entry = entry?;
        if !entry.file_type()?.is_dir() {
            continue;
        }

        let dir = entry.path();
        let manifest_path = dir.join("action-manifest.json");
        let code_path = dir.join("action.ts");

        if !manifest_path.exists() || !code_path.exists() {
            continue; // or warn
        }

        let manifest: ActionManifest = serde_json::from_str(&fs::read_to_string(&manifest_path)?)?;

        actions.push(Action {
            id: ActionId(manifest.id.clone()),
            dir,
            manifest,
            code_path,
            manifest_path,
        });
    }

    Ok(actions)
}

pub fn create_action(actions_root: &PathBuf, name: &str) -> anyhow::Result<Action> {
    let id = Uuid::new_v4().to_string()[..6].to_string();
    let slug = slugify(name);

    let dir_name = format!("{}__{}", slug, id);
    let dir = actions_root.join(dir_name);

    fs::create_dir_all(&dir)?;

    let manifest = ActionManifest {
        id: id.clone(),
        name: name.to_string(),
        slug,
        description: String::new(),
        exposed: true,
        scope_file_system: true,
        scope_internet: true,
        scope_shell: false,
        confirm_before_run: false,
    };

    let manifest_path = dir.join("action-manifest.json");
    let code_path = dir.join("action.ts");

    fs::write(&manifest_path, serde_json::to_string_pretty(&manifest)?)?;
    fs::write(&code_path, DEFAULT_ACTION_TEMPLATE)?;

    Ok(Action {
        id: ActionId(id),
        dir,
        manifest,
        code_path,
        manifest_path,
    })
}
