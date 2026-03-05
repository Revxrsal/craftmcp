#![allow(unused_mut)]

use std::collections::HashMap;

pub fn load_api_types() -> HashMap<&'static str, String> {
    let mut map = HashMap::new();
        map.insert("fs", enclose_as_module("fs", include_str!(r#"..\..\..\runner\dist\types\fs.d.ts"#)));
    map.insert("http", enclose_as_module("http", include_str!(r#"..\..\..\runner\dist\types\http.d.ts"#)));
    map.insert("os", enclose_as_module("os", include_str!(r#"..\..\..\runner\dist\types\os.d.ts"#)));
    map.insert("shell", enclose_as_module("shell", include_str!(r#"..\..\..\runner\dist\types\shell.d.ts"#)));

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
