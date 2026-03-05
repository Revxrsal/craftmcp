use crate::ai::model::ChatModel;
use crate::chat::message::{Message, PatchStatus};
use crate::chat::repository::chat_repository;
use crate::chat::stream::send_message;
use crate::chat::ChatHistory;
use common::actions::{action_repository, ActionId};
use common::editor::file_saver;
use specta::specta;
use std::fs;
use tauri::command;
use uuid::Uuid;

#[specta]
#[command]
pub async fn load_chat(action_id: ActionId) -> Result<ChatHistory, String> {
    chat_repository()
        .load_chat(action_id)
        .map_err(|err| err.to_string())
}

#[specta]
#[command]
pub async fn delete_chat(action_id: ActionId) -> Result<Option<ChatHistory>, String> {
    chat_repository()
        .delete_chat(action_id)
        .map_err(|e| e.to_string())
}

#[specta]
#[command]
pub async fn request_response(
    action_id: ActionId,
    model: ChatModel,
    message_id: Uuid,
) -> Result<(), ()> {
    tokio::spawn(async move {
        if let Err(why) = send_message(&model, action_id, message_id).await {
            eprintln!("Error sending message: {:?}", why);
        }
    });
    Ok(())
}

#[specta]
#[command]
pub async fn push_message(action_id: ActionId, message: Message) -> Result<(), String> {
    let x = {
        let mut chat = chat_repository()
            .chat_mut(&action_id)
            .ok_or(format!("Chat not found: {}", action_id))?;
        chat.push_message(message).map_err(|e| e.to_string())
    };
    x
}

/// Result of applying a patch — returned to the frontend so it can update
/// the editor if the patched file is currently open.
#[derive(serde::Serialize, serde::Deserialize, specta::Type)]
pub struct ApplyPatchResult {
    /// The path that was written, relative to the action dir (e.g. "action.ts")
    pub path: String,
    /// The new content of the file, so the editor can sync if it has it open
    pub new_content: Option<String>,
    /// Whether this was a deletion
    pub deleted: bool,
}

#[specta]
#[command]
pub async fn update_patch_status(
    action_id: ActionId,
    message_id: Uuid,
    diff_id: Uuid,
    status: PatchStatus,
) -> Result<(), String> {
    let mut chat = chat_repository()
        .chat_mut(&action_id)
        .ok_or_else(|| format!("Chat not found: {action_id}"))?;
    chat.value_mut().update_patch_status(message_id, diff_id, status)
        .map_err(|e| e.to_string())
}

/// Applies a unified diff patch produced by the `propose_diff` tool.
///
/// Handles three cases:
///   - `--- /dev/null`  → create new file (apply to empty string)
///   - `+++ /dev/null`  → delete file
///   - otherwise        → modify existing file with diffy
///
/// The patch must contain `+++ b/<path>` or `--- a/<path>` headers so the
/// target path can be extracted. The path is resolved relative to the action's
/// directory.
#[specta]
#[command]
pub async fn apply_patch(action_id: ActionId, patch: String) -> Result<ApplyPatchResult, String> {
    let action = action_repository()
        .action(&action_id)
        .await
        .ok_or_else(|| format!("Action not found: {action_id}"))?;

    let is_create = patch.lines().any(|l| l.starts_with("--- /dev/null"));
    let is_delete = patch.lines().any(|l| l.starts_with("+++ /dev/null"));

    // Extract target path from +++ line (for create/modify) or --- line (for delete)
    let rel_path = extract_patch_path(&patch, is_delete)
        .ok_or_else(|| "Could not extract target path from patch".to_string())?;

    let target_path = action.code_path.clone();

    if is_delete {
        if target_path.exists() {
            fs::remove_file(&target_path).map_err(|e| e.to_string())?;
        }
        return Ok(ApplyPatchResult {
            path: rel_path,
            new_content: None,
            deleted: true,
        });
    }

    let source = if is_create {
        String::new()
    } else {
        String::from_utf8(
            file_saver()
                .latest(&target_path)
                .map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())?
    };

    let patched = diffy::apply(
        &source,
        &diffy::Patch::from_str(&fix_hunk_counts(&patch)).map_err(|e| format!("Invalid patch: {e}"))?,
    )
    .map_err(|e| format!("Patch failed to apply: {e}"))?;

    // Ensure parent directories exist (new files may be in subdirs)
    if let Some(parent) = target_path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    file_saver().put(&target_path, patched.as_bytes().to_vec());

    Ok(ApplyPatchResult {
        path: rel_path,
        new_content: Some(patched),
        deleted: false,
    })
}

/// Extracts the relative file path from a unified diff header.
///
/// For create/modify patches, reads the `+++ b/<path>` line.
/// For delete patches, reads the `--- a/<path>` line.
/// Strips the `a/` or `b/` prefix that git-style diffs include.
fn extract_patch_path(patch: &str, is_delete: bool) -> Option<String> {
    let prefix = if is_delete { "--- a/" } else { "+++ b/" };
    let fallback = if is_delete { "--- " } else { "+++ " };

    for line in patch.lines() {
        if line.starts_with(prefix) {
            return Some(line[prefix.len()..].trim().to_string());
        }
    }
    // Fallback: no a/b prefix (non-git diffs)
    for line in patch.lines() {
        if line.starts_with(fallback) {
            let path = line[fallback.len()..].trim();
            if path != "/dev/null" {
                return Some(path.to_string());
            }
        }
    }
    None
}

/// Rewrites every `@@ -l,c +l,c @@` hunk header so the line counts match
/// the lines that actually follow it, correcting model hallucinations.
///
/// diffy validates counts strictly. The model frequently gets them wrong
/// (e.g. claiming 18 lines when it emitted 13). This function re-derives
/// the counts from the real content so diffy always gets a valid patch.
fn fix_hunk_counts(patch: &str) -> String {
    // Regex for a unified-diff hunk header: @@ -l[,c] +l[,c] @@ [optional text]
    let hunk_re = regex_macro::regex!(r"^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@(.*)$");

    let mut out = String::with_capacity(patch.len());

    // Collect all lines so we can look ahead from each hunk header.
    let lines: Vec<&str> = patch.lines().collect();
    let mut i = 0;

    while i < lines.len() {
        let line = lines[i];

        if let Some(caps) = hunk_re.captures(line) {
            let old_start: u64 = caps[1].parse().unwrap_or(1);
            let new_start: u64 = caps[2].parse().unwrap_or(1);
            let trailer = &caps[3]; // anything after the second @@, e.g. function name

            // Count lines that belong to this hunk (until the next hunk header,
            // the next file header, or end of input).
            let mut old_count: u64 = 0;
            let mut new_count: u64 = 0;
            let mut j = i + 1;
            while j < lines.len() {
                let l = lines[j];
                if l.starts_with("@@")
                    || l.starts_with("--- ")
                    || l.starts_with("+++ ")
                {
                    break;
                }
                if l.starts_with('-') {
                    old_count += 1;
                } else if l.starts_with('+') {
                    new_count += 1;
                } else {
                    // Context line (leading space, or blank line represented as " ")
                    old_count += 1;
                    new_count += 1;
                }
                j += 1;
            }

            // Rewrite the header with corrected counts.
            // Omit `,1` suffix when count == 1 to match canonical unified diff.
            let old_part = if old_count == 1 {
                format!("-{}", old_start)
            } else {
                format!("-{},{}", old_start, old_count)
            };
            let new_part = if new_count == 1 {
                format!("+{}", new_start)
            } else {
                format!("+{},{}", new_start, new_count)
            };
            out.push_str(&format!("@@ {} {} @@{}\n", old_part, new_part, trailer));
            i += 1;
        } else {
            out.push_str(line);
            out.push('\n');
            i += 1;
        }
    }

    out
}
