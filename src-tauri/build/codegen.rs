use crate::directories::{project_dir, runner_dir};
use pathdiff::diff_paths;
use std::fs;
use std::path::PathBuf;

pub fn generate_rust_type_defs() {
    let types_dir = runner_dir().join("dist/types");
    let out_rs = project_dir()
        .join("common")
        .join("src")
        .join("runner")
        .join("generated.rs");
    let mut declarations = String::new();
    for entry in fs::read_dir(&types_dir).unwrap() {
        let entry = entry.unwrap();
        let path = entry.path();
        if path.extension().map(|ext| ext == "ts").unwrap_or(false) {
            let mut name = path.file_stem().unwrap().to_string_lossy().to_string();
            if name.ends_with(".d") {
                name.remove(name.len() - 1);
                name.remove(name.len() - 1);
            }

            let relative: PathBuf =
                diff_paths(path, out_rs.parent().unwrap()).expect("paths must share a prefix");

            declarations.push_str(&format!(
                "    map.insert(\"{name}\", enclose_as_module(\"{}\", include_str!(r#\"{}\"#)));\n",
                name,
                relative.display()
            ));
        }
    }

    let contents = include_str!("codegen_template.rs").replace("// {{ API_TYPES }}", &declarations);

    // Only overwrite if content changed
    let write_file = if let Ok(existing) = fs::read_to_string(&out_rs) {
        existing != contents
    } else {
        true
    };

    if write_file {
        fs::write(&out_rs, contents).unwrap();
    }
}
