#![allow(unused_mut)]

use std::collections::HashMap;

pub fn load_api_types() -> HashMap<&'static str, String> {
    let mut map = HashMap::new();
    // {{ API_TYPES }}
    map
}

fn enclose_as_module(id: &str, content: &str) -> String {
    let mut v = String::new();

    // Add as a module (for imports)
    v.push_str("declare module '@craftmcp/");
    v.push_str(id);
    v.push_str("' {\n");
    v.push_str(content);
    v.push_str("\n}\n\n");

    v
}
