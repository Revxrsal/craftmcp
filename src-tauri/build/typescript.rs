use crate::directories::runner_dir;
use crate::util::npx;

pub fn compile_ts() {
    println!("cargo:warning=Generating runner API types (.d.ts)");

    let gen_types = npx()
        .arg("tsc")
        .arg("-p")
        .arg("tsconfig.types.json")
        .current_dir(runner_dir())
        .status();

    match gen_types {
        Ok(status) if status.success() => {
            println!("cargo:warning=Type definitions generated successfully");
        }
        Ok(status) => {
            panic!(
                "tsc failed with exit code {:?}. \
                 Make sure TypeScript is installed (npm install -D typescript).",
                status.code()
            );
        }
        Err(e) => {
            panic!(
                "Failed to execute tsc via npx: {}\n\
                 Make sure Node.js and npm are installed.",
                e
            );
        }
    }

    let compile_to_js = npx().arg("tsc").current_dir(runner_dir()).status();

    match compile_to_js {
        Ok(status) if status.success() => {
            println!("cargo:warning=Compiled to JavaScript successfully");
        }
        Ok(status) => {
            panic!(
                "tsc failed with exit code {:?}. \
                 Make sure TypeScript is installed (npm install -D typescript).",
                status.code()
            );
        }
        Err(e) => {
            panic!(
                "Failed to execute tsc via npx: {}\n\
                 Make sure Node.js and npm are installed.",
                e
            );
        }
    }
}
