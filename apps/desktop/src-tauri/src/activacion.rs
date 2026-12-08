// Activacion, revalidacion y baja de una computadora contra el servidor de Recer, mas el
// identificador estable de esta computadora. ESTE ARCHIVO ES IDENTICO en Recer Studio y
// Recer Proof (cada app lo lleva en su propio repositorio): si se cambia uno, cambiar el otro.
//
// Las respuestas del servidor traen una licencia firmada; esta capa solo la transporta. Quien la
// valida es licencia.rs (clave publica embebida), asi que un servidor falso no puede inventar licencias.
//
// El pedido HTTP se hace con "curl", que ya viene con macOS y Windows 10+: usa el certificado y
// el proxy del sistema y evita sumar una libreria de red a la app.

use std::io::Write;
use std::process::{Command, Stdio};

use serde::Serialize;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};

use crate::licencia::PRODUCTO;

/// Direccion del servidor. Se puede cambiar sin recompilar con la variable de entorno RECER_SERVIDOR
/// (para pruebas). Mientras el dominio no este definido, el archivo trae una direccion de ejemplo.
const SERVIDOR_POR_DEFECTO: &str = include_str!("licencia_servidor.txt");

pub fn url_servidor() -> Result<String, String> {
    let crudo = std::env::var("RECER_SERVIDOR").unwrap_or_else(|_| SERVIDOR_POR_DEFECTO.to_string());
    validar_url(crudo.trim())
}

fn validar_url(url: &str) -> Result<String, String> {
    let url = url.trim_end_matches('/');
    let local = url.starts_with("http://localhost") || url.starts_with("http://127.0.0.1");
    if !(url.starts_with("https://") || local) || url.contains(char::is_whitespace) || url.len() < 12 {
        return Err("La dirección del servidor de licencias no es válida.".to_string());
    }
    if url.contains("recer.ejemplo") {
        return Err("Todavía no está configurada la dirección del servidor de licencias en esta versión del programa.".to_string());
    }
    Ok(url.to_string())
}

/// Identificador de esta computadora: un hash del identificador de hardware que da el sistema
/// (no se guarda ni se envia el original, ni ningun dato personal). Es estable: no cambia al
/// actualizar la app ni al reiniciar. 32 caracteres hexadecimales.
pub fn equipo_id() -> Result<String, String> {
    let base = identificador_del_sistema()?;
    Ok(hash_equipo(&base))
}

fn hash_equipo(base: &str) -> String {
    let mut h = Sha256::new();
    h.update(b"recer-equipo-v1\n");
    h.update(base.trim().as_bytes());
    let hex: String = h.finalize().iter().map(|b| format!("{b:02x}")).collect();
    hex[..32].to_string()
}

#[cfg(target_os = "macos")]
fn identificador_del_sistema() -> Result<String, String> {
    let salida = Command::new("/usr/sbin/ioreg")
        .args(["-rd1", "-c", "IOPlatformExpertDevice"])
        .output()
        .map_err(|_| "No se pudo identificar esta computadora.".to_string())?;
    uuid_de_ioreg(&String::from_utf8_lossy(&salida.stdout)).ok_or_else(|| "No se pudo identificar esta computadora.".to_string())
}

#[cfg(any(target_os = "macos", test))]
fn uuid_de_ioreg(texto: &str) -> Option<String> {
    let linea = texto.lines().find(|l| l.contains("IOPlatformUUID"))?;
    let resto = linea.split('=').nth(1)?;
    let uuid = resto.trim().trim_matches('"');
    if uuid.is_empty() { None } else { Some(uuid.to_string()) }
}

#[cfg(target_os = "windows")]
fn identificador_del_sistema() -> Result<String, String> {
    let salida = Command::new("reg")
        .args(["query", r"HKLM\SOFTWARE\Microsoft\Cryptography", "/v", "MachineGuid"])
        .output()
        .map_err(|_| "No se pudo identificar esta computadora.".to_string())?;
    String::from_utf8_lossy(&salida.stdout)
        .split_whitespace()
        .last()
        .map(String::from)
        .ok_or_else(|| "No se pudo identificar esta computadora.".to_string())
}

#[cfg(all(not(target_os = "macos"), not(target_os = "windows")))]
fn identificador_del_sistema() -> Result<String, String> {
    std::fs::read_to_string("/etc/machine-id").map_err(|_| "No se pudo identificar esta computadora.".to_string())
}

/// Nombre de la computadora tal como lo ve el cliente (para reconocerla en "Mi cuenta").
pub fn nombre_equipo() -> String {
    #[cfg(target_os = "macos")]
    let nombre = Command::new("/usr/sbin/scutil").args(["--get", "ComputerName"]).output().ok();
    #[cfg(not(target_os = "macos"))]
    let nombre = Command::new("hostname").output().ok();
    let texto = nombre
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .unwrap_or_default();
    let limpio: String = texto.chars().filter(|c| !c.is_control()).take(80).collect();
    if limpio.is_empty() { "Mi computadora".to_string() } else { limpio }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EquipoInfo {
    pub equipo_id: String,
    pub nombre: String,
}

#[derive(Serialize)]
#[serde(tag = "tipo", rename_all = "camelCase")]
pub enum ErrorServidor {
    /// El servidor respondio y rechazo el pedido (codigo para decidir, mensaje para mostrar).
    Servidor { codigo: String, mensaje: String },
    /// No se pudo hablar con el servidor (sin internet, direccion mal configurada...).
    Red { motivo: String },
}

fn red(motivo: &str) -> ErrorServidor {
    ErrorServidor::Red { motivo: motivo.to_string() }
}

pub(crate) fn post(ruta: &str, cuerpo: &Value) -> Result<Value, ErrorServidor> {
    let base = url_servidor().map_err(|m| ErrorServidor::Red { motivo: m })?;
    let url = format!("{base}/api/v1/{ruta}");
    let mut hijo = Command::new("curl")
        .args([
            "--silent",
            "--show-error",
            "--max-time",
            "20",
            "--connect-timeout",
            "10",
            "--proto",
            "=http,https",
            "--request",
            "POST",
            "--header",
            "Content-Type: application/json",
            "--data-binary",
            "@-",
            "--write-out",
            "\n%{http_code}",
            &url,
        ])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|_| red("No se pudo iniciar la conexión con el servidor."))?;
    if let Some(mut stdin) = hijo.stdin.take() {
        let _ = stdin.write_all(cuerpo.to_string().as_bytes());
    }
    let salida = hijo.wait_with_output().map_err(|_| red("No se pudo conectar con el servidor."))?;
    if !salida.status.success() {
        return Err(red("No se pudo conectar con el servidor. Revisá tu conexión a internet y probá de nuevo."));
    }
    interpretar_respuesta(&String::from_utf8_lossy(&salida.stdout))
}

/// La salida de curl es "<cuerpo>\n<codigo HTTP>".
fn interpretar_respuesta(salida: &str) -> Result<Value, ErrorServidor> {
    let (cuerpo, codigo) = salida.rsplit_once('\n').ok_or_else(|| red("Respuesta inesperada del servidor."))?;
    let http: u16 = codigo.trim().parse().unwrap_or(0);
    let json: Option<Value> = serde_json::from_str(cuerpo).ok();
    match (http, json) {
        (200..=299, Some(v)) if v["ok"] == json!(true) => Ok(v),
        (_, Some(v)) if v["ok"] == json!(false) => Err(ErrorServidor::Servidor {
            codigo: v["codigo"].as_str().unwrap_or("error").to_string(),
            mensaje: v["mensaje"].as_str().unwrap_or("El servidor rechazó el pedido.").to_string(),
        }),
        _ => Err(ErrorServidor::Red { motivo: format!("El servidor respondió algo inesperado (código {http}). Probá de nuevo más tarde.") }),
    }
}

fn licencia_de(respuesta: &Value) -> Result<String, ErrorServidor> {
    serde_json::to_string(&respuesta["licencia"]).map_err(|_| red("Respuesta inesperada del servidor."))
}

#[tauri::command]
pub async fn equipo_info() -> Result<EquipoInfo, String> {
    Ok(EquipoInfo { equipo_id: equipo_id()?, nombre: nombre_equipo() })
}

/// Activa esta computadora con el mail y la clave de compra. Devuelve la licencia v2 firmada (texto JSON).
#[tauri::command]
pub async fn activar_en_linea(email: String, clave: String, idioma: String) -> Result<String, ErrorServidor> {
    tauri::async_runtime::spawn_blocking(move || {
        let id = equipo_id().map_err(|m| ErrorServidor::Red { motivo: m })?;
        let r = post(
            "activar",
            &json!({ "producto": PRODUCTO, "email": email.trim(), "clave": clave.trim(), "equipo_id": id, "equipo_nombre": nombre_equipo(), "idioma": idioma }),
        )?;
        licencia_de(&r)
    })
    .await
    .map_err(|_| red("Se interrumpió la conexión."))?
}

/// Pide al servidor una licencia nueva (fechas al dia) a cambio de la actual.
#[tauri::command]
pub async fn revalidar_en_linea(contenido: String, idioma: String) -> Result<String, ErrorServidor> {
    tauri::async_runtime::spawn_blocking(move || {
        let licencia: Value = serde_json::from_str(&contenido).map_err(|_| red("La licencia guardada está dañada."))?;
        let r = post("revalidar", &json!({ "licencia": licencia, "idioma": idioma }))?;
        licencia_de(&r)
    })
    .await
    .map_err(|_| red("Se interrumpió la conexión."))?
}

/// Libera esta computadora en el servidor (cuenta para el limite de cambios por año).
#[tauri::command]
pub async fn desactivar_en_linea(contenido: String, idioma: String) -> Result<(), ErrorServidor> {
    tauri::async_runtime::spawn_blocking(move || {
        let licencia: Value = serde_json::from_str(&contenido).map_err(|_| red("La licencia guardada está dañada."))?;
        post("desactivar", &json!({ "licencia": licencia, "idioma": idioma })).map(|_| ())
    })
    .await
    .map_err(|_| red("Se interrumpió la conexión."))?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn el_hash_del_equipo_es_estable_y_corto() {
        let a = hash_equipo("AAAA-BBBB");
        assert_eq!(a, hash_equipo("  AAAA-BBBB\n"));
        assert_eq!(a.len(), 32);
        assert!(a.chars().all(|c| c.is_ascii_hexdigit()));
        assert_ne!(a, hash_equipo("AAAA-BBBC"));
    }

    #[test]
    fn lee_el_uuid_de_ioreg() {
        let texto = "  |   \"IOPlatformSerialNumber\" = \"XYZ\"\n  |   \"IOPlatformUUID\" = \"11111111-2222-3333-4444-555555555555\"\n";
        assert_eq!(uuid_de_ioreg(texto).as_deref(), Some("11111111-2222-3333-4444-555555555555"));
        assert_eq!(uuid_de_ioreg("nada"), None);
    }

    #[test]
    fn solo_acepta_https_o_localhost() {
        assert!(validar_url("https://recer.com.ar/").is_ok());
        assert_eq!(validar_url("https://recer.com.ar/").ok().as_deref(), Some("https://recer.com.ar"));
        assert!(validar_url("http://localhost:8080").is_ok());
        assert!(validar_url("http://recer.com.ar").is_err());
        assert!(validar_url("ftp://recer.com.ar").is_err());
        assert!(validar_url("https://recer.ejemplo").is_err());
    }

    #[test]
    fn interpreta_las_respuestas_del_servidor() {
        let ok = interpretar_respuesta("{\"ok\":true,\"licencia\":{\"a\":1}}\n200");
        assert!(ok.is_ok());
        match interpretar_respuesta("{\"ok\":false,\"codigo\":\"limite_equipos\",\"mensaje\":\"Hola\"}\n409") {
            Err(ErrorServidor::Servidor { codigo, mensaje }) => {
                assert_eq!(codigo, "limite_equipos");
                assert_eq!(mensaje, "Hola");
            }
            _ => panic!("debia ser un error del servidor"),
        }
        assert!(matches!(interpretar_respuesta("<html>502</html>\n502"), Err(ErrorServidor::Red { .. })));
        assert!(matches!(interpretar_respuesta("{\"ok\":true}\n500"), Err(ErrorServidor::Red { .. })));
        assert!(matches!(interpretar_respuesta("basura"), Err(ErrorServidor::Red { .. })));
    }
}
