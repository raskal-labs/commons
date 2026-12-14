//! Review candidate, not compiled by the offline worker. No provider or daemon.
//! Run under umask 077 and a different Unix user/root directory per identity.
//! Config, session, SQLite stores and key exports are PRIVATE, never Git/shared.
use std::{error::Error, fs, io::{self, Read}, path::PathBuf, time::Duration};
use matrix_sdk::{
    authentication::AuthSession,
    config::{RequestConfig, SyncSettings},
    ruma::{OwnedRoomId, events::room::message::{OriginalSyncRoomMessageEvent, RoomMessageEventContent}},
    Client, EncryptionState,
};
use serde_json::Value;
use std::os::unix::fs::{OpenOptionsExt, PermissionsExt};

type Result<T> = std::result::Result<T, Box<dyn Error>>;

fn field<'a>(config: &'a Value, key: &str) -> Result<&'a str> {
    config[key].as_str().filter(|s| !s.is_empty()).ok_or_else(|| format!("missing {key}").into())
}

async fn run() -> Result<()> {
    let args: Vec<String> = std::env::args().collect();
    if args.len() != 3 || !["sync", "send", "export", "import"].contains(&args[2].as_str()) {
        return Err("usage: commons-matrix-invoked PRIVATE_JOB.json sync|send|export|import".into());
    }
    let config: Value = serde_json::from_slice(&fs::read(&args[1])?)?;
    let actor = field(&config, "actor")?;
    if !["debug", "skye"].contains(&actor) { return Err("unscoped actor".into()); }
    let homeserver = field(&config, "homeserver")?;
    if !homeserver.starts_with("https://") { return Err("trusted HTTPS required".into()); }
    let user = field(&config, "user_id")?;
    if !user.starts_with(&format!("@{actor}:")) { return Err("identity mismatch".into()); }
    // Dedicated per-user job directory. Operator preflights ownership, mode 0700,
    // no symlinks, no shared ancestor with the other identity; one invocation only.
    let private_dir = PathBuf::from(field(&config, "private_dir")?);
    if !private_dir.is_absolute() || !private_dir.is_dir() { return Err("private directory required".into()); }
    if fs::symlink_metadata(&private_dir)?.file_type().is_symlink()
        || fs::metadata(&private_dir)?.permissions().mode() & 0o077 != 0 {
        return Err("private directory must be non-symlink and mode 0700".into());
    }
    let session_path = private_dir.join("session.json");
    let store_existed = private_dir.join("sdk-store").exists();
    let store_key = fs::read_to_string(private_dir.join("store-passphrase"))?;
    if store_key.trim().len() < 32 { return Err("strong independent store key required".into()); }
    let client = Client::builder()
        .homeserver_url(homeserver)
        .sqlite_store(private_dir.join("sdk-store"), Some(store_key.trim()))
        .request_config(RequestConfig::new().retry_limit(0).timeout(Duration::from_secs(30)))
        .build().await?;
    if session_path.exists() {
        let session: AuthSession = serde_json::from_slice(&fs::read(&session_path)?)?;
        client.restore_session(session).await?;
    } else {
        // Supervisor stages the password file once, removes it after first login.
        // Never auto-login to replace a broken store/session pair.
        if store_existed {
            return Err("store exists without session: explicit recovery required".into());
        }
        let password = fs::read_to_string(private_dir.join("initial-password"))?;
        client.matrix_auth().login_username(user, password.trim())
            .initial_device_display_name(&format!("Commons {actor} invoked"))
            .send().await?;
        let session = client.session().ok_or("missing session")?;
        use std::io::Write;
        let mut file = fs::OpenOptions::new().write(true).create_new(true).mode(0o600).open(&session_path)?;
        file.write_all(&serde_json::to_vec(&session)?)?;
        file.sync_all()?;
    }
    if client.user_id().map(|id| id.as_str()) != Some(user) { return Err("restored identity mismatch".into()); }
    // Count decrypted fixture messages only. No message body or token in logs.
    let expected = config["expected_fixture_body"].as_str().map(str::to_owned);
    client.add_event_handler(move |event: OriginalSyncRoomMessageEvent| {
        let expected = expected.clone();
        async move {
            if expected.as_deref() == Some(event.content.body()) {
                println!("expected_fixture_decrypted");
            }
        }
    });
    client.sync_once(SyncSettings::default().timeout(Duration::from_secs(1))).await?;
    let room_id: OwnedRoomId = field(&config, "room_id")?.parse()?;
    let room = client.get_room(&room_id).ok_or("room not joined; operator must accept invitation")?;
    room.request_encryption_state().await?;
    if room.encryption_state() != EncryptionState::Encrypted { return Err("encrypted room required".into()); }
    match args[2].as_str() {
        "send" => {
            if !room.contains_only_verified_devices().await? { return Err("verify every recipient device first".into()); }
            let mut body = String::new();
            io::stdin().take(16_385).read_to_string(&mut body)?;
            if body.is_empty() || body.len() > 16_384 { return Err("message size outside bound".into()); }
            room.send(RoomMessageEventContent::text_plain(body)).await?;
            println!("send_accepted");
        }
        "export" | "import" => {
            let passphrase = fs::read_to_string(private_dir.join("recovery-passphrase"))?;
            if passphrase.trim().len() < 32 { return Err("strong recovery passphrase required".into()); }
            let path = private_dir.join("room-keys.txt");
            if args[2] == "export" {
                if path.exists() { return Err("refusing to overwrite key export".into()); }
                client.encryption().export_room_keys(path, passphrase.trim(), |s| s.room_id() == room_id).await?;
                println!("key_export_complete");
            } else {
                let result = client.encryption().import_room_keys(path, passphrase.trim()).await?;
                if result.imported_count == 0 { return Err("no room keys imported".into()); }
                println!("key_import_complete");
            }
        }
        _ => println!("sync_complete"),
    }
    Ok(())
}

#[tokio::main]
async fn main() {
    // Bound the complete invoked operation; no unattended conversation loop/retry.
    match tokio::time::timeout(Duration::from_secs(90), run()).await {
        Ok(Ok(())) => (),
        _ => { eprintln!("operation failed; inspect privately (no automatic retry)"); std::process::exit(1); }
    }
}
