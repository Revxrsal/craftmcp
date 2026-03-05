#[cfg(target_os = "macos")]
use objc2::rc::Retained;
#[cfg(target_os = "macos")]
use objc2_app_kit::NSWindow;
use serde::{Deserialize, Serialize};
use specta::{specta, Type};
use tauri::command;

#[derive(Serialize, Deserialize, Debug, Clone, Copy, PartialEq, Type)]
pub struct RgbaColor {
    r: u8,
    g: u8,
    b: u8,
    a: f32,
}

#[command]
#[specta]
#[allow(unused_variables)]
pub fn set_window_color_mac(color: RgbaColor) {
    #[cfg(target_os = "macos")]
    {
        use tauri::Manager;
        if let Some(main) = common::app::app_handle().get_webview_window("main") {
            let ns_window = main.ns_window().unwrap();
            unsafe {
                let ns_window = retained_window_from_c_void(ns_window);
                if let Some(ns_window) = ns_window {
                    use objc2_app_kit::NSColor;

                    let bg_color = NSColor::colorWithRed_green_blue_alpha(
                        (color.r as f64) / 255.0,
                        (color.g as f64) / 255.0,
                        (color.b as f64) / 255.0,
                        color.a as f64,
                    );
                    ns_window.setBackgroundColor(Some(&bg_color));
                }
            }
        }
    }
}

#[cfg(target_os = "macos")]
unsafe fn retained_window_from_c_void(ptr: *mut std::ffi::c_void) -> Option<Retained<NSWindow>> {
    use objc2_app_kit::NSWindow;

    if ptr.is_null() {
        return None;
    }
    let win: *mut NSWindow = ptr.cast();
    // Retain to make sure Rust side owns a reference
    Retained::retain(win)
}
