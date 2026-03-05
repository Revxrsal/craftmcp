use crate::actions::action_repository;
use once_cell::sync::Lazy;
use rmcp::model::{
    CallToolRequestParams, CallToolResult, Content, Extensions, Implementation,
    InitializeRequestParams, InitializeResult, ListToolsResult, NotificationNoParam,
    PaginatedRequestParams, ProtocolVersion, ServerCapabilities, ServerInfo, ServerNotification,
    Tool, ToolAnnotations, ToolListChangedNotificationMethod,
};
use rmcp::service::RequestContext;
use rmcp::ErrorData as McpError;
use rmcp::{RoleServer, ServerHandler};
use serde_json::Value::Object;
use std::sync::Arc;
use tokio::sync::Notify;

static TOOLS_CHANGED: Lazy<Arc<Notify>> = Lazy::new(|| Arc::new(Notify::new()));

#[derive(Debug)]
pub struct CraftActionServer {}

impl CraftActionServer {
    pub fn new() -> Self {
        Self {}
    }
}

impl ServerHandler for CraftActionServer {
    async fn initialize(
        &self,
        _request: InitializeRequestParams,
        context: RequestContext<RoleServer>,
    ) -> Result<InitializeResult, McpError> {
        // Spawn task to monitor for tool changes and notify client
        let peer = context.peer.clone();
        tokio::spawn(async move {
            loop {
                TOOLS_CHANGED.notified().await;
                // Send the tools/list_changed notification
                // The notification is sent through the peer's notification method
                // Since this is a parameterless notification, we just need to notify
                let p = NotificationNoParam {
                    method: ToolListChangedNotificationMethod,
                    extensions: Extensions::new(),
                };
                if let Err(e) = peer
                    .send_notification(ServerNotification::ToolListChangedNotification(p))
                    .await
                {
                    eprintln!("Failed to notify tools changed: {}", e);
                }
            }
        });
        Ok(self.get_info())
    }

    async fn call_tool(
        &self,
        request: CallToolRequestParams,
        _context: RequestContext<RoleServer>,
    ) -> Result<CallToolResult, McpError> {
        let actions = action_repository().actions().await;
        let slug = request.name.into_owned();

        let action = actions
            .iter()
            .find(|a| a.manifest.slug == slug && a.manifest.exposed)
            .ok_or_else(|| McpError::invalid_params(format!("Tool not found: {}", slug), None))?;

        let m = &action.manifest;

        // Handle confirmation if needed
        if m.confirm_before_run {
            // Note: MCP doesn't have built-in user confirmation
            // You might want to include this in your tool's response
            // or handle it in your execution logic
        }

        // Execute the action with the provided arguments
        let arguments = request.arguments.unwrap_or_default();
        let arguments = Object(arguments);

        let result = action.execute(arguments).await;

        let opt = result.ok();

        // Convert result to tool content
        Ok(CallToolResult {
            content: vec![Content::text(
                serde_json::to_string_pretty(&opt).unwrap_or_else(|_| format!("{:?}", opt)),
            )],
            is_error: Some(opt.is_none()),
            structured_content: opt,
            meta: None,
        })
    }

    // Override list_tools to provide dynamic tool list
    async fn list_tools(
        &self,
        _request: Option<PaginatedRequestParams>,
        _context: RequestContext<RoleServer>,
    ) -> Result<ListToolsResult, McpError> {
        let actions = action_repository().actions().await;

        let mut tools = Vec::new();

        for action in actions.iter() {
            let m = &action.manifest;

            // Only expose if the manifest says so
            if !m.exposed {
                continue;
            }

            // Get the current schema for this action
            let input_schema = action_repository().get_schema(&action).await.map_err(|e| {
                McpError::internal_error(format!("Failed to get schema for action: {}", e), None)
            })?;

            if let Object(content) = &input_schema["definitions"]["Params"] {
                let map = serde_json::Map::from(content.clone());
                tools.push(Tool {
                    name: m.slug.clone().into(),
                    title: m.name.to_string().into(),
                    description: Some(m.description.to_string().into()),
                    input_schema: Arc::new(map),
                    output_schema: None,
                    annotations: Some(
                        ToolAnnotations::new()
                            .destructive(m.confirm_before_run || m.scope_shell)
                            .open_world(m.scope_internet)
                            .read_only(!m.scope_file_system && !m.scope_shell && !m.scope_internet),
                    ),
                    icons: None,
                    meta: None,
                });
            }
        }

        Ok(ListToolsResult {
            meta: None,
            next_cursor: None,
            tools,
        })
    }

    fn get_info(&self) -> ServerInfo {
        ServerInfo {
            protocol_version: ProtocolVersion::LATEST,
            capabilities: ServerCapabilities::builder()
                .enable_tools()
                .enable_tool_list_changed()
                .build(),
            server_info: Implementation {
                name: "CraftMCP".to_string(),
                title: Some("CraftMCP".to_string()),
                version: env!("CARGO_PKG_VERSION").to_string(),
                icons: None,
                website_url: None,
            },
            instructions: Some(
                "Short, modular, user-programmed actions for AI clients".to_string(),
            ),
        }
    }
}

pub fn notify_tools_changed() {
    TOOLS_CHANGED.notify_waiters();
}
