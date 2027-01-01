use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};

use serde::Serialize;
use tauri::ipc::Response;
use tauri::{AppHandle, Manager, Runtime};

// Vinculacion opcional con Lightroom Classic. El complemento (carpeta lightroom/ del proyecto) viene
// dentro del programa y se copia a la carpeta donde Lightroom busca sus complementos; deja la foto y
// sus datos en la carpeta "lightroom-entrada" de los datos del programa, que se lee de aca. Recer
// Studio funciona igual sin todo esto.
const INFO_LUA: &str = include_str!("../../../../lightroom/RecerStudio.lrplugin/Info.lua");
const CARGAR_OBRA_LUA: &str = include_str!("../../../../lightroom/RecerStudio.lrplugin/CargarObra.lua");
const VIGILAR_PEDIDOS_LUA: &str = include_str!("../../../../lightroom/RecerStudio.lrplugin/VigilarPedidos.lua");
const TEXTOS_ES: &str = include_str!("../../../../lightroom/RecerStudio.lrplugin/TranslatedStrings_es.txt");

/// Los archivos del complemento para esta instalacion: el identificador del programa va dentro de los
/// archivos (asi cada programa instalado recibe lo suyo) y, segun la licencia, hay un acceso para Recer
/// Studio ("personal"), uno para Recer Space ("galeria") o los dos.
fn archivos(identificador: &str, edicion: &str) -> Vec<(String, String)> {
    let studio = edicion == "personal" || edicion == "personal_galeria";
    let space = edicion == "galeria" || edicion == "personal_galeria";
    let mut menus: Vec<String> = Vec::new();
    let mut lista: Vec<(String, String)> = Vec::new();
    let mut agregar = |destino: &str, clave: &str, texto: &str, archivo: &str| {
        menus.push(format!(
            "    {{\n      title = LOC \"$$$/RecerStudio/{clave}={texto}\",\n      file = '{archivo}',\n      enabledWhen = 'photosSelected',\n    }},"
        ));
        lista.push((
            archivo.to_string(),
            CARGAR_OBRA_LUA.replace("__IDENTIFICADOR__", identificador).replace("__DESTINO__", destino),
        ));
    };
    if studio {
        agregar("personal", "MenuStudio", "Add artwork to Recer Studio…", "CargarEnStudio.lua");
    }
    if space {
        agregar("galeria", "MenuSpace", "Add artwork to Recer Space…", "CargarEnSpace.lua");
    }
    lista.push(("Info.lua".to_string(), INFO_LUA.replace("__MENUS__", &menus.join("\n"))));
    lista.push((
        "VigilarPedidos.lua".to_string(),
        VIGILAR_PEDIDOS_LUA.replace("__IDENTIFICADOR__", identificador),
    ));
    lista.push(("TranslatedStrings_es.txt".to_string(), TEXTOS_ES.to_string()));
    lista
}

const NOMBRE_CARPETA: &str = "RecerStudio.lrplugin";
// Nombre que tenia el complemento antes del cambio de marca (Galeris Studio).
const NOMBRE_CARPETA_ANTIGUA: &str = "GalerisStudio.lrplugin";

// Borra el complemento con el nombre anterior, si quedo instalado, para que
// Lightroom no muestre dos entradas del mismo complemento.
fn quitar_complemento_antiguo() {
    if let Ok(modulos) = carpeta_modulos() {
        let _ = fs::remove_dir_all(modulos.join(NOMBRE_CARPETA_ANTIGUA));
    }
}
const CARPETA_ENTRADA: &str = "lightroom-entrada";
const CARPETA_PEDIDO: &str = "lightroom-pedido";

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EstadoLightroom {
    pub instalado: bool,
    /// Instalado, pero distinto del que trae esta version del programa (por ejemplo, tras una actualizacion).
    pub desactualizado: bool,
    pub lightroom_encontrado: bool,
    pub carpeta: String,
}

#[cfg(not(target_os = "windows"))]
fn carpeta_modulos() -> Result<PathBuf, String> {
    let home = std::env::var("HOME").map_err(|_| "No se encontró la carpeta personal.".to_string())?;
    Ok(PathBuf::from(home).join("Library/Application Support/Adobe/Lightroom/Modules"))
}

// En Windows los complementos de Lightroom viven en %APPDATA%\Adobe\Lightroom\Modules.
#[cfg(target_os = "windows")]
fn carpeta_modulos() -> Result<PathBuf, String> {
    let datos = std::env::var("APPDATA").map_err(|_| "No se encontró la carpeta de datos del usuario.".to_string())?;
    Ok(PathBuf::from(datos).join("Adobe").join("Lightroom").join("Modules"))
}

// Donde Adobe instala Lightroom Classic en Windows (o None si no esta).
#[cfg(target_os = "windows")]
fn lightroom_exe() -> Option<PathBuf> {
    ["ProgramFiles", "ProgramW6432"]
        .iter()
        .filter_map(|v| std::env::var(v).ok())
        .map(|base| PathBuf::from(base).join("Adobe").join("Adobe Lightroom Classic").join("Lightroom.exe"))
        .find(|ruta| ruta.exists())
}

#[cfg(target_os = "windows")]
fn lightroom_instalado() -> bool {
    lightroom_exe().is_some()
}

#[cfg(not(target_os = "windows"))]
fn lightroom_instalado() -> bool {
    Path::new("/Applications/Adobe Lightroom Classic").exists()
}

fn carpeta_complemento() -> Result<PathBuf, String> {
    Ok(carpeta_modulos()?.join(NOMBRE_CARPETA))
}

fn carpeta_entrada<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    Ok(app.path().app_data_dir().map_err(|e| e.to_string())?.join(CARPETA_ENTRADA))
}

fn carpeta_pedido<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    Ok(app.path().app_data_dir().map_err(|e| e.to_string())?.join(CARPETA_PEDIDO))
}

#[tauri::command]
pub fn estado_lightroom<R: Runtime>(app: AppHandle<R>, edicion: String) -> Result<EstadoLightroom, String> {
    let archivos = archivos(&app.config().identifier, &edicion);
    let complemento = carpeta_complemento()?;
    let modulos = carpeta_modulos()?;
    let instalado = complemento.join("Info.lua").exists();
    let desactualizado = instalado
        && (archivos
            .iter()
            .any(|(nombre, contenido)| fs::read_to_string(complemento.join(nombre)).map(|c| c != *contenido).unwrap_or(true))
            || sobran_archivos(&complemento, &archivos));
    Ok(EstadoLightroom {
        instalado,
        desactualizado,
        lightroom_encontrado: lightroom_instalado() || modulos.parent().map(|p| p.exists()).unwrap_or(false),
        carpeta: complemento.to_string_lossy().into_owned(),
    })
}

#[tauri::command]
pub fn instalar_complemento_lightroom<R: Runtime>(app: AppHandle<R>, edicion: String) -> Result<(), String> {
    quitar_complemento_antiguo();
    let carpeta = carpeta_complemento()?;
    fs::create_dir_all(&carpeta).map_err(|e| e.to_string())?;
    let archivos = archivos(&app.config().identifier, &edicion);
    // Si antes habia un acceso que esta licencia ya no incluye (o el archivo viejo CargarObra.lua), se saca.
    if let Ok(entradas) = fs::read_dir(&carpeta) {
        for entrada in entradas.flatten() {
            let nombre = entrada.file_name().to_string_lossy().into_owned();
            if nombre.ends_with(".lua") && !archivos.iter().any(|(n, _)| *n == nombre) {
                let _ = fs::remove_file(entrada.path());
            }
        }
    }
    for (nombre, contenido) in &archivos {
        fs::write(carpeta.join(nombre), contenido).map_err(|e| e.to_string())?;
    }
    Ok(())
}

// Hay algun .lua en la carpeta del complemento que esta instalacion ya no trae (ej. el acceso a Space tras un cambio de licencia).
fn sobran_archivos(carpeta: &Path, archivos: &[(String, String)]) -> bool {
    fs::read_dir(carpeta)
        .map(|entradas| {
            entradas.flatten().any(|e| {
                let nombre = e.file_name().to_string_lossy().into_owned();
                nombre.ends_with(".lua") && !archivos.iter().any(|(n, _)| *n == nombre)
            })
        })
        .unwrap_or(false)
}

// Solo borra la carpeta propia del complemento (RecerStudio.lrplugin), nunca la de los demas complementos.
#[tauri::command]
pub fn quitar_complemento_lightroom() -> Result<(), String> {
    quitar_complemento_antiguo();
    let carpeta = carpeta_complemento()?;
    if carpeta.exists() {
        fs::remove_dir_all(&carpeta).map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// El contenido de entrada.json, o None si Lightroom no mando nada.
#[tauri::command]
pub fn leer_envio_lightroom<R: Runtime>(app: AppHandle<R>) -> Result<Option<String>, String> {
    let archivo = carpeta_entrada(&app)?.join("entrada.json");
    if !archivo.exists() {
        return Ok(None);
    }
    fs::read_to_string(archivo).map(Some).map_err(|e| e.to_string())
}

/// La foto que dejo Lightroom. Solo se acepta un nombre de archivo suelto (el nombre viene de un archivo externo).
#[tauri::command]
pub fn leer_imagen_envio_lightroom<R: Runtime>(app: AppHandle<R>, nombre: String) -> Result<Response, String> {
    if nombre.is_empty() || nombre.contains('/') || nombre.contains('\\') || nombre.contains("..") {
        return Err("nombre de archivo no válido".into());
    }
    let bytes = fs::read(carpeta_entrada(&app)?.join(nombre)).map_err(|e| e.to_string())?;
    Ok(Response::new(bytes))
}

/// Vacia la carpeta de entrada, para que el mismo envio no se cargue dos veces.
#[tauri::command]
pub fn borrar_envio_lightroom<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    let carpeta = carpeta_entrada(&app)?;
    if carpeta.exists() {
        fs::remove_dir_all(carpeta).map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Pide abrir una foto en Lightroom Classic (boton "Abrir en Lightroom" de una obra, direccion
/// opuesta a leer_envio_lightroom): deja la ruta en un archivo que el complemento, ya corriendo
/// dentro de Lightroom (VigilarPedidos.lua), revisa cada tanto, y trae Lightroom al frente. Si
/// Lightroom no esta corriendo, lo abre — el pedido espera en el archivo hasta que el complemento
/// termine de cargar y lo revise.
#[tauri::command]
pub fn pedir_abrir_en_lightroom<R: Runtime>(app: AppHandle<R>, ruta: String) -> Result<(), String> {
    let carpeta = carpeta_pedido(&app)?;
    fs::create_dir_all(&carpeta).map_err(|e| e.to_string())?;
    fs::write(carpeta.join("pedido.txt"), ruta).map_err(|e| e.to_string())?;
    traer_lightroom_al_frente()
}

/// Guarda el enmarcado junto al archivo original (sin pisar nada) y le pide al complemento que lo
/// agregue al catálogo, apilado con el original. Devuelve la ruta del archivo nuevo.
#[tauri::command]
pub fn guardar_enmarcado_en_lightroom<R: Runtime>(
    app: AppHandle<R>,
    original: String,
    bytes: Vec<u8>,
    extension: String,
) -> Result<String, String> {
    if extension != "jpg" && extension != "png" {
        return Err("Formato no admitido.".to_string());
    }
    let destino = guardar_al_lado(Path::new(&original), &bytes, &extension)?.to_string_lossy().into_owned();
    let carpeta = carpeta_pedido(&app)?;
    fs::create_dir_all(&carpeta).map_err(|e| e.to_string())?;
    fs::write(carpeta.join("agregar.txt"), format!("{destino}\n{original}")).map_err(|e| e.to_string())?;
    // El archivo ya quedó guardado: si Lightroom no abre, el pedido espera hasta la próxima vez.
    let _ = traer_lightroom_al_frente();
    Ok(destino)
}

fn traer_lightroom_al_frente() -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let exe = lightroom_exe().ok_or("no se encontró Adobe Lightroom Classic instalado")?;
        std::process::Command::new(exe).spawn().map_err(|e| e.to_string())?;
    }
    #[cfg(not(target_os = "windows"))]
    std::process::Command::new("open")
        .args(["-a", "Adobe Lightroom Classic"])
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}

fn guardar_al_lado(original: &Path, bytes: &[u8], extension: &str) -> Result<PathBuf, String> {
    if !original.is_absolute() || !original.is_file() {
        return Err("No se encontró el archivo original.".to_string());
    }
    let carpeta = original.parent().ok_or("No se encontró la carpeta del original.")?;
    let base = original.file_stem().ok_or("El original no tiene nombre.")?.to_string_lossy();
    for n in 1..1000 {
        let sufijo = if n == 1 { String::new() } else { format!("_{n}") };
        let destino = carpeta.join(format!("{base}_enmarcado{sufijo}.{extension}"));
        match OpenOptions::new().write(true).create_new(true).open(&destino) {
            Ok(mut archivo) => {
                if let Err(e) = archivo.write_all(bytes) {
                    drop(archivo);
                    let _ = fs::remove_file(&destino);
                    return Err(e.to_string());
                }
                return Ok(destino);
            }
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(e.to_string()),
        }
    }
    Err("Ya hay demasiados enmarcados de esta foto.".to_string())
}

#[cfg(test)]
mod pruebas {
    use super::*;

    #[test]
    fn no_pisa_archivos() {
        let dir = std::env::temp_dir().join(format!("recer-enmarcado-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        let original = dir.join("Foto.CR3");
        fs::write(&original, b"original").unwrap();
        let a = guardar_al_lado(&original, b"uno", "jpg").unwrap();
        let b = guardar_al_lado(&original, b"dos", "jpg").unwrap();
        assert_eq!(a, dir.join("Foto_enmarcado.jpg"));
        assert_eq!(b, dir.join("Foto_enmarcado_2.jpg"));
        assert_eq!(fs::read(&a).unwrap(), b"uno");
        assert_eq!(fs::read(&original).unwrap(), b"original");
        assert!(guardar_al_lado(&dir.join("no-existe.jpg"), b"x", "jpg").is_err());
        fs::remove_dir_all(&dir).unwrap();
    }
}
