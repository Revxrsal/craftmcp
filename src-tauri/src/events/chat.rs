use common::actions::ActionId;
use serde::{Deserialize, Serialize};
use specta::Type;
use tauri_specta::Event;
use uuid::Uuid;

#[derive(Serialize, Deserialize, Debug, Clone, Type, Event)]
pub struct ChatMarkdownDeltaEvent {
    pub action_id: ActionId,
    pub message_id: Uuid,
    pub delta: String,
}

#[derive(Serialize, Deserialize, Debug, Clone, Type, Event)]
pub struct ChatStreamDoneEvent {
    pub action_id: ActionId,
    pub message_id: Uuid,
}

#[derive(Serialize, Deserialize, Debug, Clone, Type, Event)]
pub struct ChatStreamErrorEvent {
    pub action_id: ActionId,
    pub message_id: Uuid,
    pub error: String,
}

// Fired when the model proposes a diff via tool call.
// The patch field is a unified diff string (the V4A format that diffy understands).
#[derive(Serialize, Deserialize, Debug, Clone, Type, Event)]
pub struct ChatDiffProposedEvent {
    pub action_id: ActionId,
    pub message_id: Uuid,
    pub diff_id: Uuid,       // stable ID so TS can key the component
    pub description: String, // the model's one-line explanation
    pub patch: String,       // full unified diff text
}
