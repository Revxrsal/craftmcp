use crate::events::runner::UserModuleLogEvent;
use crate::runner::types::{Capability, SidecarMessage};
use serde_json::Value;
use std::path::{Path, PathBuf};
use std::process::Stdio;

use crate::platform;
use anyhow::anyhow;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;

#[derive(Debug)]
pub struct Runner {
    code_path: PathBuf,
}

impl Runner {
    pub fn new(code_path: impl AsRef<Path>) -> Self {
        Self {
            code_path: code_path.as_ref().to_path_buf(),
        }
    }

    pub async fn execute(
        &self,
        params: Value,
        capabilities: &Vec<Capability>,
    ) -> Result<Value, String> {
        let mut sidecar = new_tokio_sidecar("node-runner").map_err(|e| e.to_string())?;

        #[cfg(target_os = "windows")]
        // 0x8000000 = CREATE_NO_WINDOW
        let sidecar = sidecar.creation_flags(0x8000000);

        // Build the command
        sidecar
            .arg("execute")
            .arg(&self.code_path)
            .arg(serde_json::to_string(&params).unwrap())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());

        for capability in capabilities {
            sidecar.arg("--cap").arg(capability.to_string());
        }

        let mut child = sidecar.spawn().map_err(|e| e.to_string())?;

        let stdout = child.stdout.take().unwrap();
        let stderr = child.stderr.take().unwrap();

        let mut stdout_reader = BufReader::new(stdout).lines();
        let mut stderr_reader = BufReader::new(stderr).lines();

        loop {
            tokio::select! {
                // Read stdout lines
                line = stdout_reader.next_line() => {
                    match line {
                        Ok(Some(line)) => {
                            if line.trim().is_empty() { continue; }
                            let msg: SidecarMessage = match serde_json::from_str(&line) {
                                Ok(m) => m,
                                Err(e) => return Err(format!("Invalid JSON: {e}\n{line}")),
                            };
                            match msg {
                                SidecarMessage::Log { level, payload } => {
                                    #[cfg(feature = "tauri")]
                                    {
                                        use tauri_specta::Event;
                                        println!("[USER MODULE] [{level}] {payload}");
                                        let event = UserModuleLogEvent { level, payload };
                                        let _ = event.emit(crate::app::app_handle());
                                    }
                                }
                                SidecarMessage::Return { payload } => {
                                    // Wait for child to exit before returning
                                    let _ = child.wait().await;
                                    return payload.to_result();
                                }
                            }
                        }
                        Ok(None) => break, // stdout closed
                        Err(e) => return Err(e.to_string()),
                    }
                }

                // Read stderr lines
                line = stderr_reader.next_line() => {
                    match line {
                        Ok(Some(line)) => {
                            if line.trim().is_empty() { continue; }
                            let msg: SidecarMessage = match serde_json::from_str(&line) {
                                Ok(m) => m,
                                Err(e) => return Err(format!("Invalid JSON: {e}\n{line}")),
                            };
                            match msg {
                                SidecarMessage::Log { level, payload } => {
                                    #[cfg(feature = "tauri")]
                                    {
                                        use tauri_specta::Event;
                                        eprintln!("[PANIC USER MODULE] [{level}] {payload}");
                                        let event = UserModuleLogEvent { level, payload };
                                        let _ = event.emit(crate::app::app_handle());
                                    }
                                }
                                SidecarMessage::Return { payload } => {
                                    // Wait for child to exit before returning
                                    let _ = child.wait().await;
                                    return payload.to_result();
                                }
                            }
                        }
                        Ok(None) => break, // stderr closed
                        Err(e) => return Err(e.to_string()),
                    }
                }
            }
        }

        let status = child.wait().await.map_err(|e| e.to_string())?;
        if !status.success() {
            return Err("Script exited with non-zero status".into());
        }

        Err("Script finished without returning a value".into())
    }

    pub async fn generate_schema(&self) -> Result<Value, String> {
        let mut sidecar = new_tokio_sidecar("node-runner").map_err(|e| e.to_string())?;
        #[cfg(target_os = "windows")]
        // 0x8000000 = CREATE_NO_WINDOW
        let sidecar = sidecar.creation_flags(0x8000000);

        let sidecar = sidecar.args(["schema", &self.code_path.to_string_lossy()]);
        let output = sidecar.output().await.map_err(|e| e.to_string())?;

        if !output.status.success() {
            return Err(String::from_utf8_lossy(&output.stderr).to_string());
        }
        let result: SidecarMessage =
            serde_json::from_slice(&output.stdout).map_err(|e| e.to_string())?;
        match result {
            SidecarMessage::Log { level, payload } => {
                panic!(
                    "Unexpected log message: {level}: {payload}. Please don't log anything in schema generation."
                );
            }
            SidecarMessage::Return { payload } => payload.to_result(),
        }
    }
}

fn relative_command_path(command: &Path) -> anyhow::Result<PathBuf> {
    match platform::current_exe()?.parent() {
        #[cfg(windows)]
        Some(exe_dir) => {
            let mut command_path = exe_dir.join(command);
            let already_exe = command_path.extension().is_some_and(|ext| ext == "exe");
            if !already_exe {
                // do not use with_extension to retain dots in the command filename
                command_path.as_mut_os_string().push(".exe");
            }
            Ok(command_path)
        }
        #[cfg(not(windows))]
        Some(exe_dir) => {
            let mut command_path = exe_dir.join(command);
            if command_path.extension().is_some_and(|ext| ext == "exe") {
                command_path.set_extension("");
            }
            Ok(command_path)
        }
        None => Err(anyhow!("Current exe has no parent")),
    }
}

pub fn new_tokio_sidecar<S: AsRef<Path>>(program: S) -> anyhow::Result<Command> {
    Ok(Command::new(relative_command_path(program.as_ref())?))
}
