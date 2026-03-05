use common::runner::generated::load_api_types;

pub fn create_system_prompt(file_content: String) -> String {
    let prompt = include_str!("system-prompt.txt");
    let mut api_types_string = String::new();
    let api_types = load_api_types();
    for (api_file, api_d_ts) in api_types {
        api_types_string.push_str(&format!("API: `{}`\n", api_file));
        api_types_string.push_str("With the following type definition:\n");
        api_types_string.push_str(format!("```typescript\n{}\n```", api_d_ts).as_str());
        api_types_string.push_str("\n");
        api_types_string.push_str("============================\n");
    }
    let prompt = prompt
        .replace("{{ API_TYPES }}", &api_types_string)
        .replace("{{ USER_FILE }}", &file_content);
    prompt
}
