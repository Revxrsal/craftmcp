use common::app::app_handle;
use tauri::Manager;

#[cfg(target_os = "macos")]
pub fn show_in_dock(visible: bool) {
    use tauri::ActivationPolicy;
    let policy = if visible {
        ActivationPolicy::Regular
    } else {
        ActivationPolicy::Accessory
    };
    app_handle().set_activation_policy(policy).unwrap();
}

pub fn open_main_window() {
    #[cfg(target_os = "macos")]
    show_in_dock(true);
    let window = if let Some(window) = app_handle().get_webview_window("main") {
        window
    } else {
        let url = tauri::WebviewUrl::default();
        let win_builder = tauri::WebviewWindowBuilder::new(app_handle(), "main", url)
            .title("Craft")
            .inner_size(1100.0, 600.0);

        // set transparent title bar only when building for macOS
        #[cfg(target_os = "macos")]
        let win_builder = win_builder.title_bar_style(tauri::TitleBarStyle::Transparent);

        win_builder
            .resizable(true)
            .visible(true)
            .fullscreen(false)
            .disable_drag_drop_handler()
            .build()
            .unwrap()
    };
    window.show().unwrap();
    window.set_focus().unwrap();
}
