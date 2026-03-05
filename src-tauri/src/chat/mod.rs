pub mod message;
pub mod repository;
pub mod stream;

use crate::chat::message::{Message, MessageSender, PatchStatus};
use async_openai::types::evals::EasyInputMessage;
use async_openai::types::responses::{
    AssistantRole, EasyInputContent, InputItem, InputParam, Item, MessageItem, MessageType,
    OutputMessage, OutputMessageContent, OutputStatus, OutputTextContent, Role,
};
use brotli::CompressorWriter;
use common::actions::ActionId;
use common::app::actions_dir;
use common::editor::file_saver;
use serde::{Deserialize, Serialize};
use specta::Type;
use std::io::Write;
use std::path::PathBuf;
use OutputMessageContent::OutputText;
use uuid::Uuid;

#[derive(Debug, Serialize, Deserialize, Type, Clone)]
pub struct ChatHistory {
    chat_id: ActionId,
    messages: Vec<Message>,
}

impl ChatHistory {
    pub fn new(chat_id: &ActionId) -> Self {
        Self {
            chat_id: chat_id.clone(),
            messages: Vec::new(),
        }
    }

    pub fn push_message(&mut self, message: Message) -> anyhow::Result<()> {
        self.messages.push(message);
        let content = serde_json::to_vec(&self)?;
        let mut compressed = Vec::new();
        {
            let mut compressor = CompressorWriter::new(&mut compressed, 4096, 5, 22);
            compressor.write_all(&content)?;
        }
        file_saver().put(self.path(), compressed);
        Ok(())
    }

    pub fn path(&self) -> PathBuf {
        actions_dir().join(&self.chat_id.0).join("chat.json.gzip")
    }

    pub fn to_input(&self) -> InputParam {
        let mut items: Vec<InputItem> = vec![];
        self.messages
            .iter()
            .for_each(|message| match message.sender() {
                MessageSender::Assistant => {
                    let item = InputItem::Item(Item::Message(MessageItem::Output(OutputMessage {
                        content: vec![OutputText(OutputTextContent {
                            annotations: vec![],
                            logprobs: None,
                            text: message.content().to_string(),
                        })],
                        id: format!("msg_{}", message.id()),
                        role: AssistantRole::Assistant,
                        status: OutputStatus::Completed,
                    })));
                    items.push(item);
                }
                MessageSender::User => {
                    let item = InputItem::EasyMessage(EasyInputMessage {
                        r#type: MessageType::Message,
                        role: Role::User,
                        content: EasyInputContent::Text(message.content().to_string()),
                    });
                    items.push(item);
                }
            });
        InputParam::Items(items)
    }

    pub fn chat_id(&self) -> &ActionId {
        &self.chat_id
    }

    pub fn messages(&self) -> &Vec<Message> {
        &self.messages
    }

    pub fn update_patch_status(
        &mut self,
        message_id: Uuid,
        diff_id: Uuid,
        status: PatchStatus,
    ) -> anyhow::Result<()> {
        if let Some(msg) = self.messages.iter_mut().find(|m| m.id == message_id) {
            if let Some(patch) = msg.patches.iter_mut().find(|p| p.diff_id == diff_id) {
                patch.status = status;
            }
        }
        let content = serde_json::to_vec(&self)?;
        let mut compressed = Vec::new();
        {
            let mut compressor = CompressorWriter::new(&mut compressed, 4096, 5, 22);
            compressor.write_all(&content)?;
        }
        file_saver().put(self.path(), compressed);
        Ok(())
    }
}
