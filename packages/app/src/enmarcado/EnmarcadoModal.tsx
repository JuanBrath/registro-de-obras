import { estadoLightroom, guardarEnmarcadoEnLightroom } from "../lightroom/lightroom.js";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Modal } from "../components/Modal.js";
import { useWorkspace } from "../state/WorkspaceContext.js";
import { useLanguage, type TranslationKey } from "../i18n/LanguageContext.js";
import { useEscapeToDismiss } from "../utils/useEscapeToDismiss.js";
import { guardarImagenConRuta, saveImagenWithDialog } from "../utils/savePdfDialog.js";
import { abrirEnPhotoshop, hayPhotoshop } from "../utils/photoshop.js";
import { useEdicion } from "../state/EdicionContext.js";
import { PosteoInstagramModal, useInstagramUsuario, type ImagenPosteo } from "../components/PosteoInstagramModal.js";
import { resolveObraImagenParaPdf } from "../utils/resolveObraImagenPdf.js";
import {
  anchoSugerido,
  COLORES_FONDO,
  COLORES_PARED,
  COLORES_PASPARTU,
  COLORES_VARILLA,
  CONFIG_INICIAL,
  dibujarConjunto,
  medidasDelConjunto,
  medidasDelCuadro,
  type ConfigEnmarcado,
  type ImagenCargada,
  type Muestra,
} from "./motor.js";
import {
  aplicarASerie,
  eliminarPropuesta,
  guardarPropuesta,
  ladoMayorDeTexto,
  listarPropuestas,
  obrasDeLaSerie,
  type ObraDeSerie,
  type Propuesta,
} from "./datos.js";
import { leerConjunto, medidaDePieza } from "../conjunto/conjunto.js";
import { cargarImagen, colgadoDe, cortarPiezas } from "./render.js";
import { dibujarMedidasSuperpuestas } from "./cotas.js";

interface ObraAEnmarcar {
  id: number;
  titulo: string;
  imagen_alta_resolucion_path: string | null;
  miniatura_path: string | null;
  conjunto?: string | null;
}

async function bytesDelLienzo(lienzo: HTMLCanvasElement, tipo: "image/jpeg" | "image/png"): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) => lienzo.toBlob(resolve, tipo, 0.92));
  if (!blob) throw new Error("toBlob");
  return new Uint8Array(await blob.arrayBuffer());
}

export function EnmarcadoModal({
  obra,
  medidaTexto,
  textoInstagram,
  originalLightroom,
  onClose,
}: {
  obra: ObraAEnmarcar;
  /** Texto inicial del posteo de Instagram (el botón solo aparece si hay un Instagram cargado en los datos personales). */
  textoInstagram?: string;
  /** Dimensiones cargadas en la obra, para arrancar con su medida real. */
  medidaTexto: string | null;
  /** Archivo original de una obra incluida en Lightroom Classic: permite guardar el enmarcado ahí. */
  originalLightroom: string | null;
  onClose: () => void;
}) {
  const { context } = useWorkspace();
  const { t } = useLanguage();
  const tx = (clave: string, vars?: Record<string, string | number>) => t(`enmarcado.${clave}` as TranslationKey, vars);
  const lienzoRef = useRef<HTMLCanvasElement>(null);
  const conjunto = useMemo(() => leerConjunto(obra.conjunto), [obra.conjunto]);
  const inicial = (): ConfigEnmarcado => {
    const dePiezas = (conjunto?.medidas ?? []).map(ladoMayorDeTexto).filter((v) => v !== null);
    const ladoMayor = dePiezas.length ? Math.max(...dePiezas) : (ladoMayorDeTexto(medidaTexto) ?? CONFIG_INICIAL.ladoMayor);
    return { ...CONFIG_INICIAL, ladoMayor };
  };

  const [imagen, setImagen] = useState<{ cargada: ImagenCargada; bytes: Uint8Array } | null>(null);
  const [cfg, setCfg] = useState<ConfigEnmarcado>(inicial);
  const [propuestas, setPropuestas] = useState<Propuesta[]>([]);
  const [actualId, setActualId] = useState<number | null>(null);
  const [nombre, setNombre] = useState("");
  const [elegido, setElegido] = useState(false);
  const [fondo, setFondo] = useState<ImagenCargada | null>(null);
  const [fondoPath, setFondoPath] = useState<string | null>(null);
  const [fondoNuevo, setFondoNuevo] = useState<Uint8Array | null>(null);
  const [serie, setSerie] = useState<{ serie: string; obras: ObraDeSerie[] }>({ serie: "", obras: [] });
  const [escribiendo, setEscribiendo] = useState<{ campo: "ancho" | "alto"; valor: string } | null>(null);
  const [mostrarMedidas, setMostrarMedidas] = useState(false);
  // Pipeta: mientras tiene un campo, el próximo clic sobre la imagen toma de ahí ese color.
  const [pipeta, setPipeta] = useState<"color" | "pColor" | "fondo" | "fondoR" | "pared" | null>(null);
  const [modificado, setModificado] = useState(false);
  const [pregunta, setPregunta] = useState<"salir" | "eliminar" | "serie" | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEscapeToDismiss(pregunta, setPregunta);
  const fallo = (err: unknown) => setError(err instanceof Error ? err.message : String(err));

  function cambiar(cambios: Partial<ConfigEnmarcado>) {
    setCfg((previa) => ({ ...previa, ...cambios }));
    setModificado(true);
    setMensaje(null);
  }

  async function abrirPropuesta(p: Propuesta | null, total: number) {
    setPregunta(null);
    setMensaje(null);
    setFondo(null);
    setFondoNuevo(null);
    setActualId(p?.id ?? null);
    setNombre(p?.nombre ?? tx("nombrePropuesta", { n: total + 1 }));
    setElegido(p?.elegido ?? total === 0);
    setFondoPath(p?.fondoPath ?? null);
    setCfg(p?.config ?? inicial());
    setModificado(false);
    if (context && p?.fondoPath) {
      try {
        setFondo(await cargarImagen(await context.fs.readFile(p.fondoPath)));
      } catch {
        setError(tx("errorFondo"));
      }
    }
  }

  useEffect(() => {
    if (!context) return;
    (async () => {
      const leida = await resolveObraImagenParaPdf(context, { ...obra, conjunto: null });
      if (!leida) throw new Error(tx("errorImagen"));
      setImagen({ cargada: await cargarImagen(leida.bytes), bytes: leida.bytes });
      const guardadas = await listarPropuestas(context, obra.id);
      setPropuestas(guardadas);
      setSerie(await obrasDeLaSerie(context, obra.id));
      await abrirPropuesta(guardadas.find((p) => p.elegido) ?? guardadas[0] ?? null, guardadas.length);
    })().catch(fallo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context, obra.id]);

  const piezas = useMemo(() => (imagen ? cortarPiezas(imagen.cargada, conjunto) : null), [imagen, conjunto]);
  const colgado = colgadoDe(conjunto, cfg.entrePiezas);
  const hueco = colgado.hueco;
  // Con las medidas de las piezas cargadas en la obra, mandan esas.
  const ladoReal = piezas?.[0]?.lado ? Math.max(...piezas.map((p) => p.lado ?? 0)) : null;
  const cfgVista = ladoReal ? { ...cfg, ladoMayor: ladoReal } : cfg;

  useEffect(() => {
    const lienzo = lienzoRef.current;
    if (!lienzo || !piezas) return;
    const ctx = lienzo.getContext("2d")!;
    const med = medidasDelConjunto(cfgVista, piezas, colgado);
    // Con las medidas mostradas el cuadro se ve más chico a propósito: deja lugar alrededor para las flechas.
    const [fAncho, fAlto] = mostrarMedidas ? [0.64, 0.6] : [0.84, 0.82];
    const escala = Math.min((lienzo.width * fAncho) / med.tw, (lienzo.height * fAlto) / med.th);
    dibujarConjunto(ctx, { config: cfgVista, piezas, colgado, fondo, escala, conPared: true });
    if (mostrarMedidas) {
      // El CSS achica el lienzo para que entre en la ventana: este factor agranda el texto y las
      // flechas en la misma medida, para que se vean igual de legibles que en la imagen descargada.
      const factor = lienzo.width / (lienzo.getBoundingClientRect().width || lienzo.width);
      dibujarMedidasSuperpuestas(ctx, cfgVista, piezas, colgado, escala, true, tx, factor);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg, piezas, fondo, mostrarMedidas]);

  async function guardar(comoNueva: boolean): Promise<void> {
    if (!context) return;
    const nombreFinal =
      nombre.trim() && !(comoNueva && propuestas.some((p) => p.nombre === nombre.trim()))
        ? nombre.trim()
        : tx("nombrePropuesta", { n: propuestas.length + 1 });
    const id = await guardarPropuesta(
      context,
      obra.id,
      { id: comoNueva ? null : actualId, nombre: nombreFinal, config: cfg, fondoPath, elegido },
      fondoNuevo,
    );
    const guardadas = await listarPropuestas(context, obra.id);
    setPropuestas(guardadas);
    await abrirPropuesta(guardadas.find((p) => p.id === id) ?? null, guardadas.length);
  }

  async function conEspera(accion: () => Promise<void>) {
    setError(null);
    setMensaje(null);
    setOcupado(true);
    try {
      await accion();
    } catch (err) {
      fallo(err);
    } finally {
      setOcupado(false);
    }
  }

  const handleGuardar = (comoNueva: boolean) =>
    conEspera(async () => {
      await guardar(comoNueva);
      setMensaje(tx("guardado"));
    });

  const handleEliminar = () =>
    conEspera(async () => {
      const actual = propuestas.find((p) => p.id === actualId);
      if (!context || !actual) return;
      await eliminarPropuesta(context, actual);
      const quedan = await listarPropuestas(context, obra.id);
      setPropuestas(quedan);
      await abrirPropuesta(quedan.find((p) => p.elegido) ?? quedan[0] ?? null, quedan.length);
    });

  const handleAplicarSerie = () =>
    conEspera(async () => {
      if (!context) return;
      await guardar(false);
      await aplicarASerie(context, serie.obras, nombre.trim() || tx("nombrePropuesta", { n: 1 }), cfg);
      setMensaje(tx("aplicadoSerie", { n: serie.obras.length }));
    });

  /** Imagen para descargar: con la pared, o solo el cuadro con fondo transparente. */
  const armarImagen = async (piezas: ImagenCargada[], conPared: boolean) => {
      const med = medidasDelConjunto(cfgVista, piezas, colgado);
      const lienzo = document.createElement("canvas");
      // "Solo el cuadro" normalmente queda justo del tamaño de la obra, sin fondo (transparente). Pero con
      // las medidas puestas, eso deja las flechas cortadas o sobre un fondo vacío: en ese caso se arma
      // como con pared, centrado y con la pared de fondo, aunque recortado más cerca del cuadro.
      const conFondo = conPared || mostrarMedidas;
      let escala: number;
      if (conPared) {
        escala = Math.min((2400 * 0.84) / med.tw, (2000 * 0.82) / med.th);
        lienzo.width = 2400;
        lienzo.height = 2000;
      } else if (mostrarMedidas) {
        const margen = Math.max(med.tw, med.th) * 0.14;
        escala = 2400 / (Math.max(med.tw, med.th) + 2 * margen);
        lienzo.width = Math.round((med.tw + 2 * margen) * escala);
        lienzo.height = Math.round((med.th + 2 * margen) * escala);
      } else {
        escala = 2400 / Math.max(med.tw, med.th);
        lienzo.width = Math.round(med.tw * escala);
        lienzo.height = Math.round(med.th * escala);
      }
      dibujarConjunto(lienzo.getContext("2d")!, { config: cfgVista, piezas, colgado, fondo, escala, conPared: conFondo });
      // Más grande que en la vista en vivo: en el archivo no hay achique de CSS que compensar.
      if (mostrarMedidas) dibujarMedidasSuperpuestas(lienzo.getContext("2d")!, cfgVista, piezas, colgado, escala, conFondo, tx, 1.8);
      return bytesDelLienzo(lienzo, conPared ? "image/jpeg" : "image/png");
  };

  const handleDescargar = (conPared: boolean) =>
    conEspera(async () => {
      if (!piezas) return;
      const bytes = await armarImagen(piezas, conPared);
      const base = obra.titulo.replace(/[^\p{L}\p{N}]+/gu, "_");
      if (await saveImagenWithDialog(bytes, `${base}_${tx("archivo")}.${conPared ? "jpg" : "png"}`, conPared ? "jpg" : "png")) {
        setMensaje(tx("descargado"));
      }
    });

  const handleGuardarEnLightroom = (conPared: boolean) =>
    conEspera(async () => {
      if (!piezas || !originalLightroom) return;
      const bytes = await armarImagen(piezas, conPared);
      const ruta = await guardarEnmarcadoEnLightroom(originalLightroom, bytes, conPared ? "jpg" : "png");
      // Con un complemento viejo el archivo se guarda igual, pero Lightroom no lo suma al catálogo.
      const estado = await estadoLightroom(edicion ?? "personal").catch(() => null);
      const alDia = !!estado?.instalado && !estado.desactualizado;
      setMensaje(tx(alDia ? "guardadoLightroom" : "guardadoSinComplemento", { ruta }));
    });

  const { edicion } = useEdicion();
  const [photoshop, setPhotoshop] = useState(false);
  useEffect(() => {
    hayPhotoshop().then(setPhotoshop);
  }, []);
  const handleAbrirEnPhotoshop = (conPared: boolean) =>
    conEspera(async () => {
      if (!piezas) return;
      const bytes = await armarImagen(piezas, conPared);
      const base = obra.titulo.replace(/[^\p{L}\p{N}]+/gu, "_");
      const extension = conPared ? "jpg" : "png";
      const ruta = await guardarImagenConRuta(bytes, `${base}_${tx("archivo")}.${extension}`, extension);
      if (!ruta) return;
      await abrirEnPhotoshop(ruta);
      setMensaje(tx("descargado"));
    });

  const instagramUsuario = useInstagramUsuario();
  const [posteo, setPosteo] = useState<ImagenPosteo | null>(null);
  // El cuadro con su marco y sin la pared del fondo, como la descarga "solo el cuadro".
  const handlePublicarInstagram = () =>
    conEspera(async () => {
      if (!piezas) return;
      const med = medidasDelConjunto(cfgVista, piezas, colgado);
      const lienzo = document.createElement("canvas");
      const escala = 2400 / Math.max(med.tw, med.th);
      lienzo.width = Math.round(med.tw * escala);
      lienzo.height = Math.round(med.th * escala);
      dibujarConjunto(lienzo.getContext("2d")!, { config: cfgVista, piezas, colgado, fondo, escala, conPared: false });
      setPosteo({ titulo: obra.titulo, bytes: await bytesDelLienzo(lienzo, "image/png") });
    });

  const handleFotoParaPhotoshop = () =>
    conEspera(async () => {
      if (!imagen) return;
      const png = imagen.bytes[0] === 0x89;
      const base = obra.titulo.replace(/[^\p{L}\p{N}]+/gu, "_");
      await saveImagenWithDialog(imagen.bytes, `${base}_photoshop.${png ? "png" : "jpg"}`, png ? "png" : "jpg");
    });

  async function handleElegirFondo(archivo: File | undefined) {
    if (!archivo) return;
    try {
      const bytes = new Uint8Array(await archivo.arrayBuffer());
      setFondo(await cargarImagen(bytes));
      setFondoNuevo(bytes);
      setModificado(true);
    } catch {
      setError(tx("errorFondo"));
    }
  }

  const cerrar = () => (modificado && actualId != null ? setPregunta("salir") : onClose());

  // Los campos de ancho y alto son los de la pieza más grande.
  const referencia = piezas?.reduce((a, b) => (Math.max(b.width, b.height) > Math.max(a.width, a.height) ? b : a));
  const proporcion = referencia ? referencia.width / referencia.height : 1;
  const med = medidasDelCuadro(cfgVista, proporcion);
  const total = piezas ? medidasDelConjunto(cfgVista, piezas, colgado) : med;
  const num = (v: number) => String(Math.round(v * 10) / 10);

  const opciones = <K extends keyof ConfigEnmarcado>(
    campo: K,
    lista: [ConfigEnmarcado[K], string][],
    alCambiar?: (valor: ConfigEnmarcado[K]) => Partial<ConfigEnmarcado>,
  ) => (
    <div className="enmarcado-fila">
      {lista.map(([valor, clave]) => (
        <button
          type="button"
          key={clave}
          className={cfg[campo] === valor ? "activo" : undefined}
          aria-pressed={cfg[campo] === valor}
          onClick={() => cambiar({ [campo]: valor, ...alCambiar?.(valor) } as Partial<ConfigEnmarcado>)}
        >
          {tx(clave)}
        </button>
      ))}
    </div>
  );

  /** Color promedio (5×5 píxeles) del punto donde se hizo clic en la vista, como #rrggbb. */
  function colorEnVista(e: React.MouseEvent<HTMLCanvasElement>): string | null {
    const lienzo = lienzoRef.current;
    if (!lienzo) return null;
    const r = lienzo.getBoundingClientRect();
    // El lienzo se muestra con "object-fit: contain": hay que descontar las franjas vacías de los costados.
    const k = Math.min(r.width / lienzo.width, r.height / lienzo.height);
    const x = Math.round((e.clientX - r.left - (r.width - lienzo.width * k) / 2) / k);
    const y = Math.round((e.clientY - r.top - (r.height - lienzo.height * k) / 2) / k);
    if (x < 0 || y < 0 || x >= lienzo.width || y >= lienzo.height) return null;
    const x0 = Math.max(0, Math.min(lienzo.width - 5, x - 2)), y0 = Math.max(0, Math.min(lienzo.height - 5, y - 2));
    const d = lienzo.getContext("2d")!.getImageData(x0, y0, 5, 5).data;
    let rr = 0, gg = 0, bb = 0;
    for (let i = 0; i < d.length; i += 4) { rr += d[i]; gg += d[i + 1]; bb += d[i + 2]; }
    const n = d.length / 4;
    return "#" + [rr, gg, bb].map((v) => Math.round(v / n).toString(16).padStart(2, "0")).join("");
  }

  const muestras = (campo: "color" | "pColor" | "fondo" | "fondoR" | "pared", lista: Muestra[]) => (
    <div className="enmarcado-fila">
      {lista.map(([clave, color]) => (
        <button
          type="button"
          key={clave}
          className={`enmarcado-color${cfg[campo] === color ? " activo" : ""}`}
          style={{ background: color }}
          title={tx(`color.${clave}`)}
          aria-label={tx(`color.${clave}`)}
          aria-pressed={cfg[campo] === color}
          onClick={() => cambiar({ [campo]: color })}
        />
      ))}
      <button
        type="button"
        className={`enmarcado-color enmarcado-pipeta${pipeta === campo ? " activo" : ""}`}
        title={tx("tomarMuestra")}
        aria-label={tx("tomarMuestra")}
        aria-pressed={pipeta === campo}
        onClick={() => setPipeta(pipeta === campo ? null : campo)}
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m2 22 1-1h3l9-9" />
          <path d="M3 21v-3l9-9" />
          <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z" />
        </svg>
      </button>
      {/* Círculo vacío: abre la paleta del sistema para elegir cualquier otro color. Si ya hay uno propio, se ve relleno. */}
      {(() => {
        const propio = !lista.some(([, c]) => c === cfg[campo]);
        return (
          <label
            className={`enmarcado-color enmarcado-color-otro${propio ? " activo" : ""}`}
            style={propio ? { background: cfg[campo] } : undefined}
            title={tx("otroColor")}
          >
            <input
              type="color"
              value={/^#[0-9a-f]{6}$/i.test(cfg[campo]) ? cfg[campo] : "#808080"}
              aria-label={tx("otroColor")}
              onChange={(e) => cambiar({ [campo]: e.target.value })}
            />
          </label>
        );
      })()}
    </div>
  );

  const palanca = (
    campo: "luminosidad" | "ancho" | "margen" | "margenSup" | "margenInf" | "borde" | "separacion" | "luzFondo" | "ranura",
    etiqueta: string,
    min: number,
    max: number,
    paso: number,
    texto: string,
  ) => (
    <label>
      <span>
        {tx(etiqueta)}: <b>{texto}</b>
      </span>
      <input type="range" className="miniaturas-slider" min={min} max={max} step={paso} value={cfg[campo]} onChange={(e) => cambiar({ [campo]: Number(e.target.value) })} />
    </label>
  );
  const cm = (v: number) => `${num(v)} cm`;
  /** Casilla para dar un margen distinto arriba y abajo; al tildarla, los tres arrancan con el valor actual. */
  const casillaMargenDistinto = (actual: number) => (
    <label className="enmarcado-casilla">
      <input
        type="checkbox"
        checked={cfg.margenDistinto}
        onChange={(e) => cambiar(e.target.checked ? { margenDistinto: true, margenSup: actual, margenInf: actual } : { margenDistinto: false })}
      />
      {tx("margenDistinto")}
    </label>
  );
  const conSigno = (v: number) => (v > 0 ? `+${v}` : String(v));

  const medida = (campo: "ancho" | "alto") => (
    <label>
      {tx(campo === "ancho" ? "anchoObra" : "altoObra")}
      <input
        type="number"
        min={5}
        max={300}
        step={0.5}
        value={escribiendo?.campo === campo ? escribiendo.valor : num(campo === "ancho" ? med.aw : med.ah)}
        onBlur={() => setEscribiendo(null)}
        onChange={(e) => {
          setEscribiendo({ campo, valor: e.target.value });
          const v = Number(e.target.value);
          if (v < 5 || v > 300) return;
          const ladoMayor = campo === "ancho" ? (proporcion >= 1 ? v : v / proporcion) : proporcion >= 1 ? v * proporcion : v;
          cambiar({ ladoMayor });
        }}
      />
    </label>
  );

  const grupo = (titulo: string, hijos: ReactNode) => (
    <fieldset>
      <legend>{tx(titulo)}</legend>
      {hijos}
    </fieldset>
  );

  return (
    <Modal onClose={cerrar} className="enmarcado-modal">
      <h2>
        {tx("titulo")} — {obra.titulo}
      </h2>

      {error && (
        <p className="error" role="alert">
          ⚠️ {error}
        </p>
      )}

      <div className="enmarcado-cuerpo">
        <div className="enmarcado-controles">
          {grupo(
            "propuestas",
            <>
              {propuestas.length > 0 && (
                <select
                  value={actualId ?? ""}
                  aria-label={tx("propuestas")}
                  onChange={(e) => abrirPropuesta(propuestas.find((p) => p.id === Number(e.target.value)) ?? null, propuestas.length)}
                >
                  {actualId == null && <option value="">{tx("sinGuardar")}</option>}
                  {propuestas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre}
                      {p.elegido ? ` — ${tx("elegida")}` : ""}
                    </option>
                  ))}
                </select>
              )}
              <label>
                {tx("nombre")}
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => {
                    setNombre(e.target.value);
                    setModificado(true);
                  }}
                />
              </label>
              <label className="enmarcado-casilla">
                <input
                  type="checkbox"
                  checked={elegido}
                  onChange={(e) => {
                    setElegido(e.target.checked);
                    setModificado(true);
                  }}
                />
                {tx("esElegida")}
              </label>
              <div className="enmarcado-fila">
                <button type="button" onClick={() => handleGuardar(false)} disabled={ocupado || !imagen}>
                  {tx("guardar")}
                </button>
                {actualId != null && (
                  <>
                    <button type="button" onClick={() => handleGuardar(true)} disabled={ocupado}>
                      {tx("guardarNueva")}
                    </button>
                    <button type="button" onClick={() => setPregunta("eliminar")} disabled={ocupado}>
                      {tx("eliminar")}
                    </button>
                  </>
                )}
              </div>
              {serie.obras.length > 0 && (
                <button type="button" onClick={() => setPregunta("serie")} disabled={ocupado || !imagen}>
                  {tx("aplicarSerie")}
                </button>
              )}
            </>,
          )}

          {grupo(
            "obra",
            <>
              {ladoReal && conjunto ? (
                <>
                  {piezas!.map((_, i) => {
                    const m = medidaDePieza(conjunto, i)!;
                    return <p key={i}>{`${t("conjunto.pieza")} ${i + 1}: ${num(m.ancho)} × ${num(m.alto)} cm`}</p>;
                  })}
                  <p className="enmarcado-ayuda">{t("conjunto.medidasEnLaObra")}</p>
                </>
              ) : (
                <>
              <div className="enmarcado-medidas">
                {medida("ancho")}
                {medida("alto")}
              </div>
              <p className="enmarcado-ayuda">{tx("medidaAyuda")}</p>
                </>
              )}
              {conjunto && (
                <>
                  {!ladoReal && <p className="enmarcado-ayuda">{t("conjunto.medidaDeReferencia")}</p>}
                  <label>
                    <span>
                      {t("conjunto.entreCuadros")}: <b>{cm(hueco)}</b>
                    </span>
                    <input type="range" className="miniaturas-slider" min={0} max={30} step={0.5} value={hueco} onChange={(e) => cambiar({ entrePiezas: Number(e.target.value) })} />
                  </label>
                </>
              )}
            </>,
          )}

          {grupo(
            "tipoMarco",
            opciones(
              "tipo",
              [["clasico", "clasico"], ["flotante", "flotante"], ["invertido", "invertido"], ["ninguno", "sinMarco"]],
              (tipo) => ({
                // El margen distinto de un tipo de marco no tiene por qué servir en otro (una separación
                // flotante de pocos cm no es lo mismo que un paspartú de varios cm).
                ...(cfg.margenDistinto ? { margenDistinto: false } : {}),
                ...((tipo === "invertido") === (cfg.tipo === "invertido")
                  ? {}
                  : { ancho: anchoSugerido(tipo, cfg.material), superficie: tipo === "invertido" ? "canvas" : "papel" }),
              }),
            ),
          )}

          {cfg.tipo !== "ninguno" &&
            grupo(
              "varilla",
              <>
                {opciones("material", [["madera", "madera"], ["aluminio", "aluminio"]], (material) => ({
                  color: COLORES_VARILLA[material][1][1],
                  ancho: anchoSugerido(cfg.tipo, material),
                }))}
                {cfg.material === "madera"
                  ? opciones("acabado", [["veta", "conVeta"], ["lisa", "lisa"]])
                  : opciones("perfil", [["chata", "chata"], ["media", "mediaCana"]])}
                {muestras("color", COLORES_VARILLA[cfg.material])}
                {cfg.material === "madera" && palanca("luminosidad", "luminosidadMadera", -60, 60, 5, conSigno(cfg.luminosidad))}
                {palanca("ancho", "anchoFrente", cfg.tipo === "invertido" ? 0.3 : 0.8, cfg.tipo === "invertido" ? 2 : 8, 0.1, cm(cfg.ancho))}
              </>,
            )}

          {grupo(
            "impresion",
            <>
              {opciones("superficie", [["papel", "papel"], ["canvas", "canvas"]])}
              {opciones("brillo", [["mate", "mate"], ["brillo", "brillo"]])}
            </>,
          )}

          {med.invertido &&
            grupo(
              "ranura",
              <>
                {palanca("ranura", "ranuraEtiqueta", 0, 6, 0.1, cfg.ranura ? cm(cfg.ranura) : tx("alRas"))}
                {cfg.ranura > 0 && (
                  <>
                    <p>{tx("colorFondo")}</p>
                    {muestras("fondoR", COLORES_FONDO)}
                  </>
                )}
              </>,
            )}

          {cfg.tipo === "flotante" &&
            grupo(
              "separacion",
              <>
                {opciones("ajuste", [["separado", "separado"], ["filo", "aFilo"]])}
                {cfg.ajuste === "separado" && (
                  <>
                    {!cfg.margenDistinto && palanca("separacion", "distancia", 0.2, 10, 0.1, cm(cfg.separacion))}
                    {casillaMargenDistinto(cfg.separacion)}
                    {cfg.margenDistinto && (
                      <>
                        {palanca("separacion", "margenAncho", 0.2, 10, 0.1, cm(cfg.separacion))}
                        {palanca("margenSup", "margenSuperior", 0.2, 10, 0.1, cm(cfg.margenSup))}
                        {palanca("margenInf", "margenInferior", 0.2, 10, 0.1, cm(cfg.margenInf))}
                      </>
                    )}
                    <p>{tx("fondo")}</p>
                    {opciones("trama", [
                      ["liso", "liso"], ["rustico", "rustico"], ["espejo", "espejo"],
                      ["difuso", "difuso"], ["ampliada", "ampliada"], ...(conjunto ? [] : [["propio", "propio"] as ["propio", string]]),
                    ])}
                    {(cfg.trama === "liso" || cfg.trama === "rustico") && muestras("fondo", COLORES_FONDO)}
                    {cfg.trama === "propio" && imagen && (
                      <>
                        <button type="button" onClick={handleFotoParaPhotoshop}>
                          {tx("descargarParaPhotoshop")}
                        </button>
                        <label>
                          {tx("cargarAmpliada")}
                          <input type="file" accept="image/jpeg,image/png" onChange={(e) => handleElegirFondo(e.target.files?.[0])} />
                        </label>
                        <p className="enmarcado-ayuda">
                          {tx("guiaPhotoshop", {
                            w: Math.ceil((imagen.cargada.width * (med.aw + 2 * med.separacion)) / med.aw),
                            h: Math.ceil((imagen.cargada.height * (med.ah + 2 * med.separacion)) / med.ah),
                          })}
                        </p>
                      </>
                    )}
                    {palanca("luzFondo", "luminosidadFondo", -60, 60, 5, conSigno(cfg.luzFondo))}
                  </>
                )}
              </>,
            )}

          {cfg.tipo !== "flotante" &&
            !med.invertido &&
            !med.bastidor &&
            grupo(
              "paspartu",
              <>
                {opciones("paspartu", [[false, "sinPaspartu"], [true, "conPaspartu"]])}
                {cfg.paspartu && (
                  <>
                    {muestras("pColor", COLORES_PASPARTU)}
                    {!cfg.margenDistinto && palanca("margen", "margen", 2, 20, 0.5, cm(cfg.margen))}
                    {casillaMargenDistinto(cfg.margen)}
                    {cfg.margenDistinto && (
                      <>
                        {palanca("margen", "margenAncho", 2, 20, 0.5, cm(cfg.margen))}
                        {palanca("margenSup", "margenSuperior", 2, 20, 0.5, cm(cfg.margenSup))}
                        {palanca("margenInf", "margenInferior", 2, 20, 0.5, cm(cfg.margenInf))}
                      </>
                    )}
                    <p>{tx("juntoFoto")}</p>
                    {opciones("montaje", [["pisa", "pisaFoto"], ["borde", "bordeBlanco"]])}
                    {cfg.montaje === "borde" && palanca("borde", "anchoBorde", 0.2, 5, 0.1, cm(cfg.borde))}
                  </>
                )}
              </>,
            )}

          {grupo("pared", muestras("pared", COLORES_PARED))}
        </div>

        <div className="enmarcado-vista">
          {!imagen && !error && <p>{t("common.loading")}</p>}
          <canvas
            ref={lienzoRef}
            width={1800}
            height={1500}
            style={pipeta ? { cursor: "crosshair" } : undefined}
            onClick={(e) => {
              if (!pipeta) return;
              const color = colorEnVista(e);
              if (!color) return;
              cambiar({ [pipeta]: color });
              setPipeta(null);
            }}
          />
          {pipeta && <p className="enmarcado-ayuda">{tx("muestraAyuda")}</p>}
          {imagen && (
            <>
              <p>
                {conjunto
                  ? t("conjunto.medidaTotal", { n: conjunto.cantidad, tw: num(total.tw), th: num(total.th) })
                  : tx("medidaTotal", { aw: num(med.aw), ah: num(med.ah), tw: num(med.tw), th: num(med.th) })}
              </p>
              <label className="enmarcado-casilla">
                <input type="checkbox" checked={mostrarMedidas} onChange={(e) => setMostrarMedidas(e.target.checked)} />
                {tx("mostrarMedidas")}
              </label>
              <div className="enmarcado-fila">
                <button type="button" onClick={() => handleDescargar(true)} disabled={ocupado}>
                  {tx("descargarPared")}
                </button>
                <button type="button" onClick={() => handleDescargar(false)} disabled={ocupado}>
                  {tx("descargarCuadro")}
                </button>
                {instagramUsuario && (
                  <button type="button" onClick={handlePublicarInstagram} disabled={ocupado}>
                    {t("instagram.publicarCuadro")}
                  </button>
                )}
              </div>
              {photoshop && (
                <div className="enmarcado-fila">
                  <button type="button" onClick={() => handleAbrirEnPhotoshop(true)} disabled={ocupado}>
                    {tx("photoshopPared")}
                  </button>
                  <button type="button" onClick={() => handleAbrirEnPhotoshop(false)} disabled={ocupado}>
                    {tx("photoshopCuadro")}
                  </button>
                </div>
              )}
              {originalLightroom && (
                <div className="enmarcado-fila">
                  <button type="button" onClick={() => handleGuardarEnLightroom(true)} disabled={ocupado}>
                    {tx("lightroomPared")}
                  </button>
                  <button type="button" onClick={() => handleGuardarEnLightroom(false)} disabled={ocupado}>
                    {tx("lightroomCuadro")}
                  </button>
                </div>
              )}
            </>
          )}
          {mensaje && (
            <p className="success" role="status">
              ✅ {mensaje}
            </p>
          )}
          {posteo && (
            <PosteoInstagramModal
              imagenes={[posteo]}
              textoInicial={textoInstagram ?? obra.titulo}
              nombreArchivoBase={obra.titulo}
              onClose={() => setPosteo(null)}
            />
          )}
          {pregunta && (
            <div className="enmarcado-pregunta" role="alertdialog" data-esc-propio>
              <p>
                {pregunta === "salir"
                  ? tx("preguntaSalir")
                  : pregunta === "eliminar"
                    ? tx("preguntaEliminar", { nombre })
                    : tx("preguntaSerie", { n: serie.obras.length, serie: serie.serie })}
              </p>
              <div className="enmarcado-fila">
                <button
                  type="button"
                  onClick={() => {
                    setPregunta(null);
                    if (pregunta === "salir") onClose();
                    else if (pregunta === "eliminar") handleEliminar();
                    else handleAplicarSerie();
                  }}
                >
                  {tx(pregunta === "salir" ? "salirSinGuardar" : pregunta === "eliminar" ? "siEliminar" : "siAplicar")}
                </button>
                <button type="button" onClick={() => setPregunta(null)}>
                  {t("common.cancel")}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
