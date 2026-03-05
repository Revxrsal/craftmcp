use colored::*;
use regex_macro::regex;
use serde_json::Value;
use specta::specta;
use tauri::command;
use tracing::{debug, error, info, trace, warn};

fn normalize_space_regex(s: String) -> String {
    // Regex `\s+` matches one or more whitespace characters (space, tab, newline, etc.)
    let re = regex!(r"\s+");

    // Replace all matches with a single space, then trim leading/trailing space
    re.replace_all(s.trim(), " ").to_string()
}

/// Receives logs from the JS frontend and prints them with color and `[JS ...]` prefix.
/// Works with any JS console method (console.info, console.error, etc.).
#[command]
#[specta]
pub fn log_io(level: String, args: Vec<Value>) {
    // Join all JS args into one readable string
    let message = args
        .into_iter()
        .map(|v| match v {
            Value::String(s) => s,
            other => normalize_space_regex(
                serde_json::to_string_pretty(&other)
                    .unwrap_or_else(|_| "<unserializable>".into())
                    .replace('\n', " "),
            ),
        })
        .collect::<Vec<_>>()
        .join(" ");

    // Define color schemes per level
    let (tag, colored_msg) = match level.as_str() {
        "trace" => ("[JS TRACE]".bright_black(), message.bright_black()),
        "debug" => ("[JS DEBUG]".cyan().bold(), message.cyan()),
        "info" => ("[JS INFO]".green().bold(), message.normal()),
        "warn" => ("[JS WARN]".yellow().bold(), message.yellow()),
        "error" => ("[JS ERROR]".red().bold(), message.red().bold()),
        _ => ("[JS INFO ]".white(), message.normal()),
    };

    // Print colored line directly (for your terminal/dev console)
    println!("{} {}", tag, colored_msg);

    // Also send to tracing backend (structured log sink)
    match level.as_str() {
        "trace" => trace!(target: "js", "{}", message),
        "debug" => debug!(target: "js", "{}", message),
        "info" => info!(target: "js", "{}", message),
        "warn" => warn!(target: "js", "{}", message),
        "error" => error!(target: "js", "{}", message),
        _ => info!(target: "js", "{}", message),
    }
}
