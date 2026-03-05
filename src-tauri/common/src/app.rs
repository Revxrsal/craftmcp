use once_cell::sync::OnceCell;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

static APP_HANDLE: OnceCell<AppHandle> = OnceCell::new();

pub fn init_app_handle(app: AppHandle) {
    APP_HANDLE.set(app).expect("AppHandle already initialized");
}

pub fn app_handle() -> &'static AppHandle {
    APP_HANDLE.get().expect("AppHandle not initialized")
}

pub fn app_data_dir() -> PathBuf {
    app_handle()
        .path()
        .app_data_dir()
        .expect("app_data_dir not available")
}

pub fn actions_dir() -> PathBuf {
    app_data_dir().join("actions")
}
