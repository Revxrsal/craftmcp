use crate::mcp::controller::{McpCommand, McpServerController};
use crate::mcp::status::McpServerStatus;
use common::server::CraftActionServer;
use once_cell::sync::OnceCell;
use rmcp::transport::streamable_http_server::session::local::LocalSessionManager;
use rmcp::transport::{StreamableHttpServerConfig, StreamableHttpService};
use std::net::SocketAddr;
use std::str::FromStr;
use tokio::task::JoinHandle;
use tokio_util::sync::CancellationToken;

static CONTROLLER: OnceCell<McpServerController> = OnceCell::new();

pub async fn run_sse_mcp_server(port: u16) {
    let (controller, mut rx) = McpServerController::new();
    CONTROLLER
        .set(controller.clone())
        .expect("MCP Server Controller already initialized");
    if let Err(why) = controller.start().await {
        eprintln!("Failed to start MCP server: {why}")
    }

    let address = format!("127.0.0.1:{port}");
    let mut ct = CancellationToken::new();

    let mut running_server: Option<JoinHandle<()>> = None;
    while let Some(command) = rx.recv().await {
        match command {
            McpCommand::Start => {
                if running_server.is_some() {
                    eprintln!("Server already running");
                    continue;
                }
                controller.set_status(McpServerStatus::Starting).await;
                let handle = start_http_server(&controller, &ct, &address);
                running_server = Some(handle);
            }
            McpCommand::Stop => {
                if let Some(handle) = running_server.take() {
                    controller.set_status(McpServerStatus::Stopping).await;
                    ct.cancel();
                    let _ = handle.await;
                    controller.set_status(McpServerStatus::Stopped).await;
                    ct = CancellationToken::new();
                }
            }
            McpCommand::Restart => {
                // Stop first
                if let Some(handle) = running_server.take() {
                    controller.set_status(McpServerStatus::Stopping).await;
                    ct.cancel();
                    let _ = handle.await;
                    tokio::time::sleep(tokio::time::Duration::from_millis(500)).await;
                }

                // Then start
                controller.set_status(McpServerStatus::Starting).await;
                let handle = start_http_server(&controller, &ct, &address);
                running_server = Some(handle);
            }
        }
    }
}

pub fn mcp_controller() -> &'static McpServerController {
    CONTROLLER
        .get()
        .expect("MCP Server Controller not initialized")
}

pub fn mcp_controller_option() -> Option<&'static McpServerController> {
    CONTROLLER.get()
}

fn start_http_server(
    controller: &McpServerController,
    cancellation_token: &CancellationToken,
    address: &str,
) -> JoinHandle<()> {
    let address = SocketAddr::from_str(address).unwrap();
    let cancellation_token = cancellation_token.clone();
    let controller_clone = controller.clone();
    tokio::task::spawn_local(async move {
        controller_clone.set_status(McpServerStatus::Running).await;
        let tcp_listener = tokio::net::TcpListener::bind(address).await.unwrap();
        let service = StreamableHttpService::new(
            || Ok(CraftActionServer::new()),
            LocalSessionManager::default().into(),
            StreamableHttpServerConfig {
                cancellation_token: cancellation_token.clone(),
                ..Default::default()
            },
        );
        let router = axum::Router::new().nest_service("/mcp", service);
        let _ = axum::serve(tcp_listener, router)
            .with_graceful_shutdown(cancellation_token.cancelled_owned())
            .await;
        controller_clone.set_status(McpServerStatus::Stopped).await;
    })
}
