use crate::directories::{binaries_dir, runner_dir};
use crate::util::{latest_ts_timestamp, pkg};
use std::fs;
use std::path::absolute;

pub fn create_executable_runner() {
    // Define target platforms and their suffixes
    let last_edit = latest_ts_timestamp(&runner_dir());

    // Build for each target
    for (pkg_target, rust_target) in targets() {
        let output_name = format!("node-runner-{}", rust_target);
        let output_path = binaries_dir().join(&output_name);
        if output_path.exists() {
            let binary_modified = fs::metadata(&output_path).and_then(|m| m.modified()).ok();

            if let (Some(runner_time), Some(binary_time)) = (last_edit, binary_modified) {
                if binary_time > runner_time {
                    println!(
                        "cargo:warning=Skipping {} (already up to date)",
                        output_name
                    );
                    continue;
                } else {
                    println!("cargo:warning=Building runner for {}...", pkg_target);
                }
            }
        }

        let pkg_status = pkg()
            .arg("dist/index.js")
            .arg("-t")
            .arg(pkg_target)
            .arg("--assets")
            .arg("dist/api/**/*.js")
            .arg("-o")
            .arg(&absolute(output_path).unwrap())
            .current_dir(&runner_dir())
            .status();

        match pkg_status {
            Ok(status) if status.success() => {
                println!("cargo:warning=Successfully built {}", output_name);
            }
            Ok(status) => {
                eprintln!(
                    "cargo:warning=pkg failed for {} with exit code: {:?}",
                    pkg_target,
                    status.code()
                );
            }
            Err(e) => {
                panic!(
                    "Failed to execute 'pkg' for {}: {}\n\
         Make sure it is installed and in PATH:\n\
         npm install -g pkg",
                    pkg_target, e
                );
            }
        }
    }
}

fn targets() -> Vec<(&'static str, &'static str)> {
    #[cfg(target_os = "windows")]
    return vec![("node18-win-x64", "x86_64-pc-windows-msvc.exe")];

    #[cfg(target_os = "macos")]
    return vec![
        ("node18-macos-x64", "x86_64-apple-darwin"),
        ("node18-macos-arm64", "aarch64-apple-darwin"),
    ];

    #[cfg(target_os = "linux")]
    return vec![
        ("node18-linux-x64", "x86_64-unknown-linux-gnu"),
        ("node18-linux-arm64", "aarch64-unknown-linux-gnu"),
    ];
}
