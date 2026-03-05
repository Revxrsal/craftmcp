use dashmap::DashMap;
use once_cell::sync::Lazy;
use std::fs::canonicalize;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::Duration;
use tokio::task::AbortHandle;
use tokio::time::sleep;

static FILE_SAVER: Lazy<FileSaver> = Lazy::new(|| FileSaver::new(Duration::from_millis(500)));

/// Represents the latest content and pending debounced task for a file.
#[derive(Debug, Clone)]
struct FileEntry {
    abort_handle: Option<AbortHandle>,
    content: Arc<Vec<u8>>, // cloned once per update
}

#[derive(Debug)]
pub struct FileSaver {
    debounce: Duration,
    files: Arc<DashMap<PathBuf, FileEntry>>,
}

impl FileSaver {
    /// Create a new FileSaver with a debounce duration.
    pub fn new(duration: Duration) -> Self {
        Self {
            debounce: duration,
            files: Arc::new(DashMap::new()),
        }
    }

    /// Schedule a debounced write for a file.
    pub fn put(&self, path: impl AsRef<Path>, content: Vec<u8>) {
        let mut path = path.as_ref().to_owned();
        path = canonicalize(&path).unwrap_or(path);

        let content = Arc::new(content);
        let files = Arc::clone(&self.files);
        let debounce = self.debounce;
        let file_path = path.clone();

        // Abort any previous task for this file and insert the new entry
        let old_entry = self.files.insert(
            file_path.clone(),
            FileEntry {
                abort_handle: None,
                content: Arc::clone(&content),
            },
        );

        if let Some(entry) = old_entry {
            if let Some(handle) = entry.abort_handle {
                handle.abort();
            }
        }

        // Spawn debounced task
        let handle = tokio::spawn(async move {
            sleep(debounce).await;
            if let Some(entry) = files.get(&file_path) {
                let entry = entry.value();
                let content = Arc::clone(&entry.content);
                if !file_path.exists() {
                    if let Some(parent) = file_path.parent() {
                        if let Err(why) = tokio::fs::create_dir_all(parent).await {
                            eprintln!("Failed to create directory {}: {}", parent.display(), why);
                        }
                    }
                }
                if let Err(e) = tokio::fs::write(&file_path, &*content).await {
                    eprintln!("Failed to save file {}: {}", file_path.display(), e);
                }
            }
        })
        .abort_handle();

        // Update the entry with the new abort handle
        if let Some(mut entry) = self.files.get_mut(&path) {
            entry.abort_handle = Some(handle);
        }
    }

    /// Flush all pending writes asynchronously.
    pub async fn flush_async(&self) {
        for entry in self.files.iter() {
            let file_path = entry.key().clone();
            let entry = entry.value();
            let content = Arc::clone(&entry.content);

            // Cancel any pending task
            if let Some(handle) = &entry.abort_handle {
                handle.abort();
            }
            if !file_path.exists() {
                continue;
            }
            if let Err(e) = tokio::fs::write(&file_path, &*content).await {
                eprintln!("Failed to flush file {}: {}", file_path.display(), e);
            }
        }
    }

    /// Flush all pending writes synchronously.
    pub fn flush(&self) {
        for entry in self.files.iter() {
            let file_path = entry.key().clone();
            let entry = entry.value();
            let content = Arc::clone(&entry.content);

            // Cancel any pending task
            if let Some(handle) = &entry.abort_handle {
                handle.abort();
            }
            if !file_path.exists() {
                continue;
            }
            if let Err(e) = std::fs::write(&file_path, &*content) {
                eprintln!("Failed to flush file {}: {}", file_path.display(), e);
            }
        }
    }

    pub fn latest(&self, path: impl AsRef<Path>) -> anyhow::Result<Vec<u8>> {
        let mut path = path.as_ref().to_owned();
        path = canonicalize(&path).unwrap_or(path);
        let content = if let Some(entry) = self.files.get(&path) {
            (*entry.content).clone()
        } else {
            std::fs::read(&path)?
        };
        Ok(content)
    }
}

pub fn file_saver() -> &'static FileSaver {
    &FILE_SAVER
}
