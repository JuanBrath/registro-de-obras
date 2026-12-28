import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Modal } from "./Modal.js";
import { useLanguage } from "../i18n/LanguageContext.js";
import { useWorkspace } from "../state/WorkspaceContext.js";
import { openExternalUrl, revealInFileManager } from "../utils/openExternalUrl.js";
import { buildInstagramUrl } from "../utils/socialLinks.js";

/** Instagram permite hasta 20 imágenes por posteo. */
export const MAX_IMAGENES_INSTAGRAM = 20;

/** El usuario de Instagram cargado en los datos personales (o en el perfil de la galería); null si no hay. */
export function useInstagramUsuario(): string | null {
  const { personalArtista, galeriaPerfil } = useWorkspace();
  const valor = (personalArtista?.instagram || galeriaPerfil?.instagram || "").trim();
  return valor || null;
}

/** Una imagen del posteo: o el archivo original de la obra, o una imagen ya armada (el cuadro del simulador de enmarcado). */
export interface ImagenPosteo {
  titulo: string;
  rutaOriginal?: string | null;
  bytes?: Uint8Array;
}

function nombreSeguro(titulo: string): string {
  return titulo.replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "") || "obra";
}

/** Pasa una imagen con transparencia (PNG) a JPG sobre fondo blanco, como la quiere Instagram. */
async function pngAJpgSobreBlanco(bytes: Uint8Array): Promise<Uint8Array> {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart]));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // Instagram solo acepta proporciones entre 4:5 (vertical) y 1,91:1 (horizontal): se agrega blanco para que no recorte.
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    if (w / h < 0.8) w = Math.round(h * 0.8);
    else if (w / h > 1.91) h = Math.round(w / 1.91);
    const lienzo = document.createElement("canvas");
    lienzo.width = w;
    lienzo.height = h;
    const ctx = lienzo.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, Math.round((w - img.naturalWidth) / 2), Math.round((h - img.naturalHeight) / 2));
    const blob = await new Promise<Blob | null>((resolve) => lienzo.toBlob(resolve, "image/jpeg", 0.92));
    if (!blob) throw new Error("toBlob");
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Arma el posteo de Instagram: Instagram no deja que un programa de escritorio publique por su cuenta, así que acá se
 * prepara todo (las imágenes en JPG del tamaño justo, guardadas en una carpeta y numeradas en orden, y el texto
 * listo para pegar) y se abre Instagram para terminar de publicar ahí.
 */
export function PosteoInstagramModal({
  imagenes,
  textoInicial,
  nombreArchivoBase,
  onClose,
}: {
  imagenes: ImagenPosteo[];
  textoInicial: string;
  nombreArchivoBase: string;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const usuario = useInstagramUsuario();
  const [texto, setTexto] = useState(textoInicial);
  const [trabajando, setTrabajando] = useState(false);
  const [carpeta, setCarpeta] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [vistas, setVistas] = useState<string[]>([]);

  // Las vistas previas son URLs temporales: se sueltan al cambiarlas o al cerrar la ventana.
  useEffect(() => () => vistas.forEach((u) => URL.revokeObjectURL(u)), [vistas]);

  const usables = imagenes.filter((i) => i.bytes || i.rutaOriginal);
  const aUsar = usables.slice(0, MAX_IMAGENES_INSTAGRAM);
  const sobran = usables.length - aUsar.length;
  const sinArchivo = imagenes.length - usables.length;

  async function preparar() {
    setError(null);
    setAviso(null);
    setTrabajando(true);
    try {
      const { open } = await import("@tauri-apps/plugin-dialog");
      const elegida = await open({ directory: true, multiple: false });
      if (!elegida || Array.isArray(elegida)) return;
      const separador = elegida.includes("\\") && !elegida.includes("/") ? "\\" : "/";
      // Una subcarpeta propia para el posteo, así las fotos no se mezclan con otras.
      let destino = "";
      for (let n = 1; ; n++) {
        const nombre = `Instagram_${nombreSeguro(nombreArchivoBase)}${n > 1 ? `_${n}` : ""}`;
        destino = `${elegida}${separador}${nombre}`;
        if (!(await invoke<boolean>("fs_existe_absoluta", { path: destino }))) {
          await invoke("fs_ensure_dir", { root: elegida, relativePath: nombre });
          break;
        }
      }
      for (let i = 0; i < aUsar.length; i++) {
        const img = aUsar[i];
        const archivo = `${destino}${separador}${String(i + 1).padStart(2, "0")}_${nombreSeguro(img.titulo)}.jpg`;
        if (img.bytes) {
          const jpg = await pngAJpgSobreBlanco(img.bytes);
          await invoke("fs_write_absolute", { path: archivo, data: Array.from(jpg) });
        } else {
          await invoke("exportar_imagen_obra", {
            rutaOriginal: img.rutaOriginal,
            rutaDestino: archivo,
            formato: "jpg",
            lado: "largo",
            medida: 2048,
            copyright: null,
            profundidad: null,
            ppp: null,
          });
        }
      }
      await navigator.clipboard.writeText(texto).catch(() => {});
      setCarpeta(destino);
      setAviso(t("instagram.listo", { cantidad: aUsar.length }));
      const urls: string[] = [];
      for (let i = 0; i < aUsar.length; i++) {
        const ruta = `${destino}${separador}${String(i + 1).padStart(2, "0")}_${nombreSeguro(aUsar[i].titulo)}.jpg`;
        const datos = await invoke<number[]>("fs_read_absolute", { path: ruta, maxBytes: null });
        urls.push(URL.createObjectURL(new Blob([new Uint8Array(datos)], { type: "image/jpeg" })));
      }
      setVistas(urls);
      const primera = `${destino}${separador}${String(1).padStart(2, "0")}_${nombreSeguro(aUsar[0].titulo)}.jpg`;
      await revealInFileManager(primera).catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setTrabajando(false);
    }
  }

  return (
    <Modal onClose={trabajando ? () => {} : onClose} className="posteo-instagram-modal">
      <h2>{t("instagram.titulo")}</h2>
      <p className="field-note">
        {t("instagram.resumen", { cantidad: aUsar.length })}
        {usuario ? ` (@${usuario.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/[/?].*$/, "").replace(/^@/, "")})` : ""}
      </p>
      {sobran > 0 && <p className="warning">{t("instagram.sobran", { max: MAX_IMAGENES_INSTAGRAM, sobran })}</p>}
      {sinArchivo > 0 && <p className="warning">{t("instagram.sinArchivo", { cantidad: sinArchivo })}</p>}
      {aUsar.length > 1 && <p className="field-note">{t("instagram.nota.carrusel")}</p>}

      <div className="field-note">
        <strong>{t("instagram.comoTitulo")}</strong>
        <ol style={{ margin: "4px 0 10px", paddingLeft: 20 }}>
          <li>{t("instagram.paso1")}</li>
          <li>{t("instagram.paso2")}</li>
          <li>{t("instagram.paso3")}</li>
          <li>{t("instagram.paso4")}</li>
        </ol>
      </div>

      {vistas.length > 0 && (
        <div>
          <strong>{t("instagram.asiQueda")}</strong>
          <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: "8px 0" }}>
            {vistas.map((u, i) => (
              <div
                key={u}
                style={{
                  flex: "0 0 auto",
                  width: 150,
                  height: 188,
                  background: "transparent",
                  border: "1px dashed rgba(128,128,128,.45)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 4,
                  position: "relative",
                }}
              >
                <img src={u} alt="" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
                {vistas.length > 1 && (
                  <span style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,.65)", color: "#fff", fontSize: 11, padding: "1px 6px", borderRadius: 8 }}>
                    {i + 1}/{vistas.length}
                  </span>
                )}
              </div>
            ))}
          </div>
          <p className="field-note">{t("instagram.asiQuedaNota")}</p>
        </div>
      )}

      <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {t("instagram.textoLabel")}
        <textarea rows={8} style={{ width: "100%" }} value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>

      {error && (
        <p className="error" role="alert">
          ⚠️ {error}
        </p>
      )}
      {aviso && (
        <div role="status">
          <p className="success">✅ {aviso}</p>
        </div>
      )}

      <div className="obra-form-saved-actions">
        <button type="button" onClick={preparar} disabled={trabajando || aUsar.length === 0}>
          {trabajando ? t("instagram.preparando") : t("instagram.prepararBoton")}
        </button>
        <button
          type="button"
          onClick={() => void openExternalUrl(usuario ? buildInstagramUrl(usuario) : "https://www.instagram.com/")}
          disabled={trabajando}
        >
          {t("instagram.abrirBoton")}
        </button>
        {carpeta && (
          <button type="button" onClick={() => void navigator.clipboard.writeText(texto)}>
            {t("instagram.copiarTexto")}
          </button>
        )}
        <button type="button" onClick={onClose} disabled={trabajando}>
          {t("common.close")}
        </button>
      </div>
    </Modal>
  );
}

/** El texto base del posteo de una sola obra. */
export function textoPosteoObra(o: {
  titulo: string;
  nombreArtista?: string | null;
  anio?: string | null;
  lugar?: string | null;
}): string {
  // Del lugar va solo el primer renglón: el campo admite notas largas.
  const linea2 = [o.anio, o.lugar].map((v) => (v ?? "").trim().split("\n")[0]).filter(Boolean).join(" · ");
  const copyright = o.nombreArtista ? `© ${o.nombreArtista}` : "";
  return [o.titulo, linea2, "", copyright].filter((l, i, a) => !(l === "" && (i === 0 || i === a.length - 1))).join("\n").trim();
}

/** El texto base del posteo de una selección: su nombre y los títulos de las obras. */
export function textoPosteoSeleccion(nombre: string, obras: { titulo: string; nombreArtista?: string | null }[]): string {
  const artistas = [...new Set(obras.map((o) => o.nombreArtista).filter((a): a is string => !!a))];
  return [nombre, "", ...obras.slice(0, MAX_IMAGENES_INSTAGRAM).map((o, i) => `${i + 1}. ${o.titulo}`), "", artistas.length === 1 ? `© ${artistas[0]}` : ""]
    .join("\n")
    .trim();
}
