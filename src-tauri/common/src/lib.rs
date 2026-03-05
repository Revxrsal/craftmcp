pub mod actions;
#[cfg(feature = "tauri")]
pub mod app;
pub mod editor;
pub mod events;
pub mod platform;
pub mod runner;
pub mod server;

use std::path::PathBuf;

pub const IDENTIFIER: &'static str = "net.kasasbeh.craft";
pub const APP_NAME: &'static str = "Craft";

pub fn app_data_dir() -> PathBuf {
    dirs_next::data_dir().unwrap().join(IDENTIFIER)
}

pub fn actions_dir() -> PathBuf {
    app_data_dir().join("actions")
}
