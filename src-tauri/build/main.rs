mod codegen;
mod directories;
mod mcp_host_sidecar;
mod pkg;
mod typescript;
mod util;

use crate::codegen::generate_rust_type_defs;
use crate::mcp_host_sidecar::bundle_mcp_host_sidecar;
use crate::pkg::create_executable_runner;
use crate::typescript::compile_ts;

fn main() {
    // Tell Cargo to rerun this build script if the runner changes
    println!("cargo:rerun-if-changed=runner/**/*.ts");
    println!("cargo:rerun-if-changed=mcp_host/src");

    // --------------------------------------------------
    // STEP 1: Generate .d.ts files
    // --------------------------------------------------
    compile_ts();

    // --------------------------------------------------
    // STEP 2: Create the executable script runner
    // --------------------------------------------------
    create_executable_runner();

    // --------------------------------------------------
    // STEP 3: Generate a Rust file with all the Craft API declarations
    // --------------------------------------------------
    generate_rust_type_defs();

    // --------------------------------------------------
    // STEP 4: Create the executable MCP host sidecar
    // --------------------------------------------------
    bundle_mcp_host_sidecar();

    println!("cargo:warning=Runner build complete!");

    tauri_build::build()
}
