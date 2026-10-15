// The whole game runs in the webview (web/); Rust only hosts the window.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Hearth & Harvest");
}
