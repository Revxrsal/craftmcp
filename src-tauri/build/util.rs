use globwalk::GlobWalkerBuilder;
use std::fs;
use std::path::PathBuf;
use std::process::Command;
use std::time::SystemTime;

pub fn npx() -> Command {
    if cfg!(target_os = "windows") {
        Command::new("npx.cmd")
    } else {
        Command::new("npx")
    }
}

pub fn pkg() -> Command {
    if cfg!(target_os = "windows") {
        Command::new("pkg.cmd")
    } else {
        Command::new("pkg")
    }
}

pub fn latest_ts_timestamp(runner_dir: &PathBuf) -> Option<SystemTime> {
    let mut latest: Option<SystemTime> = None;

    // Helper to update `latest` from a path
    let mut consider_path = |path: &std::path::Path| {
        if path.is_file() {
            if let Ok(modified) = fs::metadata(path).and_then(|m| m.modified()) {
                latest = Some(latest.map_or(modified, |l| l.max(modified)));
            }
        }
    };

    // 1. Direct .ts children
    if let Ok(entries) = fs::read_dir(runner_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().map(|ext| ext == "ts").unwrap_or(false) {
                consider_path(&path);
            }
        }
    }

    // 2. /api/**/*.ts recursively
    let api_dir = runner_dir.join("api");
    if api_dir.is_dir() {
        if let Ok(walker) = GlobWalkerBuilder::from_patterns(&api_dir, &["**/*.ts"]).build() {
            for entry in walker.filter_map(Result::ok) {
                consider_path(entry.path());
            }
        }
    }

    // 3. Specific config files in runner_dir
    for file in ["package.json", "tsconfig.json", "tsconfig.types.json"] {
        consider_path(&runner_dir.join(file));
    }

    latest
}
