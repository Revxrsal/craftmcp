use crate::ai::model::ChatModel;
use crate::ai::tools::ProposeDiffArgs;
use crate::chat::message::MessageSender::Assistant;
use crate::chat::message::{PatchStatus, PersistedPatch};
use crate::chat::repository::chat_repository;
use crate::chat::Message;
use crate::events::chat::{
    ChatDiffProposedEvent, ChatMarkdownDeltaEvent, ChatStreamDoneEvent, ChatStreamErrorEvent,
};
use anyhow::anyhow;
use async_openai::types::responses::ResponseStreamEvent;
use common::actions::{action_repository, ActionId};
use common::app::app_handle;
use common::editor::file_saver;
use futures::StreamExt;
use std::collections::HashMap;
use tauri_specta::Event;
use uuid::Uuid;

pub async fn send_message(
    model: &ChatModel,
    action_id: ActionId,
    message_id: Uuid,
) -> anyhow::Result<()> {
    let client = model.create_client();
    let chat_history = chat_repository().load_chat(action_id.clone())?;
    let code = {
        let action = action_repository().action(&action_id).await;
        if let Some(action) = action {
            String::from_utf8(file_saver().latest(action.code_path)?)?
        } else {
            String::new()
        }
    };
    let request = model.request(code, chat_history.to_input())?;
    let mut response = client.responses().create_stream(request).await?;

    let mut full_markdown = String::new();

    // Buffer for accumulating tool call JSON as it streams in.
    // Key: call_index (u32), Value: accumulated argument string
    let mut tool_call_buffers: HashMap<u32, String> = Default::default();
    let mut pending_patches: Vec<PersistedPatch> = Vec::new();

    let emit_delta = |delta: String| {
        let _ = ChatMarkdownDeltaEvent {
            action_id: action_id.clone(),
            message_id,
            delta,
        }
        .emit(app_handle());
    };

    let emit_error = |error: String| {
        let _ = ChatStreamErrorEvent {
            action_id: action_id.clone(),
            message_id,
            error,
        }
        .emit(app_handle());
    };

    while let Some(output) = response.next().await {
        match output {
            Ok(event) => match event {
                ResponseStreamEvent::ResponseOutputTextDelta(delta) => {
                    full_markdown.push_str(&delta.delta);
                    println!("Received markdown delta: {}", delta.delta);
                    emit_delta(delta.delta);
                }

                // ── Tool call argument streaming ────────────────────────────
                // Accumulate the JSON string as chunks arrive
                ResponseStreamEvent::ResponseFunctionCallArgumentsDelta(delta) => {
                    tool_call_buffers
                        .entry(delta.output_index)
                        .or_default()
                        .push_str(&delta.delta);
                }

                ResponseStreamEvent::ResponseFunctionCallArgumentsDone(done) => {
                    let raw = tool_call_buffers
                        .remove(&done.output_index)
                        .unwrap_or_default();
                    match serde_json::from_str::<ProposeDiffArgs>(&raw) {
                        Ok(args) => {
                            let patch_id = Uuid::new_v4();
                            pending_patches.push(PersistedPatch {
                                diff_id: patch_id.clone(), // the same Uuid you put in ChatDiffProposedEvent
                                description: args.description.clone(),
                                patch: args.patch.clone(),
                                status: PatchStatus::Ready,
                            });
                            let _ = ChatDiffProposedEvent {
                                action_id: action_id.clone(),
                                message_id,
                                diff_id: patch_id,
                                description: args.description,
                                patch: args.patch,
                            }
                            .emit(app_handle());
                        }
                        Err(error) => {
                            emit_error(format!("Failed to parse tool output: {:?}", error));
                        }
                    }
                }
                ResponseStreamEvent::ResponseOutputTextDone(_) => {}

                ResponseStreamEvent::ResponseCompleted(_) => {
                    // Save the markdown content (diffs are not stored in chat history —
                    // they are ephemeral UI state, applied or rejected in the session)
                    if let Some(mut chat) = chat_repository().chat_mut(&action_id) {
                        chat.push_message(Message {
                            id: message_id,
                            content: full_markdown.clone(),
                            sender: Assistant,
                            patches: pending_patches.clone(),
                        })?;
                    }
                    let _ = ChatStreamDoneEvent {
                        action_id: action_id.clone(),
                        message_id,
                    }
                    .emit(app_handle());
                }

                ResponseStreamEvent::ResponseFailed(failed) => {
                    emit_error(format!("Response failed: {:?}", failed));
                }
                ResponseStreamEvent::ResponseError(error) => {
                    emit_error(format!("Response error: {:?}", error));
                }
                _ => {}
            },
            Err(error) => {
                let error_msg = format!("Error streaming response: {:?}", error);
                emit_error(error_msg.clone());
                return Err(anyhow!(error_msg));
            }
        }
    }
    Ok(())
}
