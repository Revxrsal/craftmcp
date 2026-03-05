use crate::chat::ChatHistory;
use common::actions::ActionId;
use common::app::actions_dir;
use dashmap::mapref::one::RefMut;
use dashmap::{DashMap, Entry};
use once_cell::sync::Lazy;
use std::fs;
use std::fs::File;
use brotli::Decompressor;
use Entry::{Occupied, Vacant};

static REPOSITORY: Lazy<ChatRepository> = Lazy::new(ChatRepository::new);

#[derive(Debug)]
pub struct ChatRepository {
    chats: DashMap<ActionId, ChatHistory>,
}

impl ChatRepository {
    pub fn new() -> Self {
        Self {
            chats: DashMap::new(),
        }
    }

    pub fn chat_mut(&self, id: &ActionId) -> Option<RefMut<'_, ActionId, ChatHistory>> {
        self.chats.get_mut(id)
    }

    pub fn load_chat(&self, id: ActionId) -> anyhow::Result<ChatHistory> {
        match self.chats.entry(id.clone()) {
            Occupied(entry) => Ok(entry.get().clone()),
            Vacant(entry) => {
                let chat = Self::read_chat_from_disk(&id)?;
                entry.insert(chat.clone());
                Ok(chat)
            }
        }
    }

    pub fn delete_chat(&self, id: ActionId) -> anyhow::Result<Option<ChatHistory>> {
        if let Some((_, chat)) = self.chats.remove(&id) {
            fs::remove_file(chat.path())?;
            return Ok(Some(chat));
        }
        Ok(None)
    }

    fn read_chat_from_disk(action_id: &ActionId) -> anyhow::Result<ChatHistory> {
        let file_path = actions_dir().join(&action_id.0).join("chat.json.gzip");

        if !file_path.exists() {
            return Ok(ChatHistory::new(action_id));
        }

        let file = File::open(file_path)?;

        let decompressor = Decompressor::new(file, 4096);

        let chat: ChatHistory = serde_json::from_reader(decompressor)?;
        Ok(chat)
    }
}

pub fn chat_repository() -> &'static ChatRepository {
    &REPOSITORY
}
