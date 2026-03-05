use common::editor::file_saver;
use tauri::{AppHandle, Manager, RunEvent};

pub fn on_app_run(app_handle: &AppHandle, event: RunEvent) {
    match event {
        RunEvent::Ready => {
            #[cfg(not(debug_assertions))]
            spawn_mcp_thread();
        }
        RunEvent::ExitRequested { .. } => {
            file_saver().flush();
            #[cfg(target_os = "macos")]
            crate::window::show_in_dock(false);
            for (_label, window) in app_handle.webview_windows() {
                window.close().unwrap();
            }
        }
        _ => {}
    }
}

#[cfg(not(debug_assertions))]
fn spawn_mcp_thread() {
    use crate::mcp::manager::run_sse_mcp_server;
    use std::thread;
    use tokio::task::LocalSet;
    thread::Builder::new()
        .name("mcp-server".to_string())
        .spawn(|| {
            // Create a runtime pinned to this thread
            let rt = match tokio::runtime::Builder::new_current_thread()
                .enable_all()
                .build()
            {
                Ok(rt) => rt,
                Err(e) => {
                    eprintln!("Failed to create Tokio runtime for MCP server: {}", e);
                    return;
                }
            };

            let local = LocalSet::new();

            // Run your async server inside the runtime
            rt.block_on(local.run_until(async {
                run_sse_mcp_server(7981).await;
            }));
        })
        .expect("Failed to spawn MCP server thread");
}
