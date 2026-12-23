#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::process::Command;

#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    let safe = url.trim();
    if !(safe.starts_with("https://") || safe.starts_with("http://")) || safe.chars().any(|c| c.is_control()) {
        return Err("Only HTTP and HTTPS links can be opened.".to_string());
    }

    #[cfg(target_os = "windows")]
    let result = Command::new("explorer.exe").arg(safe).spawn();
    #[cfg(target_os = "macos")]
    let result = Command::new("open").arg(safe).spawn();
    #[cfg(all(unix, not(target_os = "macos")))]
    let result = Command::new("xdg-open").arg(safe).spawn();

    result.map(|_| ()).map_err(|error| format!("Could not open link: {error}"))
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![open_url])
        .run(tauri::generate_context!())
        .expect("error while running Mount");
}
