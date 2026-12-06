use base64::{engine::general_purpose::STANDARD, Engine as _};
use ed25519_dalek::{Signature, VerifyingKey};
use serde::{Deserialize, Serialize};

// Licencia firmada (Ed25519). Se valida sin internet contra una clave publica
// embebida. Hay dos formatos (definidos en docs/formato-licencia.md del
// repositorio recer-sitio — ahi esta el texto exacto que se firma):
//  - v1: archivo suelto emitido a mano, sin control de equipos (clientes que hoy
//    prueban gratis). Se sigue aceptando durante la transicion.
//  - v2: la entrega el servidor al activar; esta atada a UNA computadora
//    (equipo_id), hay que revalidarla por internet cada 30 dias y, si es un
//    abono vencido, la app queda en solo lectura.
// La clave publica si se commitea (no es secreta) y se embebe en el binario.
const CLAVE_PUBLICA_B64: &str = include_str!("licencia_clave_publica.txt");

/// Producto que esta app le pide al servidor y que tiene que figurar en la licencia v2.
pub const PRODUCTO: &str = "studio";

const EDICIONES: [&str; 3] = ["personal", "galeria", "personal_galeria"];

#[derive(Deserialize)]
struct Version {
    version: u32,
}

#[derive(Deserialize)]
struct LicenciaV1 {
    edicion: String,
    titular: String,
    email: String,
    emitida: String,
    vence: Option<String>,
    firma: String,
}

#[derive(Deserialize)]
struct LicenciaV2 {
    producto: String,
    #[serde(default)]
    edicion: Option<String>,
    modalidad: String,
    titular: String,
    email: String,
    licencia_id: String,
    equipo_id: String,
    emitida: String,
    #[serde(default)]
    vence: Option<String>,
    #[serde(default)]
    actualizaciones_hasta: Option<String>,
    revalidar_antes: String,
    firma: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LicenciaValida {
    pub firma: String,
    pub edicion: String,
    pub titular: String,
    pub email: String,
    pub emitida: String,
    pub vence: Option<String>,
    pub version: u32,
    /// "perpetua" | "abono" (v1: sin dato).
    pub modalidad: Option<String>,
    /// "normal" | "solo_lectura" (abono vencido).
    pub modo: String,
    pub actualizaciones_hasta: Option<String>,
    pub revalidar_antes: Option<String>,
}

/// A diferencia de "invalida" (firma rota, archivo corrupto, otra computadora...),
/// "vencida" (solo v1) y "revalidar" (v2 sin conexion por mas de 30 dias) traen la
/// firma, para que el JS pueda recordarla / pedir conexion.
#[derive(Serialize)]
#[serde(tag = "tipo", rename_all = "camelCase")]
pub enum ErrorLicencia {
    Vencida { firma: String, vence: String },
    Revalidar {
        firma: String,
        #[serde(rename = "revalidarAntes")]
        revalidar_antes: String,
    },
    Invalida { motivo: String },
}

fn invalida(motivo: &str) -> ErrorLicencia {
    ErrorLicencia::Invalida { motivo: motivo.to_string() }
}

/// El string que se firma (version 1). A proposito NO es JSON canonico. Tiene que
/// ser identico, byte a byte, al de recer-sitio (app/firma.php, cadenaV1Studio).
fn armar_string_firmado(edicion: &str, titular: &str, email: &str, emitida: &str, vence: Option<&str>) -> String {
    format!(
        "galeris-licencia-v1\n{edicion}\n{titular}\n{email}\n{emitida}\n{}\n",
        vence.unwrap_or("")
    )
}

/// El string que se firma (version 2). Identico a cadenaV2 de recer-sitio.
fn armar_string_firmado_v2(l: &LicenciaV2) -> String {
    format!(
        "recer-licencia-v2\n{}\n{}\n{}\n{}\n{}\n{}\n{}\n{}\n{}\n{}\n{}\n",
        l.producto,
        l.edicion.as_deref().unwrap_or(""),
        l.modalidad,
        l.titular,
        l.email,
        l.licencia_id,
        l.equipo_id,
        l.emitida,
        l.vence.as_deref().unwrap_or(""),
        l.actualizaciones_hasta.as_deref().unwrap_or(""),
        l.revalidar_antes
    )
}

fn clave_publica_embebida() -> Result<VerifyingKey, String> {
    let bytes = STANDARD
        .decode(CLAVE_PUBLICA_B64.trim())
        .map_err(|_| "Clave pública embebida corrupta.".to_string())?;
    let arreglo: [u8; 32] = bytes
        .try_into()
        .map_err(|_| "Clave pública embebida con longitud inválida.".to_string())?;
    VerifyingKey::from_bytes(&arreglo).map_err(|_| "Clave pública embebida inválida.".to_string())
}

fn verificar_firma(clave_publica: &VerifyingKey, mensaje: &str, firma_b64: &str) -> Result<(), ErrorLicencia> {
    let firma_bytes = STANDARD
        .decode(firma_b64)
        .map_err(|_| invalida("La firma de la licencia no es válida."))?;
    let firma_arreglo: [u8; 64] = firma_bytes
        .try_into()
        .map_err(|_| invalida("La firma de la licencia no es válida."))?;
    clave_publica
        .verify_strict(mensaje.as_bytes(), &Signature::from_bytes(&firma_arreglo))
        .map_err(|_| invalida("La firma de la licencia no es válida."))
}

// Nucleo puro (sin IO, sin #[tauri::command]): toma la clave publica y el
// identificador de esta computadora por parametro para poder testearse.
fn verificar_con_clave(
    contenido: &str,
    hoy: &str,
    clave_publica: &VerifyingKey,
    equipo_actual: &dyn Fn() -> Result<String, String>,
) -> Result<LicenciaValida, ErrorLicencia> {
    let danada = || invalida("El archivo de licencia está dañado o no es válido.");
    let v: Version = serde_json::from_str(contenido).map_err(|_| danada())?;
    match v.version {
        1 => verificar_v1(contenido, hoy, clave_publica),
        2 => verificar_v2(contenido, hoy, clave_publica, equipo_actual),
        _ => Err(invalida("Esta versión del programa no entiende este formato de licencia.")),
    }
}

fn verificar_v1(contenido: &str, hoy: &str, clave_publica: &VerifyingKey) -> Result<LicenciaValida, ErrorLicencia> {
    let datos: LicenciaV1 = serde_json::from_str(contenido).map_err(|_| invalida("El archivo de licencia está dañado o no es válido."))?;
    if !EDICIONES.contains(&datos.edicion.as_str()) {
        return Err(invalida("La edición indicada en la licencia no es válida."));
    }
    let mensaje = armar_string_firmado(&datos.edicion, &datos.titular, &datos.email, &datos.emitida, datos.vence.as_deref());
    verificar_firma(clave_publica, &mensaje, &datos.firma)?;

    if let Some(vence) = &datos.vence {
        // Comparacion de texto, sin parsear fechas: "hoy" y "vence" vienen siempre
        // en formato ISO AAAA-MM-DD, que ordena igual alfabetica que cronologicamente.
        if hoy > vence.as_str() {
            return Err(ErrorLicencia::Vencida { firma: datos.firma.clone(), vence: vence.clone() });
        }
    }

    Ok(LicenciaValida {
        firma: datos.firma,
        edicion: datos.edicion,
        titular: datos.titular,
        email: datos.email,
        emitida: datos.emitida,
        vence: datos.vence,
        version: 1,
        modalidad: None,
        modo: "normal".to_string(),
        actualizaciones_hasta: None,
        revalidar_antes: None,
    })
}

fn verificar_v2(
    contenido: &str,
    hoy: &str,
    clave_publica: &VerifyingKey,
    equipo_actual: &dyn Fn() -> Result<String, String>,
) -> Result<LicenciaValida, ErrorLicencia> {
    let datos: LicenciaV2 = serde_json::from_str(contenido).map_err(|_| invalida("El archivo de licencia está dañado o no es válido."))?;
    verificar_firma(clave_publica, &armar_string_firmado_v2(&datos), &datos.firma)?;

    if datos.producto != PRODUCTO {
        return Err(invalida("Esta licencia es de otro producto de Recer."));
    }
    let edicion = datos.edicion.clone().unwrap_or_default();
    if !EDICIONES.contains(&edicion.as_str()) {
        return Err(invalida("La edición indicada en la licencia no es válida."));
    }
    if !matches!(datos.modalidad.as_str(), "perpetua" | "abono") {
        return Err(invalida("La modalidad indicada en la licencia no es válida."));
    }
    let equipo = equipo_actual().map_err(|e| ErrorLicencia::Invalida { motivo: e })?;
    if datos.equipo_id != equipo {
        return Err(invalida("Esta licencia está activada en otra computadora. Activala de nuevo con tu mail y tu clave."));
    }
    if hoy > datos.revalidar_antes.as_str() {
        return Err(ErrorLicencia::Revalidar { firma: datos.firma.clone(), revalidar_antes: datos.revalidar_antes.clone() });
    }
    let vencido = datos.modalidad == "abono" && datos.vence.as_deref().map_or(true, |v| hoy > v);

    Ok(LicenciaValida {
        firma: datos.firma,
        edicion,
        titular: datos.titular,
        email: datos.email,
        emitida: datos.emitida,
        vence: datos.vence,
        version: 2,
        modalidad: Some(datos.modalidad),
        modo: if vencido { "solo_lectura" } else { "normal" }.to_string(),
        actualizaciones_hasta: datos.actualizaciones_hasta,
        revalidar_antes: Some(datos.revalidar_antes),
    })
}

/// Valida el contenido de un archivo de licencia ya leido (el JS lo lee del store local, o
/// viene de la respuesta del servidor) contra la clave publica embebida. "hoy" lo manda el
/// JS (ya tiene todayISO()) para no necesitar ningun crate de fechas aca. El identificador
/// de la computadora se calcula aca, solo si la licencia es v2.
#[tauri::command]
pub fn validar_licencia(contenido: String, hoy: String) -> Result<LicenciaValida, ErrorLicencia> {
    let clave_publica = clave_publica_embebida().map_err(|motivo| ErrorLicencia::Invalida { motivo })?;
    verificar_con_clave(&contenido, &hoy, &clave_publica, &crate::activacion::equipo_id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use ed25519_dalek::{Signer, SigningKey};

    // Semilla fija: deterministico, sin RNG real, para que los tests no
    // dependan de la clave publica embebida de verdad.
    fn clave_de_prueba() -> SigningKey {
        SigningKey::from_bytes(&[7u8; 32])
    }

    fn aqui() -> Result<String, String> {
        Ok("EQUIPO-ESTE-0001".to_string())
    }

    fn licencia_de_prueba_json(firmante: &SigningKey, vence: Option<&str>) -> String {
        let edicion = "personal_galeria";
        let titular = "Artista de Prueba";
        let email = "prueba@ejemplo.com";
        let emitida = "2026-01-01";
        let mensaje = armar_string_firmado(edicion, titular, email, emitida, vence);
        let firma = firmante.sign(mensaje.as_bytes());
        serde_json::json!({
            "version": 1,
            "edicion": edicion,
            "titular": titular,
            "email": email,
            "emitida": emitida,
            "vence": vence,
            "firma": STANDARD.encode(firma.to_bytes()),
        })
        .to_string()
    }

    fn v2_json(firmante: &SigningKey, producto: &str, modalidad: &str, vence: Option<&str>, equipo: &str, revalidar_antes: &str) -> String {
        let mut l = LicenciaV2 {
            producto: producto.to_string(),
            edicion: Some("galeria".to_string()),
            modalidad: modalidad.to_string(),
            titular: "Ñandú Pérez".to_string(),
            email: "prueba@ejemplo.com".to_string(),
            licencia_id: "0123456789abcdef".to_string(),
            equipo_id: equipo.to_string(),
            emitida: "2026-12-06".to_string(),
            vence: vence.map(String::from),
            actualizaciones_hasta: Some("2027-12-06".to_string()),
            revalidar_antes: revalidar_antes.to_string(),
            firma: String::new(),
        };
        l.firma = STANDARD.encode(firmante.sign(armar_string_firmado_v2(&l).as_bytes()).to_bytes());
        serde_json::json!({
            "version": 2, "producto": l.producto, "edicion": l.edicion, "modalidad": l.modalidad,
            "titular": l.titular, "email": l.email, "licencia_id": l.licencia_id, "equipo_id": l.equipo_id,
            "emitida": l.emitida, "vence": l.vence, "actualizaciones_hasta": l.actualizaciones_hasta,
            "revalidar_antes": l.revalidar_antes, "firma": l.firma,
        })
        .to_string()
    }

    #[test]
    fn accepts_a_valid_license() {
        let firmante = clave_de_prueba();
        let contenido = licencia_de_prueba_json(&firmante, None);
        let resultado = verificar_con_clave(&contenido, "2026-06-01", &firmante.verifying_key(), &aqui);
        assert!(resultado.is_ok());
    }

    #[test]
    fn rejects_a_tampered_signature() {
        let firmante = clave_de_prueba();
        let contenido = licencia_de_prueba_json(&firmante, None).replace("Artista de Prueba", "Otro Nombre");
        let resultado = verificar_con_clave(&contenido, "2026-06-01", &firmante.verifying_key(), &aqui);
        assert!(resultado.is_err());
    }

    #[test]
    fn rejects_an_expired_license() {
        let firmante = clave_de_prueba();
        let contenido = licencia_de_prueba_json(&firmante, Some("2026-01-31"));
        let resultado = verificar_con_clave(&contenido, "2026-06-01", &firmante.verifying_key(), &aqui);
        assert!(matches!(resultado, Err(ErrorLicencia::Vencida { .. })));
    }

    #[test]
    fn rejects_an_unsupported_version() {
        let firmante = clave_de_prueba();
        let contenido = licencia_de_prueba_json(&firmante, None).replacen("\"version\":1", "\"version\":3", 1);
        let resultado = verificar_con_clave(&contenido, "2026-06-01", &firmante.verifying_key(), &aqui);
        assert!(resultado.is_err());
    }

    #[test]
    fn v1_relabeled_as_v2_is_rejected() {
        let firmante = clave_de_prueba();
        let contenido = licencia_de_prueba_json(&firmante, None).replacen("\"version\":1", "\"version\":2", 1);
        assert!(verificar_con_clave(&contenido, "2026-06-01", &firmante.verifying_key(), &aqui).is_err());
    }

    #[test]
    fn v2_valid_on_this_computer() {
        let f = clave_de_prueba();
        let c = v2_json(&f, "studio", "perpetua", None, "EQUIPO-ESTE-0001", "2027-01-05");
        let r = verificar_con_clave(&c, "2026-12-20", &f.verifying_key(), &aqui).ok().unwrap();
        assert_eq!(r.version, 2);
        assert_eq!(r.modo, "normal");
        assert_eq!(r.edicion, "galeria");
        assert_eq!(r.actualizaciones_hasta.as_deref(), Some("2027-12-06"));
    }

    #[test]
    fn v2_from_another_computer_is_rejected() {
        let f = clave_de_prueba();
        let c = v2_json(&f, "studio", "perpetua", None, "EQUIPO-OTRA-0002", "2027-01-05");
        assert!(matches!(verificar_con_clave(&c, "2026-12-20", &f.verifying_key(), &aqui), Err(ErrorLicencia::Invalida { .. })));
    }

    #[test]
    fn v2_for_another_product_is_rejected() {
        let f = clave_de_prueba();
        let c = v2_json(&f, "proof", "perpetua", None, "EQUIPO-ESTE-0001", "2027-01-05");
        assert!(matches!(verificar_con_clave(&c, "2026-12-20", &f.verifying_key(), &aqui), Err(ErrorLicencia::Invalida { .. })));
    }

    #[test]
    fn v2_needs_revalidation_after_the_offline_limit() {
        let f = clave_de_prueba();
        let c = v2_json(&f, "studio", "perpetua", None, "EQUIPO-ESTE-0001", "2027-01-05");
        // El ultimo dia sigue valida; al dia siguiente pide conexion.
        assert!(verificar_con_clave(&c, "2027-01-05", &f.verifying_key(), &aqui).is_ok());
        assert!(matches!(
            verificar_con_clave(&c, "2027-01-06", &f.verifying_key(), &aqui),
            Err(ErrorLicencia::Revalidar { .. })
        ));
    }

    #[test]
    fn v2_expired_subscription_is_read_only_not_rejected() {
        let f = clave_de_prueba();
        let c = v2_json(&f, "studio", "abono", Some("2026-12-31"), "EQUIPO-ESTE-0001", "2027-01-05");
        assert_eq!(verificar_con_clave(&c, "2026-12-31", &f.verifying_key(), &aqui).ok().unwrap().modo, "normal");
        assert_eq!(verificar_con_clave(&c, "2027-01-01", &f.verifying_key(), &aqui).ok().unwrap().modo, "solo_lectura");
    }

    #[test]
    fn v2_any_changed_field_breaks_the_signature() {
        let f = clave_de_prueba();
        let c = v2_json(&f, "studio", "abono", Some("2026-12-31"), "EQUIPO-ESTE-0001", "2027-01-05");
        for (viejo, nuevo) in [
            ("2026-12-31", "2030-12-31"),
            ("\"abono\"", "\"perpetua\""),
            ("Ñandú Pérez", "Otra Persona"),
            ("2027-12-06", "2030-12-06"),
            ("\"galeria\"", "\"personal_galeria\""),
        ] {
            let alterada = c.replacen(viejo, nuevo, 1);
            assert!(
                verificar_con_clave(&alterada, "2026-12-20", &f.verifying_key(), &aqui).is_err(),
                "cambiar {viejo} debia romper la firma"
            );
        }
    }

    /// Prueba de punta a punta contra el servidor PHP local (recer-sitio). No corre sola:
    ///   RECER_SERVIDOR=http://localhost:8080 RECER_CLAVE_PUBLICA_PRUEBA=<base64> RECER_EMAIL=... RECER_CLAVE=... \
    ///   cargo test --lib e2e_contra_el_servidor_local -- --ignored --nocapture
    #[test]
    #[ignore]
    fn e2e_contra_el_servidor_local() {
        use crate::activacion::{equipo_id, post};
        use serde_json::json;
        let var = |n: &str| std::env::var(n).unwrap_or_else(|_| panic!("falta {n}"));
        let publica = STANDARD.decode(var("RECER_CLAVE_PUBLICA_PRUEBA")).unwrap();
        let clave = VerifyingKey::from_bytes(&publica.try_into().unwrap()).unwrap();
        let mi_equipo = || equipo_id();
        let hoy = "2026-12-06";

        let r = post("activar", &json!({"producto": PRODUCTO, "email": var("RECER_EMAIL"), "clave": var("RECER_CLAVE"),
                     "equipo_id": equipo_id().unwrap(), "equipo_nombre": "Prueba e2e"})).ok().expect("activar");
        let licencia = serde_json::to_string(&r["licencia"]).unwrap();
        let v = verificar_con_clave(&licencia, hoy, &clave, &mi_equipo).ok().expect("la licencia del servidor valida en la app");
        assert_eq!(v.version, 2);
        assert_eq!(v.modo, "normal");

        let r2 = post("revalidar", &json!({"licencia": r["licencia"]})).ok().expect("revalidar");
        assert!(verificar_con_clave(&serde_json::to_string(&r2["licencia"]).unwrap(), hoy, &clave, &mi_equipo).is_ok());

        post("desactivar", &json!({"licencia": r["licencia"]})).ok().expect("desactivar");
        match post("revalidar", &json!({"licencia": r["licencia"]})) {
            Err(crate::activacion::ErrorServidor::Servidor { codigo, .. }) => assert_eq!(codigo, "equipo_liberado"),
            _ => panic!("tras desactivar, revalidar debia rechazar"),
        }
        // Clave equivocada: mismo mensaje generico.
        match post("activar", &json!({"producto": PRODUCTO, "email": var("RECER_EMAIL"), "clave": "RECER-AAAA-AAAA",
                   "equipo_id": equipo_id().unwrap(), "equipo_nombre": "x"})) {
            Err(crate::activacion::ErrorServidor::Servidor { codigo, .. }) => assert_eq!(codigo, "credenciales_invalidas"),
            _ => panic!("debia rechazar la clave"),
        }
    }
}
