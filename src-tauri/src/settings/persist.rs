use common::app::app_data_dir;
use common::editor::file_saver;
use crate::encryption::encryptor;
use crate::settings::AppSettings;
use once_cell::sync::Lazy;
use std::fs::create_dir;
use std::ops::Deref;
use tokio::sync::RwLock;

static APP_SETTINGS: Lazy<RwLock<AppSettings>> =
    Lazy::new(|| RwLock::new(read_settings().unwrap_or_default()));

pub fn settings() -> &'static RwLock<AppSettings> {
    &APP_SETTINGS
}

pub async fn save_settings() -> std::io::Result<()> {
    let app_data_dir = app_data_dir();
    if !app_data_dir.exists() {
        create_dir(&app_data_dir)?;
    }
    let path = if cfg!(debug_assertions) {
        app_data_dir.join("app_data.debug.json")
    } else {
        app_data_dir.join("app_data.dat")
    };
    let settings = settings().read().await;
    let content = serde_json::to_vec(settings.deref())?;
    let content = encryptor().encrypt(content.as_slice()).unwrap();
    file_saver().put(path, content);
    Ok(())
}

pub fn read_settings() -> Option<AppSettings> {
    let app_data_dir = app_data_dir();
    let path = if cfg!(debug_assertions) {
        app_data_dir.join("app_data.debug.json")
    } else {
        app_data_dir.join("app_data.dat")
    };
    if !path.exists() {
        return None;
    }
    let content = std::fs::read(path).unwrap();
    let content = encryptor().decrypt(&content).unwrap();
    Some(serde_json::from_slice(content.as_slice()).unwrap_or_default())
}
