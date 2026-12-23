#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{collections::HashSet, fs::File, io::{self, Write}, path::PathBuf};
use tauri::{Emitter, Manager};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
use zip::{write::SimpleFileOptions, ZipWriter};

#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    let target = tauri::Url::parse(&url).map_err(|_| "Invalid URL")?;
    if target.scheme() != "https" || !target.has_host() || !target.username().is_empty()
        || target.password().is_some() || url.contains('\\') || url.chars().any(char::is_control) {
        return Err("Expected a secure web address.".into());
    }
    webbrowser::open(target.as_str()).map_err(|err| err.to_string())
}

#[tauri::command]
fn replay_shortcut(app: tauri::AppHandle, enable: bool) -> Result<(), String> {
    const KEY: &str = "Ctrl+Shift+F8";
    let keys = app.global_shortcut();
    if enable {
        keys.on_shortcut(KEY, |handle, _, event| {
            if event.state() == ShortcutState::Pressed {
                let _ = handle.emit("save-clip", ());
            }
        })
    } else {
        keys.unregister(KEY)
    }.map_err(|err| err.to_string())
}

#[tauri::command]
fn save_replay(app: tauri::AppHandle, request: tauri::ipc::Request<'_>) -> Result<String, String> {
    let tauri::ipc::InvokeBody::Raw(data) = request.body() else {
        return Err("Missing clip".into());
    };
    if data.len() > 16 * 1024 * 1024 || !data.starts_with(&[0x1a,0x45,0xdf,0xa3]) {
        return Err("Invalid clip".into());
    }
    let dir = app.path().video_dir().map_err(|e| e.to_string())?.join("Mount");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let mut out = tempfile::Builder::new().prefix("Mount-").suffix(".webm")
        .tempfile_in(dir).map_err(|e| e.to_string())?;
    out.write_all(data).map_err(|e| e.to_string())?;
    let (_, path) = out.keep().map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().into_owned())
}

// Stream one file at a time. Publish only a finished archive and never replace an input.
fn archive(paths: Vec<PathBuf>, target: PathBuf) -> Result<(u64, u64), Box<dyn std::error::Error>> {
    if target.exists() { return Err("Choose a new ZIP name.".into()); }
    let mut tmp = tempfile::NamedTempFile::new_in(target.parent().ok_or("Invalid location")?)?;
    let mut zip = ZipWriter::new(io::BufWriter::new(tmp.as_file_mut()));
    let mut names = HashSet::new();
    let mut total = 0;
    for path in paths {
        let file_name = path.file_name().ok_or("Invalid file name")?.to_string_lossy();
        if !names.insert(file_name.to_lowercase()) {
            return Err("Choose files with different names.".into());
        }
        let mut input = File::open(&path)?;
        let options = SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated)
            .large_file(input.metadata()?.len() >= 0xffff_0000);
        zip.start_file(file_name.as_ref(), options)?;
        total += io::copy(&mut input, &mut zip)?;
    }
    zip.finish()?.flush()?;
    let size = tmp.as_file().metadata()?.len();
    tmp.persist_noclobber(target)?;
    Ok((total, size))
}

#[tauri::command]
async fn compress_files() -> Result<Option<(u64, u64, String)>, String> {
    let Some(files) = rfd::AsyncFileDialog::new().pick_files().await else { return Ok(None) };
    let Some(dest) = rfd::AsyncFileDialog::new().set_file_name("Mount.zip")
        .add_filter("ZIP", &["zip"]).save_file().await else { return Ok(None) };
    let paths = files.iter().map(|f| f.path().to_path_buf()).collect();
    let target = dest.path().with_extension("zip");
    tauri::async_runtime::spawn_blocking(move || {
        let name = target.display().to_string();
        archive(paths, target).map(|(a,b)| Some((a,b,name))).map_err(|e| e.to_string())
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
fn memory_mode(window: tauri::WebviewWindow, low: bool) {
    #[cfg(windows)]
    {
        use webview2_com::Microsoft::Web::WebView2::Win32::{
            ICoreWebView2_19, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW,
            COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL,
        };
        use windows_core::Interface;
        // SAFETY: with_webview dispatches to the owning UI thread. The controller
        // is used only inside this callback. Older runtimes can skip the hint.
        let _ = window.with_webview(move |webview| unsafe {
            if let Ok(view) = webview.controller().CoreWebView2() {
                if let Ok(memory) = view.cast::<ICoreWebView2_19>() {
                    let level = if low { COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW }
                        else { COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL };
                    let _ = memory.SetMemoryUsageTargetLevel(level);
                }
            }
        });
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .invoke_handler(tauri::generate_handler![open_url, replay_shortcut, save_replay, compress_files, memory_mode])
        .run(tauri::generate_context!())
        .expect("error while running Mount");
}

#[test]
fn zip_round_trip_and_collision() {
    use std::io::Read;
    let dir = tempfile::tempdir().unwrap();
    let source = dir.path().join("save.txt");
    let target = dir.path().join("save.zip");
    let data = "game save\n".repeat(8192);
    std::fs::write(&source, &data).unwrap();
    let (raw, packed) = archive(vec![source.clone()], target.clone()).unwrap();
    assert!(packed < raw);
    assert!(archive(vec![source], target.clone()).is_err());
    let mut zip = zip::ZipArchive::new(File::open(target).unwrap()).unwrap();
    let mut copy = String::new();
    zip.by_name("save.txt").unwrap().read_to_string(&mut copy).unwrap();
    assert_eq!(copy, data);
}
