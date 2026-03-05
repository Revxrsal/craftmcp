pub mod chat;
pub mod mcp;
pub mod settings;

use common::app::app_handle;
use serde::de::DeserializeOwned;
use std::future::Future;
use tauri::EventId;
use tauri_specta::{Event, TypedEvent};

pub trait EventExt: Event {
    fn listen_async<F, Fut>(handler: F) -> EventId
    where
        F: Fn(TypedEvent<Self>) -> Fut + Send + Sync + 'static,
        Fut: Future<Output = ()> + Send + 'static,
        Self: DeserializeOwned + 'static,
    {
        Self::listen(app_handle(), move |event| {
            // bridge sync -> async
            tokio::spawn(handler(event));
        })
    }

    fn once_async<F, Fut>(handler: F) -> EventId
    where
        F: FnOnce(TypedEvent<Self>) -> Fut + Send + Sync + 'static,
        Fut: Future<Output = ()> + Send + 'static,
        Self: DeserializeOwned,
    {
        Self::once(app_handle(), move |event| {
            // bridge sync -> async
            tokio::spawn(handler(event));
        })
    }
}

impl<T: Event> EventExt for T {}
