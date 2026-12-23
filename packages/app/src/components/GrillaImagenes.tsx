import { rutasDePiezas } from "../conjunto/conjunto.js";
import { ImagenObra } from "../conjunto/ImagenObra.js";
import { useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { useLanguage } from "../i18n/LanguageContext.js";
import { useWorkspace } from "../state/WorkspaceContext.js";
import { useMasonryGrid } from "../utils/useMasonryGrid.js";
import { marcarSiMiniaturaMuyVertical } from "../utils/miniaturaVertical.js";
import { abrirEnPhotoshop } from "../utils/photoshop.js";
import { pedirAbrirEnLightroom } from "../lightroom/lightroom.js";
import { rutaEnLightroom } from "../utils/rutaEnLightroom.js";
import { AccesosEditores, type EditoresActivos } from "./AccesosEditores.js";
import { CalificacionCompacta } from "./CalificacionCompacta.js";
import { MenuContextual } from "./MenuContextual.js";
import { ExportarImagenModal } from "./ExportarImagenModal.js";
import { VisorObras } from "./VisorObras.js";
import type { ObraRow } from "./ObraVista.js";

/** Nombre de la obra y, en la misma línea, su calificación como "3 ★". */
function PieObra({ titulo, artista, calificacion, onCalificar }: { titulo: string; artista?: string | null; calificacion: number; onCalificar: (n: number) => void }) {
  return (
    <div className="galeria-foto-pie">
      <span className="galeria-foto-titulo" title={titulo}>
        {titulo}
      </span>
      <CalificacionCompacta calificacion={calificacion} onCalificar={onCalificar} />
      {artista && <span className="galeria-foto-artista">{artista}</span>}
    </div>
  );
}

/**
 * Modo de visualización "Imágenes" (el de la antigua Galería): grilla de fotos sin texto. Un clic amplía la foto en el
 * visor; la ficha se abre desde el visor ("Ver esta obra") o con clic derecho → "Abrir ficha". En modo selección, el
 * clic tilda la obra en vez de ampliarla.
 */
export function GrillaImagenes({
  obras,
  thumbs,
  columnas,
  onCalificar,
  onAbrirFicha,
  onError,
  onCambio,
  seleccion,
  accesos,
  orden,
}: {
  obras: ObraRow[];
  thumbs: Record<number, string>;
  columnas: number;
  onCalificar: (obraId: number, n: number) => void;
  /** Sin esto (ej. al armar una selección nueva) no se ofrece "Abrir ficha": no hay a dónde ir sin perder lo elegido. */
  onAbrirFicha?: (obraId: number, irAEjemplares?: boolean) => void;
  onError: (mensaje: string) => void;
  onCambio?: (obraId: number) => void;
  /** Accesos directos a Lightroom Classic y Photoshop sobre cada foto (solo en Obras). */
  accesos?: EditoresActivos;
  /** Modo "Ordenar y quitar" de Selecciones: arrastrar, flechas y Quitar; tocar una foto no la amplía. */
  orden?: { mover: (desde: number, hasta: number) => void; quitar: (obraId: number) => void };
  seleccion?: { elegidas: Set<number>; yaEnSeleccion: Set<number>; alternar: (obraId: number) => void };
}) {
  const { t } = useLanguage();
  const esGaleria = useWorkspace().context?.workspace === "galeria";
  const gridRef = useRef<HTMLDivElement>(null);
  useMasonryGrid(gridRef);
  const visibles = obras.filter((o) => thumbs[o.id]);
  // Al ordenar se muestran todas (también las que no tienen imagen): así las posiciones coinciden con las de la
  // selección y cualquiera se puede quitar.
  const enGrilla = orden ? obras : visibles;
  const [arrastrando, setArrastrando] = useState<number | null>(null);
  const [sobre, setSobre] = useState<number | null>(null);
  const soltar = () => {
    setArrastrando(null);
    setSobre(null);
  };
  const [indice, setIndice] = useState<number | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; obra: ObraRow } | null>(null);
  const [exportar, setExportar] = useState<ObraRow | null>(null);

  const abrirMenu = (e: ReactMouseEvent, obra: ObraRow) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, obra });
  };

  const conArchivo = (obra: ObraRow, mensaje: string, accion: () => void) => {
    if (!obra.ubicacion_fisica_actual) {
      onError(mensaje);
      return;
    }
    accion();
  };

  return (
    <>
      <div className="obras-grid galeria-fotos-grid" ref={gridRef} style={{ gridTemplateColumns: `repeat(${columnas}, 1fr)` }}>
        {enGrilla.map((obra, i) => {
          const tildada = seleccion?.elegidas.has(obra.id) || seleccion?.yaEnSeleccion.has(obra.id);
          return (
            <div
              className="galeria-foto-thumb-wrapper con-accesos"
              key={obra.id}
              data-recorrido={i === 0 ? "obras-obra" : undefined}
              draggable={!!orden}
              onDragStart={(e) => {
                if (!orden) return;
                setArrastrando(i);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(i));
              }}
              onDragOver={(e) => {
                if (!orden) return;
                e.preventDefault();
                if (sobre !== i) setSobre(i);
              }}
              onDrop={(e) => {
                if (!orden) return;
                e.preventDefault();
                if (arrastrando !== null) orden.mover(arrastrando, i);
                soltar();
              }}
              onDragEnd={soltar}
              style={
                orden
                  ? {
                      opacity: arrastrando === i ? 0.4 : 1,
                      outline: sobre === i && arrastrando !== null && arrastrando !== i ? "3px dashed var(--azul-marino-borde)" : undefined,
                      cursor: "grab",
                    }
                  : undefined
              }
            >
              {seleccion && (
                <input
                  type="checkbox"
                  checked={!!tildada}
                  disabled={seleccion.yaEnSeleccion.has(obra.id)}
                  onChange={() => seleccion.alternar(obra.id)}
                  style={{ position: "absolute", top: 8, left: 8, zIndex: 2, width: 22, height: 22 }}
                />
              )}
              {seleccion && (
                <button
                  type="button"
                  className="selector-ampliar"
                  onClick={() => setIndice(i)}
                  aria-label={t("selecciones.ampliar")}
                  title={t("selecciones.ampliar")}
                >
                  ⤢
                </button>
              )}
              <button
                type="button"
                className="galeria-foto-thumb-button"
                style={seleccion?.elegidas.has(obra.id) ? { outline: "3px solid var(--azul-marino-borde)" } : undefined}
                onClick={() => {
                  if (orden) return;
                  if (seleccion) seleccion.alternar(obra.id);
                  else setIndice(i);
                }}
                onContextMenu={(e) => abrirMenu(e, obra)}
              >
                {thumbs[obra.id] ? (
                  <ImagenObra conjunto={obra.conjunto} src={thumbs[obra.id]} alt={obra.titulo} onLoad={(e) => marcarSiMiniaturaMuyVertical(e.currentTarget)} />
                ) : (
                  <div className="obra-card-placeholder">{t("obrasList.sinImagen")}</div>
                )}
              </button>
              {accesos && !seleccion && <AccesosEditores obra={obra} activos={accesos} onError={onError} />}
              <PieObra titulo={obra.titulo} artista={esGaleria ? obra.nombre_completo : null} calificacion={obra.calificacion} onCalificar={(n) => onCalificar(obra.id, n)} />
              {orden && (
                <div className="form-actions galeria-foto-orden">
                  <button type="button" onClick={() => orden.mover(i, i - 1)} disabled={i === 0} aria-label={t("selecciones.subir")} title={t("selecciones.subir")}>
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => orden.mover(i, i + 1)}
                    disabled={i === enGrilla.length - 1}
                    aria-label={t("selecciones.bajar")}
                    title={t("selecciones.bajar")}
                  >
                    →
                  </button>
                  <button type="button" onClick={() => orden.quitar(obra.id)}>
                    {t("selecciones.quitar")}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {indice !== null && (
        <VisorObras
          items={visibles}
          indiceInicial={indice}
          onCerrar={() => setIndice(null)}
          onAbrirFicha={onAbrirFicha ?? (() => {})}
          onCalificar={onCalificar}
          onCambio={onCambio}
          seleccion={seleccion}
          onMenuImagen={(e, id) => {
            const obra = visibles.find((o) => o.id === id);
            if (obra) abrirMenu(e, obra);
          }}
        />
      )}

      {menu && (
        <MenuContextual
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          items={[
            ...(onAbrirFicha ? [{ label: t("selecciones.abrirFicha"), onClick: () => onAbrirFicha(menu.obra.id) }] : []),
            {
              label: t("obraDetail.exportarImagen"),
              onClick: () => conArchivo(menu.obra, t("obraDetail.errorExportarSinArchivo"), () => setExportar(menu.obra)),
            },
            {
              label: t("obraDetail.abrirEnPhotoshop"),
              onClick: () => {
                const rutas = rutasDePiezas(menu.obra.conjunto);
                const abrir = async (lista: string[]) => {
                  for (const ruta of lista) await abrirEnPhotoshop(ruta);
                };
                const fallo = () => onError(t("obraDetail.errorAbrirPhotoshop"));
                if (rutas.length) abrir(rutas).catch(fallo);
                else
                  conArchivo(menu.obra, t("obraDetail.errorAbrirPhotoshopSinArchivo"), () => {
                    abrir([menu.obra.ubicacion_fisica_actual!]).catch(fallo);
                  });
              },
            },
            ...(rutaEnLightroom(menu.obra)
              ? [
                  {
                    label: t("obraDetail.abrirEnLightroom"),
                    onClick: () => {
                      pedirAbrirEnLightroom(rutaEnLightroom(menu.obra)!).catch(() => onError(t("filePathField.errorNoSePudoAbrir")));
                    },
                  },
                ]
              : []),
          ]}
        />
      )}

      {exportar && exportar.ubicacion_fisica_actual && (
        <ExportarImagenModal
          titulo={exportar.titulo}
          nombreArtista={exportar.nombre_completo ?? ""}
          rutaOriginal={exportar.ubicacion_fisica_actual}
          onClose={() => setExportar(null)}
        />
      )}
    </>
  );
}
