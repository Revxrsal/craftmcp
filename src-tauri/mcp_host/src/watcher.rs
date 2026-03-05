use common::actions::action_repository;
use common::server::notify_tools_changed;
use notify::EventKind;
use notify_debouncer_full::notify::RecursiveMode::Recursive;
use notify_debouncer_full::{new_debouncer, DebounceEventResult};
use std::path::PathBuf;
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::Notify;

pub async fn watch_directory_changes(directory: PathBuf) -> anyhow::Result<()> {
    let notify = Arc::new(Notify::new());

    let notify_clone = Arc::clone(&notify);
    // Select the recommended watcher for debouncer.
    // Using a callback here, could also be a channel.
    let mut debouncer = new_debouncer(
        Duration::from_secs(1),
        None,
        move |result: DebounceEventResult| {
            let notify = notify_clone.clone();
            match result {
                Ok(events) => {
                    for event in events {
                        match event.kind {
                            EventKind::Modify(_) | EventKind::Create(_) | EventKind::Remove(_) => {
                                notify.notify_one();
                                break;
                            }
                            _ => {}
                        }
                    }
                }
                Err(errors) => errors.iter().for_each(|error| eprintln!("{error:?}")),
            }
        },
    )?;

    // Watch the directory recursively
    debouncer
        .watch(&directory, Recursive)
        .expect("Failed to watch directory");

    // Process events
    loop {
        notify.notified().await;
        notify_tools_changed();

        let repository = action_repository();
        if let Err(e) = repository.reload().await {
            eprintln!("Failed to reload repository: {}", e);
        }
    }
}
