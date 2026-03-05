use serde::{Deserialize, Serialize};
use specta::Type;
use uuid::Uuid;

// TODO: Ask claude for:
// how should i change my Message impl. to persist the patches? i just want
// to render them for the UI if the user moves from a session, but they won't be
// interactive

#[derive(Debug, Serialize, Deserialize, Type, Clone)]
pub struct Message {
    pub id: Uuid,
    pub sender: MessageSender,
    pub content: String,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub patches: Vec<PersistedPatch>,
}

#[derive(Debug, Serialize, Deserialize, Type, Clone)]
pub enum MessageSender {
    Assistant,
    User,
}

impl Message {
    pub fn id(&self) -> &Uuid {
        &self.id
    }

    pub fn sender(&self) -> &MessageSender {
        &self.sender
    }

    pub fn content(&self) -> &str {
        &self.content
    }
}

#[derive(Debug, Serialize, Deserialize, Type, Clone)]
pub struct PersistedPatch {
    pub diff_id: Uuid,
    pub description: String,
    pub patch: String,
    pub status: PatchStatus,
}

#[derive(Debug, Serialize, Deserialize, Type, Clone)]
pub enum PatchStatus {
    Ready,
    Applied,
    Rejected,
    Failed,
}
