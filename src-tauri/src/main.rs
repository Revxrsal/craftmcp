// Allows async functions in traits
#![allow(async_fn_in_trait)]
// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[tokio::main]
async fn main() {
    std::panic::set_hook(Box::new(|info| {
        // Extract panic message
        let msg = if let Some(s) = info.payload().downcast_ref::<&str>() {
            (*s).to_string()
        } else if let Some(s) = info.payload().downcast_ref::<String>() {
            s.clone()
        } else {
            "Unknown panic payload".to_string()
        };

        // Extract location if available
        let location = info
            .location()
            .map(|l| format!("{}:{}", l.file(), l.line()))
            .unwrap_or_else(|| "unknown location".to_string());

        // Force capture a backtrace
        let bt = std::backtrace::Backtrace::force_capture();

        // Log everything
        tracing::error!("Panicked at {}: {}\nBacktrace:\n{:?}", location, msg, bt);

        // Optional: show dialog (maybe omit backtrace in UI, just message)
        let _ = native_dialog::MessageDialog::new()
            .set_type(native_dialog::MessageType::Error)
            .set_title("An error occurred while starting Craft")
            .set_text(&format!("{}\n\nSee logs for details.", msg))
            .show_alert();
    }));

    app_lib::run().await;
}
