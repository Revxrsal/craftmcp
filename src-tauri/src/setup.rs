use crate::window::open_main_window;
use clap::Parser;
use tauri_plugin_store::StoreExt;

#[derive(Parser, Debug)]
pub struct Args {
    #[arg(short, long)]
    pub minimized: bool,
}

pub fn setup(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let args = Args::parse();

    let _ = app.handle().store("query-cache.json")?;
    if !args.minimized {
        open_main_window();
    }

    Ok(())
}
