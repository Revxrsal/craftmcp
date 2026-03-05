use std::path::PathBuf;
use std::{env, fs};

pub fn project_dir() -> PathBuf {
    let manifest_dir = env::var("CARGO_MANIFEST_DIR").unwrap();
    PathBuf::from(&manifest_dir)
}

pub fn runner_dir() -> PathBuf {
    project_dir().join("runner")
}

pub fn binaries_dir() -> PathBuf {
    let dir = project_dir().join("binaries");
    fs::create_dir_all(&dir).expect("Failed to create binaries directory");
    dir
}
