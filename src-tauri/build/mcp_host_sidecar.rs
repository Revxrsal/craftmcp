use std::{env, fs};
use std::process::Command;
use crate::directories::{binaries_dir, project_dir};

pub fn bundle_mcp_host_sidecar() {
    let mcp_host = project_dir().join("mcp_host");
    let target_triple = env::var("TARGET").unwrap();

    // Build the 'mcp_host' crate
    let status = Command::new("cargo")
        .current_dir(&mcp_host)
        .args(&["build", "--release"])
        .status()
        .expect("Failed to build mcp_host crate");

    if !status.success() {
        panic!("Building mcp_host failed");
    }

    let build_dir = mcp_host.join("target").join("release");

    #[cfg(target_os = "windows")]
    let mcp_host_exe = build_dir.join("mcp_host.exe");

    #[cfg(not(target_os = "windows"))]
    let mcp_host_exe = build_dir.join("mcp_host");

    #[cfg(target_os = "windows")]
    let host_exe = binaries_dir().join(format!("mcp_host-{}.exe", target_triple));

    #[cfg(not(target_os = "windows"))]
    let host_exe = binaries_dir().join(format!("mcp_host-{}", target_triple));

    if mcp_host_exe.exists() {
        if let Err(e) = fs::copy(&mcp_host_exe, &host_exe) {
            panic!("failed to rename executable: {}", e);
        }
    } else {
        panic!("mcp_host wasn't built.")
    }
}
