#![allow(async_fn_in_trait)]

pub mod actions;
pub mod ai;
pub mod chat;
pub mod commands;
pub mod encryption;
pub mod events;
pub mod http;
pub mod integrations;
pub mod mcp;
pub mod runtime;
pub mod settings;
pub mod setup;
pub mod window;

use crate::commands::{
    action::*, chat::*, font::*, log::*, mcp::*, node::*, settings::*, theme::*, utils::*,
};
use crate::events::{chat::*, mcp::*, settings::*};
use crate::window::open_main_window;
use common::events::runner::*;
use runtime::on_app_run;
use tauri_plugin_autostart::MacosLauncher;
use tauri_specta::{collect_commands, collect_events, ErrorHandlingMode};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub async fn run() {
    let builder = tauri_specta::Builder::<tauri::Wry>::new()
        .commands(collect_commands![
            get_settings,
            set_settings,
            reveal_file,
            open_file,
            open_url,
            toggle_fullscreen,
            open_vs_code,
            import_data,
            export_data,
            set_window_color_mac,
            log_io,
            get_all_fonts,
            get_mono_fonts,
            get_actions,
            apply_patch,
            create_action,
            create_action_from_preset,
            get_presets,
            delete_action,
            update_manifest,
            save_code,
            read_code,
            get_params_schema,
            execute_user_script,
            get_api_types,
            mcp_start,
            mcp_stop,
            mcp_restart,
            mcp_status,
            register_mcp,
            get_mcp_config,
            push_message,
            update_patch_status,
            request_response,
            delete_chat,
            load_chat
        ])
        .events(collect_events![
            SettingsUpdatedFromBackendEvent,
            UserModuleLogEvent,
            McpStatusChangeEvent,
            ChatStreamDoneEvent,
            ChatMarkdownDeltaEvent,
            ChatStreamErrorEvent,
            ChatDiffProposedEvent,
        ])
        .error_handling(ErrorHandlingMode::Result);

    #[cfg(debug_assertions)] // <- Only export on non-release builds
    builder
        .export(
            specta_typescript::Typescript::default()
                .header("// @ts-nocheck")
                .bigint(specta_typescript::BigIntExportBehavior::String),
            "../src/gen/bindings.ts",
        )
        .expect("Failed to export typescript bindings");

    let app = tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]),
        ))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_store::Builder::new().build());

    #[cfg(debug_assertions)]
    let app = app.plugin(tauri_plugin_devtools::init());

    #[cfg(not(debug_assertions))]
    let app = app.plugin(
        tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Debug)
            .target(tauri_plugin_log::Target::new(
                tauri_plugin_log::TargetKind::LogDir {
                    file_name: Some("logs".to_string()),
                },
            ))
            .filter(|metadata| can_log(metadata))
            .build(),
    );

    #[cfg(not(debug_assertions))]
    let app = app.plugin({
        let plugin = tauri_plugin_prevent_default::Builder::new();
        #[cfg(target_os = "windows")]
        let plugin = plugin.platform(tauri_plugin_prevent_default::PlatformOptions {
            general_autofill: false,
            password_autosave: false,
        });
        plugin.build()
    });

    let app = app
        .plugin(tauri_plugin_single_instance::init(|_app, _args, _cwd| {
            open_main_window();
        }))
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_window_state::Builder::new().build())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(builder.invoke_handler())
        .setup(move |app| {
            common::app::init_app_handle(app.handle().clone());
            builder.mount_events(app);
            setup::setup(app)
        });
    let res = app.build(tauri::generate_context!());
    match res {
        Ok(app) => {
            app.run(on_app_run);
        }
        Err(why) => {
            native_dialog::MessageDialog::new()
                .set_type(native_dialog::MessageType::Error)
                .set_title("Failed to start Craft")
                .set_text(&format!("Error: {:?}", why))
                .show_alert()
                .unwrap();
        }
    }
}

#[cfg(not(debug_assertions))]
const NOISY_TARGETS: &[&'static str] = &[
    "hyper",
    "hyper_util",
    "reqwest",
    "h2",
    "js",
    "rp_supabase_realtime",
];

#[cfg(not(debug_assertions))]
fn can_log(metadata: &log::Metadata) -> bool {
    if matches!(metadata.level(), log::Level::Debug) {
        return !NOISY_TARGETS
            .iter()
            .any(|prefix| metadata.target().starts_with(prefix));
    }
    if metadata.target() == "js" {
        // we render these ourselves
        return false;
    }
    true
}
