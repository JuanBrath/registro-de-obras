import { describirConjunto, leerConjunto } from "../conjunto/conjunto.js";
import { parseTags, type CategoriaObra } from "@registro/core";
import type { TranslationKey } from "../i18n/LanguageContext.js";
import { subtipoLabelKey, type CategoriaObraDetalle } from "../screens/fields/ObraDetalleFields.js";
import { formatFechaDDMMYYYY } from "../utils/formatFecha.js";
import { BotonCopiar } from "./AreaDeTexto.js";

/**
 * Datos de la vista de una obra, ordenados para leerlos de un vistazo: un resumen
 * (artista, año, tipo), bloques de "nombre: valor" y los textos largos plegados.
 * Solo se muestra lo que está cargado.
 */

type T = (key: TranslationKey, vars?: Record<string, string | number>) => string;

type Valores = Record<string, unknown>;

export interface FichaFila {
  nombre: string;
  valor: string;
}

export interface FichaDatos {
  resumen: string;
  bloques: { titulo: string; filas: FichaFila[] }[];
  /** Datos de la toma (fotografía con datos de cámara): se muestran en una franja a todo el ancho. */
  toma: FichaFila[];
  textos: { titulo: string; texto: string }[];
  etiquetas: string[];
}

export interface FichaObraEntrada {
  obra: {
    categoria_obra: CategoriaObra;
    nombre_completo: string;
    subtitulo: string | null;
    anio_periodo: string | null;
    es_seriada: number;
    sin_limite: number;
    regimen_ingreso: string | null;
    historial_procedencia_exhibiciones: string | null;
    notas: string | null;
    statement: string | null;
    tags: string | null;
    en_lightroom: string | null;
    conjunto?: string | null;
  };
  ext: object | null;
  esRegistroPersonal: boolean;
  cantidadEdiciones: number;
  copiasSalidasSinSerie: number;
}

/** Campo de la tabla de detalle: columna, etiqueta y, si guarda un código, el prefijo para traducirlo. */
type Campo = [columna: string, etiqueta: TranslationKey, prefijoValor?: string];

const CAMPOS_CAPTURA: Campo[] = [
  ["camara", "fields.fotografia.camaraLabel"],
  ["iso", "fields.fotografia.isoLabel"],
  ["velocidad_obturador", "fields.fotografia.velocidadObturadorLabel"],
  ["diafragma", "fields.fotografia.diafragmaLabel"],
  ["distancia_focal", "fields.fotografia.distanciaFocalLabel"],
];

const CAMPOS_PAPEL: Campo[] = [
  ["papel_marca", "fields.obraGrafica.papelMarcaLabel"],
  ["papel_gramaje", "fields.obraGrafica.papelGramajeLabel"],
  ["papel_caracteristicas", "fields.obraGrafica.papelCaracteristicasLabel"],
];

function camposTecnicos(categoria: CategoriaObra, e: Valores): Campo[] {
  if (categoria === "Fotografia") {
    switch (e.subtipo_fotografia) {
      case "AnalogicaClasica":
        return [
          ["clasificacion_positivado", "fields.fotografia.clasificacionPositivadoLabel", "fields.fotografia.clasificacionPositivado"],
          ["proceso_quimico_analogica", "fields.fotografia.procesoQuimicoLabel"],
          ["viraje_conservacion", "fields.fotografia.virajeConservacionLabel"],
          ["formato_negativo", "fields.fotografia.formatoNegativoLabel"],
          ["estado_negativo", "fields.fotografia.estadoNegativoLabel"],
        ];
      case "DigitalFineArt":
        return [
          ["formato_archivo_maestro", "fields.fotografia.formatoArchivoMaestroLabel"],
          ["espacio_color", "fields.fotografia.espacioColorLabel"],
          ["condiciones_custodia_archivo", "fields.fotografia.condicionesCustodiaArchivoLabel"],
        ];
      case "ProcesosHistoricos":
        return [
          ["proceso_quimico_historicos", "fields.fotografia.procesoQuimicoLabel"],
          ["preparacion_soporte", "fields.fotografia.preparacionSoporteLabel"],
          ["metales_sales", "fields.fotografia.metalesSalesLabel"],
          ["pieza_unica_o_matriz", "fields.fotografia.piezaUnicaOMatrizLabel", "fields.fotografia.piezaUnicaOMatriz"],
        ];
      case "Fotolibros":
        return [
          ["estructura_objeto", "fields.fotografia.estructuraObjetoLabel"],
          ["contenedor_estuche", "fields.fotografia.contenedorEstucheLabel"],
          ["detalle_copia_coleccionista", "fields.fotografia.detalleCopiaColeccionistaLabel"],
          ["creditos_editoriales", "fields.fotografia.creditosEditorialesLabel"],
          ["isbn", "fields.fotografia.isbnLabel"],
          ["colofon", "fields.fotografia.colofonLabel"],
        ];
      case "Sintografia":
        return [
          ["motor_ia", "fields.fotografia.motorIaLabel"],
          ["prompt_parametros", "fields.fotografia.promptParametrosLabel"],
          ["flujo_generativo", "fields.fotografia.flujoGenerativoLabel", "fields.fotografia.flujoGenerativo"],
          ["intervencion_postproduccion", "fields.fotografia.intervencionPostproduccionLabel"],
          ["soporte_salida", "fields.fotografia.soporteSalidaLabel", "fields.fotografia.soporteSalida"],
          ["declaracion_derechos_ia", "fields.fotografia.declaracionDerechosIaLabel"],
        ];
      default:
        return [];
    }
  }
  if (categoria === "Pintura") {
    return [
      ["materiales_mixtura", "fields.pintura.materialesMixturaLabel"],
      ["tipo_bastidor", "fields.pintura.tipoBastidorLabel"],
      ["imprimacion_base", "fields.pintura.imprimacionBaseLabel"],
      ["profundidad_relieve", "fields.pintura.profundidadRelieveLabel"],
      ["configuracion_panel", "fields.pintura.configuracionPanelLabel"],
      ["estabilidad_capas", "fields.pintura.estabilidadCapasLabel"],
      ["barniz_proteccion", "fields.pintura.barnizProteccionLabel"],
      ["sensibilidad_ambiental", "fields.pintura.sensibilidadAmbientalLabel"],
      ["estado_cantos", "fields.pintura.estadoCantosLabel"],
    ];
  }
  if (categoria === "ObraGrafica") {
    return [
      ["matriz_material", "fields.obraGrafica.matrizMaterialLabel", "fields.obraGrafica.matrizMaterial"],
      ["matriz_estado", "fields.obraGrafica.matrizEstadoLabel", "fields.obraGrafica.matrizEstado"],
      ...CAMPOS_PAPEL,
      ["editor_publicador", "fields.obraGrafica.editorPublicadorLabel"],
    ];
  }
  if (categoria === "Escultura") {
    return [
      ["materiales_principales", "fields.escultura.materialesPrincipalesLabel"],
      ["acabado_patina", "fields.escultura.acabadoPatinaLabel"],
      ["elementos_complementarios", "fields.escultura.elementosComplementariosLabel"],
      ["apta_exterior", "fields.escultura.aptaExteriorLabel", "fields.escultura.aptaExterior"],
      ["requisitos_instalacion", "fields.escultura.requisitosInstalacionLabel"],
    ];
  }
  if (categoria === "Dibujo") {
    return [
      ...CAMPOS_PAPEL,
      ["fijacion_acabado", "fields.dibujo.fijacionAcabadoLabel"],
      ["elementos_adicionales", "fields.dibujo.elementosAdicionalesLabel"],
    ];
  }
  if (categoria === "TextilCeramica") {
    return [
      ["composicion_fibras", "fields.textilCeramica.composicionFibrasLabel"],
      ["tintes_coloracion", "fields.textilCeramica.tintesColoracionLabel"],
      ["estructura_tejido", "fields.textilCeramica.estructuraTejidoLabel"],
      ["tipo_arcilla", "fields.textilCeramica.tipoArcillaLabel"],
      ["metodo_conformado", "fields.textilCeramica.metodoConformadoLabel"],
      ["tratamiento_superficie", "fields.textilCeramica.tratamientoSuperficieLabel"],
      ["tipo_coccion", "fields.textilCeramica.tipoCoccionLabel"],
      ["elementos_complementarios", "fields.escultura.elementosComplementariosLabel"],
      ["requisitos_instalacion", "fields.escultura.requisitosInstalacionLabel"],
    ];
  }
  return [
    ["naturaleza_obra", "fields.nuevosMedios.naturalezaObraLabel"],
    ["componentes_entregados", "fields.nuevosMedios.componentesEntregadosLabel"],
    ["plan_preservacion_digital", "fields.nuevosMedios.planPreservacionDigitalLabel"],
    ["instrucciones_reinstalacion", "fields.nuevosMedios.instruccionesReinstalacionLabel"],
    ["derechos_exhibicion", "fields.nuevosMedios.derechosExhibicionLabel"],
    ["duracion_loop", "fields.nuevosMedios.duracionLoopLabel"],
    ["especificaciones_video", "fields.nuevosMedios.especificacionesVideoLabel"],
    ["audio_canales", "fields.nuevosMedios.audioCanalesLabel"],
    ["entorno_lenguaje", "fields.nuevosMedios.entornoLenguajeLabel"],
    ["hardware_requerido", "fields.nuevosMedios.hardwareRequeridoLabel"],
    ["conectividad", "fields.nuevosMedios.conectividadLabel"],
    ["dimensiones_espaciales", "fields.nuevosMedios.dimensionesEspacialesLabel"],
    ["condiciones_iluminacion", "fields.nuevosMedios.condicionesIluminacionLabel"],
    ["acondicionamiento_acustico", "fields.nuevosMedios.acondicionamientoAcusticoLabel"],
    ["equipamiento_exhibicion", "fields.nuevosMedios.equipamientoExhibicionLabel"],
    ["requisitos_instalacion", "fields.escultura.requisitosInstalacionLabel"],
  ];
}

function texto(valor: unknown): string {
  return typeof valor === "string" || typeof valor === "number" ? String(valor).trim() : "";
}

export function armarFichaObra(
  { obra, ext, esRegistroPersonal, cantidadEdiciones, copiasSalidasSinSerie }: FichaObraEntrada,
  t: T,
): FichaDatos {
  const e = (ext ?? {}) as Valores;
  const categoria = obra.categoria_obra;
  const esFoto = categoria === "Fotografia";
  const subtipoFoto = texto(e.subtipo_fotografia);
  const esDigital = subtipoFoto === "DigitalFineArt" || subtipoFoto === "Sintografia";

  const fila = (filas: FichaFila[], nombre: string, valor: unknown) => {
    const limpio = texto(valor);
    if (limpio) filas.push({ nombre, valor: limpio });
  };
  const filasDe = (filas: FichaFila[], campos: Campo[]) => {
    for (const [columna, etiqueta, prefijo] of campos) {
      const valor = texto(e[columna]);
      if (valor) fila(filas, t(etiqueta), prefijo ? t(`${prefijo}${valor}` as TranslationKey) : valor);
    }
  };

  const subtipoKey =
    !esFoto && texto(e.subtipo) ? subtipoLabelKey(categoria as CategoriaObraDetalle, texto(e.subtipo)) : null;
  const subtipo = subtipoFoto
    ? t(`fields.fotografia.subtipo${subtipoFoto}` as TranslationKey)
    : subtipoKey
      ? t(subtipoKey)
      : "";
  const anio =
    texto(obra.anio_periodo) ||
    texto(e.anio_edicion) ||
    (texto(e.fecha_captura) || texto(e.fecha_creacion)).slice(0, 4);
  const resumen = [obra.nombre_completo, anio, t(`categoria.${categoria}` as TranslationKey), subtipo]
    .filter(Boolean)
    .join(" · ");

  const pieza: FichaFila[] = [];
  fila(pieza, t("obraForm.subtituloLabel"), obra.subtitulo);
  if (esFoto) fila(pieza, t("fields.fotografia.serieProyectoLabel"), e.serie_proyecto);
  const conjunto = leerConjunto(obra.conjunto);
  if (conjunto) {
    const tx = (clave: string) => t(`conjunto.${clave}` as TranslationKey);
    fila(pieza, t("conjunto.formatoLabel"), describirConjunto(conjunto, tx));
    if (esRegistroPersonal && conjunto.imagen === "separadas") {
      conjunto.ubicaciones?.forEach((ruta, i) => fila(pieza, `${tx("ubicacionPieza")} ${i + 1}`, ruta));
    }
  }
  fila(
    pieza,
    t("fichaObra.edicion"),
    Number(obra.sin_limite) === 1
      ? t("fichaObra.sinSerie", { n: copiasSalidasSinSerie })
      : Number(obra.es_seriada) === 1
        ? t("fichaObra.seriada", { n: cantidadEdiciones })
        : t("obraDetail.obraUnica"),
  );
  const tecnicaMaterial = texto(e.tecnica_material);
  if (tecnicaMaterial) {
    fila(pieza, t("field.tecnica"), t(`fields.pintura.tecnicaMaterial${tecnicaMaterial}` as TranslationKey));
  }
  const soporte = texto(e.soporte);
  if (soporte) fila(pieza, t("fields.pintura.soporteLabel"), t(`fields.pintura.soporte${soporte}` as TranslationKey));
  fila(pieza, t("field.tecnica"), e.tecnica);
  if (Number(obra.es_seriada) === 1) {
    fila(pieza, t("field.dimensiones"), e.escala_por_tamanos === "Si" ? t("obraDetail.escalaPorTamanos") : e.dimensiones);
  }
  fila(pieza, t("field.peso"), e.peso);
  if (!esRegistroPersonal && obra.regimen_ingreso) {
    fila(pieza, t("obraForm.regimenIngresoLabel"), t(`obraForm.regimenIngreso${obra.regimen_ingreso}` as TranslationKey));
  }

  const fecha = (valor: unknown) => (texto(valor) ? formatFechaDDMMYYYY(texto(valor)) : "");
  const etiquetaFecha = t(subtipoFoto === "Sintografia" ? "field.fechaCreacion" : "fields.fotografia.fechaCaptura");

  const camara: FichaFila[] = [];
  if (esFoto) filasDe(camara, CAMPOS_CAPTURA);
  const toma: FichaFila[] = [];
  const captura: FichaFila[] = [];
  // Con datos de cámara, la fecha encabeza la franja de la toma; sin ellos, queda en el bloque.
  if (camara.length > 0) {
    fila(toma, etiquetaFecha, fecha(e.fecha_captura));
    toma.push(...camara);
  } else {
    fila(captura, etiquetaFecha, fecha(e.fecha_captura));
  }
  fila(captura, t("field.fechaCreacion"), fecha(e.fecha_creacion));
  fila(captura, t("fields.fotografia.anioEdicion"), e.anio_edicion);
  if (esRegistroPersonal) fila(captura, t("fields.fotografia.softwareEdicion"), e.software_edicion);
  // El "Sí" ya se ve en la etiqueta "En Lightroom" de arriba: acá solo hace falta aclarar el "No".
  if (esRegistroPersonal && esDigital && obra.en_lightroom === "no") {
    fila(captura, t("fichaObra.enLightroom"), t("common.no"));
  }

  const detalle: FichaFila[] = [];
  // En la foto digital los datos del archivo maestro van junto a la edición, sin bloque aparte.
  filasDe(subtipoFoto === "DigitalFineArt" ? captura : detalle, camposTecnicos(categoria, e));
  if (subtipoFoto === "Fotolibros" && Number(e.incluye_copia_coleccionista) === 1 && !texto(e.detalle_copia_coleccionista)) {
    fila(detalle, t("fields.fotografia.incluyeCopiaColeccionistaLabel"), t("common.yes"));
  }

  const bloques = [
    { titulo: t("fichaObra.bloquePieza"), filas: pieza },
    { titulo: t(esFoto ? "fichaObra.bloqueCaptura" : "fichaObra.bloqueCreacion"), filas: captura },
    { titulo: t("fichaObra.bloqueDetalle"), filas: detalle },
  ].filter((bloque) => bloque.filas.length > 0);

  const textos = [
    { titulo: t("fields.fotografia.lugarCaptura"), texto: esFoto ? texto(e.lugar_captura) : "" },
    { titulo: t("obraForm.statementLabel"), texto: texto(obra.statement) },
    { titulo: t("obraForm.notasLabel"), texto: texto(obra.notas) },
    {
      titulo: t("obraForm.historialProcedenciaExhibicionesLabel"),
      texto: esRegistroPersonal ? "" : texto(obra.historial_procedencia_exhibiciones),
    },
  ].filter((item) => item.texto);

  return { resumen, bloques, toma, textos, etiquetas: parseTags(obra.tags) };
}

export function FichaObraDetalle({
  datos,
  etiquetasTitulo,
  tomaTitulo,
}: {
  datos: FichaDatos;
  etiquetasTitulo: string;
  tomaTitulo: string;
}) {
  return (
    <div className="ficha-datos">
      {[...datos.bloques, ...(datos.toma.length > 0 ? [{ titulo: tomaTitulo, filas: datos.toma }] : [])].map(
        (bloque) => (
          <section key={bloque.titulo} className="ficha-bloque">
            <h3>{bloque.titulo}</h3>
            <dl>
              {bloque.filas.map((f, i) => (
                <div key={i}>
                  <dt>{f.nombre}</dt>
                  <dd>{f.valor}</dd>
                </div>
              ))}
            </dl>
          </section>
        ),
      )}
      {datos.textos.map((item) => (
        <details key={item.titulo} className="ficha-texto">
          <summary>
            <span className="ficha-texto-titulo">{item.titulo}</span>
            <span className="ficha-texto-adelanto">{item.texto.split("\n")[0]}</span>
          </summary>
          <p>{item.texto}</p>
          <BotonCopiar texto={item.texto} />
        </details>
      ))}
      {datos.etiquetas.length > 0 && (
        <div className="ficha-etiquetas" aria-label={etiquetasTitulo}>
          <span className="ficha-texto-titulo">{etiquetasTitulo}</span>
          {datos.etiquetas.map((etiqueta) => (
            <span key={etiqueta} className="ficha-chip">
              {etiqueta}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
