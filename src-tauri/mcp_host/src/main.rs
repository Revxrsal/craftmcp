pub mod watcher;

use crate::watcher::watch_directory_changes;
use common::actions::action_repository;
use common::actions_dir;
use common::server::CraftActionServer;
use rmcp::transport::stdio;
use rmcp::ServiceExt;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let repository = action_repository();
    repository.cache_schema().await;

    tokio::spawn(async move {
        if let Err(why) = watch_directory_changes(actions_dir()).await {
            eprintln!("Failed to watch actions directory: {}", why);
        }
    });

    let server = CraftActionServer::new();
    let service = server.serve(stdio()).await?;
    service.waiting().await?;

    Ok(())
}
