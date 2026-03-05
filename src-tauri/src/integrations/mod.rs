use std::path::PathBuf;

pub mod client;
pub mod config;

pub fn mcp_host_path() -> anyhow::Result<PathBuf> {
    use anyhow::bail;
    use common::platform::current_exe;
    use std::fs::canonicalize;

    let exe = current_exe()?;
    if let Some(parent) = exe.parent() {
        #[cfg(target_os = "windows")]
        let path = parent.join("mcp_host.exe");

        #[cfg(not(target_os = "windows"))]
        let path = parent.join("mcp_host");

        let path = canonicalize(path)?;
        return Ok(path);
    }
    bail!("Parent not found")
}
