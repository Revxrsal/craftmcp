use specta::specta;
use std::process::Command;
use tauri::{command, WebviewWindow};

#[command]
#[specta]
pub async fn open_url(url: String) -> Result<(), String> {
    opener::open_browser(url).map_err(|e| e.to_string())
}

#[command]
#[specta]
pub async fn reveal_file(path: String) -> Result<(), String> {
    opener::reveal(path).map_err(|e| e.to_string())
}

#[command]
#[specta]
pub async fn open_file(path: String) -> Result<(), String> {
    opener::open(path).map_err(|e| e.to_string())
}

#[command]
#[specta]
pub async fn toggle_fullscreen(window: WebviewWindow) -> Result<(), ()> {
    let full_screen = window.is_fullscreen().unwrap_or_default();
    window.set_fullscreen(!full_screen).unwrap();
    Ok(())
}

#[command]
#[specta]
pub async fn open_vs_code(path: String) -> Result<(), String> {
    let result = if cfg!(target_os = "macos") {
        Command::new("open")
            .args(["-a", "Visual Studio Code", &path])
            .spawn()
    } else if cfg!(target_os = "windows") {
        Command::new("powershell")
            .args([
                "-NoProfile",
                "-WindowStyle",
                "Hidden",
                "-Command",
                &format!("Start-Process code \"{}\"", path),
            ])
            .spawn()
    } else {
        Command::new("xdg-open").arg(&path).spawn()
    };

    result.map_err(|e| format!("Could not open VS Code: {e}"))?;
    Ok(())
}
