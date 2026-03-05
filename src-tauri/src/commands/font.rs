use font_kit::handle::Handle;
use font_kit::source::SystemSource;
use specta::specta;
use tauri::command;

#[command]
#[specta]
pub async fn get_all_fonts() -> Result<Vec<String>, String> {
    let source = SystemSource::new();
    source
        .all_families()
        .map_err(|e| e.to_string())
        .map(|mut v| {
            v.sort_unstable();
            v
        })
}

#[command]
#[specta]
pub async fn get_mono_fonts() -> Result<Vec<String>, String> {
    let source = SystemSource::new();

    let families = source.all_families().unwrap();
    let mut mono = Vec::new();

    for family in families {
        let handles = source.select_family_by_name(&family);
        if let Ok(handles) = handles {
            // test the first face in the family
            if let Some(handle) = handles.fonts().first() {
                if is_monospace(handle) {
                    mono.push(family);
                }
            }
        }
    }
    let jb = String::from("JetBrains Mono");
    if !mono.contains(&jb) {
        mono.push(jb);
    }
    mono.sort_unstable();
    Ok(mono)
}

fn is_monospace(handle: &Handle) -> bool {
    let font = match handle.load() {
        Ok(f) => f,
        Err(_) => return false,
    };

    let chars = ['i', 'l', 'W', 'm', '0'];
    let mut width = None;

    for ch in chars {
        let glyph = match font.glyph_for_char(ch) {
            Some(g) => g,
            None => return false,
        };

        let advance = match font.advance(glyph) {
            Ok(a) => a.x(),
            Err(_) => return false,
        };

        match width {
            Some(w) if ((w - advance) as f32).abs() > 0.01 => return false,
            None => width = Some(advance),
            _ => {}
        }
    }

    true
}
