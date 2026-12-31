import { NotaObligatorios, Obligatorio } from "../components/Obligatorio.js";
import { MedidasDeCopia } from "../conjunto/MedidasDeCopia.js";
import { ImagenObra } from "../conjunto/ImagenObra.js";
import { ConjuntoFields } from "../conjunto/ConjuntoFields.js";
import { ArchivosDePiezas } from "../conjunto/ArchivosDePiezas.js";
import { describirConjunto, guardarConjunto, leerConjunto, medidaCopia, type Conjunto } from "../conjunto/conjunto.js";
import { todayISO } from "../utils/today.js";
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import {
  derivarAnioDesdeFecha,
  derivarEsSeriadaObraGrafica,
  formatTags,
  formatearNumeroEjemplar,
  formatearNumeroPruebaArtista,
  generarEjemplarUnico,
  generarEjemplares,
  obraMiniaturaPath,
  ESTADOS_SIN_COMPROMISO_PROPIO,
  evaluarDeshacerSerie,
  evaluarReducirSerie,
  asegurarCopiaOfrecible,
  agregarCopiaSinSerie,
  esTipoSalida,
  obraOriginalPath,
  parseTags,
  type CategoriaObra,
  type EstadoLiquidacion,
  type EstadoPago,
  type FrecuenciaCuotas,
  type ModalidadPago,
  type PagoVenta,
  leerPagosDeObra,
  resumirPagos,
  type Moneda,
  type SubtipoObraGrafica,
  type TipoVenta,
  guardarCorrecciones as guardarCorreccionesRegistro,
} from "@registro/core";
import {
  ObraDetalleFields,
  subtipoLabelKey,
  type ObraDetalleFieldsState,
  type CategoriaObraDetalle,
} from "./fields/ObraDetalleFields.js";
import {
  FotografiaFields,
  initialFotografiaFieldsState,
  type FotografiaFieldsState,
  type GrupoCampos,
} from "./fields/FotografiaFields.js";
import { useWorkspace } from "../state/WorkspaceContext.js";
import { pedirAbrirEnLightroom } from "../lightroom/lightroom.js";
import { rutaEnLightroom, type EnLightroom } from "../utils/rutaEnLightroom.js";
import { bytesToObjectUrl } from "../utils/imageObjectUrl.js";
import { VentaForm, type VentaExistente } from "../components/VentaForm.js";
import { Modal } from "../components/Modal.js";
import { TagPicker } from "../components/TagPicker.js";
import { AvisoArchivoOriginal } from "../components/AvisoArchivoOriginal.js";
import { ArtistaSelector } from "../components/ArtistaSelector.js";
import { ImageFileField } from "../components/ImageFileField.js";
import { HelpIcon } from "../components/HelpIcon.js";
import { CamposCostosCopia, costosCopiaDeFila, costosCopiaParaGuardar, type CostosCopia } from "../components/CamposCostosCopia.js";
import { SeccionPlegable } from "../components/SeccionPlegable.js";
import { CampoFecha, BotonCalendario } from "../components/CampoFecha.js";
import { useLanguage, type TranslationKey } from "../i18n/LanguageContext.js";
import { useEscapeToDismiss } from "../utils/useEscapeToDismiss.js";
import { savePdfWithDialog } from "../utils/savePdfDialog.js";
import { formatImporte } from "../utils/pagosTexto.js";
import { formatFechaDDMMYYYY } from "../utils/formatFecha.js";
import { focusNextOnEnter } from "../utils/focusNextOnEnter.js";
import { generarMiniatura } from "../utils/generarMiniatura.js";
import type { ArchivoMetadata } from "../utils/readImageMetadata.js";
import { drawPdfHeader, drawSignatureBlock, type FirmaEleccion } from "../utils/pdfBranding.js";
import { InformesModal } from "../components/InformesModal.js";
import { MenuContextual } from "../components/MenuContextual.js";
import { armarFichaObra, FichaObraDetalle } from "../components/FichaObraDatos.js";
import { ExportarImagenModal } from "../components/ExportarImagenModal.js";
import { PosteoInstagramModal, textoPosteoObra, useInstagramUsuario } from "../components/PosteoInstagramModal.js";
import { EnmarcadoModal } from "../enmarcado/EnmarcadoModal.js";
import { UsarEnmarcado } from "../enmarcado/UsarEnmarcado.js";
import { abrirObraEnPhotoshop } from "../utils/photoshopObra.js";
import { rehacerImagenesDeObra } from "../utils/rehacerImagenes.js";
import { tInforme, type InformeIdioma } from "../reports/informeIdioma.js";
import { resolveFirmaBytes, resolveMembreteLogoBytes, resolveLocalidad } from "../reports/reportBranding.js";
import { buildObraSeriesDetalladoPdfBytes, type ObraEjemplarDetalle } from "../reports/obraReports.js";
import { aplanarLineas, dibujarObraEnPdf, limpiarGruposVacios, MARCA_GRUPO, MARCA_TEXTO } from "../utils/pdfObraDescripcion.js";
import { resolveObraImagenParaPdf } from "../utils/resolveObraImagenPdf.js";
import { CertificadoEditor } from "../certificados/CertificadoEditor.js";
import type { DatosStudioCertificado, FormatoCertificado } from "../certificados/datosStudio.js";
import { openLocalFile } from "../utils/openExternalUrl.js";
import { AyudaSeccion, pasoAyuda } from "../components/AyudaSeccion.js";
import { ESTADOS_OFRECIBLES } from "../utils/estadosOfrecibles.js";
import { AgregarASeleccionModal } from "../components/AgregarASeleccionModal.js";
import { borrarMiniaturaGrande, guardarMiniaturaGrande } from "../utils/miniaturaGrande.js";
import {
  buildComprobanteVentaPdfBytes,
  buildContratoPdfBytes,
  buildPresupuestoPdfBytes,
  buildRemitoPdfBytes,
} from "../reports/ventaReports.js";
import { AreaDeTexto } from "../components/AreaDeTexto.js";

interface ObraRow {
  id: number;
  titulo: string;
  categoria_obra: CategoriaObra;
  estado: string;
  es_seriada: number;
  sin_limite: number;
  ubicacion_fisica_actual: string | null;
  en_lightroom: string | null;
  conjunto: string | null;
  miniatura_path: string | null;
  imagen_alta_resolucion_path: string | null;
  tags: string | null;
  artista_id: number;
  nombre_completo: string;
  subtitulo: string | null;
  codigo_inventario: string | null;
  anio_periodo: string | null;
  regimen_ingreso: string | null;
  historial_procedencia_exhibiciones: string | null;
  notas: string | null;
  statement: string | null;
  notas_en: string | null;
  statement_en: string | null;
  calificacion: number;
}

interface ObraExtRow {
  subtipo_fotografia?: string;
  fecha_captura?: string | null;
  lugar_captura?: string | null;
  anio_edicion?: string | null;
  software_edicion?: string | null;
  dimensiones?: string | null;
  escala_por_tamanos?: string | null;
  serie_proyecto?: string | null;
  clasificacion_positivado?: string | null;
  proceso_quimico_analogica?: string | null;
  viraje_conservacion?: string | null;
  formato_negativo?: string | null;
  estado_negativo?: string | null;
  formato_archivo_maestro?: string | null;
  espacio_color?: string | null;
  condiciones_custodia_archivo?: string | null;
  proceso_quimico_historicos?: string | null;
  preparacion_soporte?: string | null;
  metales_sales?: string | null;
  pieza_unica_o_matriz?: string | null;
  estructura_objeto?: string | null;
  contenedor_estuche?: string | null;
  incluye_copia_coleccionista?: number | null;
  detalle_copia_coleccionista?: string | null;
  creditos_editoriales?: string | null;
  isbn?: string | null;
  colofon?: string | null;
  camara?: string | null;
  iso?: string | null;
  velocidad_obturador?: string | null;
  diafragma?: string | null;
  distancia_focal?: string | null;
  motor_ia?: string | null;
  prompt_parametros?: string | null;
  flujo_generativo?: string | null;
  intervencion_postproduccion?: string | null;
  soporte_salida?: string | null;
  declaracion_derechos_ia?: string | null;
  subtipo?: string | null;
  tecnica_material?: string | null;
  soporte?: string | null;
  tecnica?: string | null;
  peso?: string | null;
  fecha_creacion?: string | null;
  materiales_mixtura?: string | null;
  tipo_bastidor?: string | null;
  imprimacion_base?: string | null;
  profundidad_relieve?: string | null;
  configuracion_panel?: string | null;
  estabilidad_capas?: string | null;
  barniz_proteccion?: string | null;
  sensibilidad_ambiental?: string | null;
  estado_cantos?: string | null;
  matriz_material?: string | null;
  matriz_estado?: string | null;
  papel_marca?: string | null;
  papel_gramaje?: string | null;
  papel_caracteristicas?: string | null;
  editor_publicador?: string | null;
  materiales_principales?: string | null;
  acabado_patina?: string | null;
  elementos_complementarios?: string | null;
  apta_exterior?: string | null;
  requisitos_instalacion?: string | null;
  fijacion_acabado?: string | null;
  elementos_adicionales?: string | null;
  composicion_fibras?: string | null;
  tintes_coloracion?: string | null;
  estructura_tejido?: string | null;
  tipo_arcilla?: string | null;
  metodo_conformado?: string | null;
  tratamiento_superficie?: string | null;
  tipo_coccion?: string | null;
  naturaleza_obra?: string | null;
  componentes_entregados?: string | null;
  plan_preservacion_digital?: string | null;
  instrucciones_reinstalacion?: string | null;
  derechos_exhibicion?: string | null;
  duracion_loop?: string | null;
  especificaciones_video?: string | null;
  audio_canales?: string | null;
  entorno_lenguaje?: string | null;
  hardware_requerido?: string | null;
  conectividad?: string | null;
  dimensiones_espaciales?: string | null;
  condiciones_iluminacion?: string | null;
  acondicionamiento_acustico?: string | null;
  equipamiento_exhibicion?: string | null;
}

interface EjemplarRow {
  id: number;
  tipo: string;
  indice: number;
  numero: string;
  estado: string;
  venta_id: number | null;
  fecha_impresion: string | null;
  tipo_impresion: string | null;
  soporte_impresion: string | null;
  tipo_tintas: string | null;
  taller_impresion: string | null;
  ubicacion_actual: string | null;
  dimensiones: string | null;
  tipo_enmarcado: string | null;
  tamano_final_enmarcado: string | null;
  ubicacion_firma: string | null;
  sello_seco_holograma: string | null;
  fecha_limite: string | null;
  fecha_salida: string | null;
  notas: string | null;
  precio_venta: number | null;
  moneda_venta: string | null;
  coa_numero: string | null;
  coa_emisor: string | null;
  coa_fecha: string | null;
  valor_seguro: number | null;
  moneda_seguro: string | null;
  moneda_costos: string | null;
  costo_impresion: number | null;
  costo_enmarcado: number | null;
  costo_peana: number | null;
  costo_embalaje: number | null;
  costo_transporte: number | null;
  costo_seguro: number | null;
  vidrio_proteccion_frontal: string | null;
  sistema_cuelgue: string | null;
  coa_sistema_seguridad: string | null;
  informe_conservacion: string | null;
  dimensiones_soporte_completo: string | null;
  peso: string | null;
  tipo_firma: string | null;
  clasificacion_prueba_especial: string | null;
  instrucciones_manipulacion: string | null;
  adhesivos_montaje: string | null;
  inscripciones_anotaciones: string | null;
}

const CAMPOS_DATOS_CARGADOS_EJEMPLAR = [
  "fecha_impresion",
  "tipo_impresion",
  "soporte_impresion",
  "tipo_tintas",
  "taller_impresion",
  "ubicacion_actual",
  "dimensiones",
  "tipo_enmarcado",
  "tamano_final_enmarcado",
  "ubicacion_firma",
  "sello_seco_holograma",
  "notas",
  "coa_numero",
  "coa_emisor",
  "coa_fecha",
  "valor_seguro",
  "informe_conservacion",
] as const;

/** En una obra sin serie, estados que se comportan como "vendida": la copia ya salio y se genera la siguiente. */
const ESTADOS_SALIDA_SIN_SERIE: ReadonlySet<string> = new Set([
  "vendida",
  "donada",
  "obsequiada",
  "coleccion_autor",
  "descartada",
  "destruida",
]);

/** Texto que describe a la copia según el tipo de operación (vendida, reservada, donada u obsequiada). */
function claveEstadoDeVenta(tipo: string): "common.vendida" | "common.reservada" | "common.donada" | "common.obsequiada" {
  if (tipo === "venta") return "common.vendida";
  if (tipo === "donacion") return "common.donada";
  if (tipo === "obsequio") return "common.obsequiada";
  return "common.reservada";
}

/** La donación y el obsequio no tienen valor comercial: se tratan igual. */
function esSinValorComercial(tipo: string): boolean {
  return tipo === "donacion" || tipo === "obsequio";
}

/** Si esta copia ya tiene datos cargados a mano (fecha de impresion, notas, COA, etc.). */
function tieneDatosCargados(ej: EjemplarRow): boolean {
  return CAMPOS_DATOS_CARGADOS_EJEMPLAR.some((campo) => ej[campo] != null && ej[campo] !== "");
}

/** Arma el detalle ("la copia 3/10 (vendida), la copia PA 1/1 (con datos cargados)...")
 * que lista por que ciertas copias no se pueden descartar en silencio. */
function listarMotivosBloqueantes(
  ejemplares: EjemplarRow[],
  indicesBloqueantes: number[],
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string,
  idioma: string,
): string {
  const detalles = indicesBloqueantes.map((indice) => {
    const ej = ejemplares[indice];
    const motivo = ESTADOS_SIN_COMPROMISO_PROPIO.has(ej.estado)
      ? t("obraDetail.motivoDatosCargados")
      : t(`estado.${ej.estado}` as TranslationKey);
    return t("obraDetail.motivoCopia", { numero: ej.numero, motivo });
  });
  const conjuncion = idioma === "en" ? "and" : "y";
  return detalles.length <= 1 ? (detalles[0] ?? "") : `${detalles.slice(0, -1).join(", ")} ${conjuncion} ${detalles.at(-1)}`;
}

/** Cartel especifico que explica por que no se puede deshacer una serie con este resultado. */
function describirNoSePuedeDeshacerSerie(
  ejemplares: EjemplarRow[],
  indicesBloqueantes: number[],
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string,
  idioma: string,
): string {
  return t("obraDetail.noSePuedeDeshacerSerieDetalle", {
    detalle: listarMotivosBloqueantes(ejemplares, indicesBloqueantes, t, idioma),
  });
}

/**
 * Cartel especifico para la direccion opuesta: convertir una obra no
 * seriada en serie tambien exige poder reducir sus ejemplares actuales a
 * uno solo (el que pasa a ser la edicion 1/N), y esto nunca deberia
 * bloquearse en una obra realmente no seriada (que por definicion tiene un
 * unico ejemplar) — solo pasa si quedo mas de uno por un estado
 * inconsistente de datos previo a este cambio.
 */
function describirNoSePuedeConvertirASeriada(
  ejemplares: EjemplarRow[],
  indicesBloqueantes: number[],
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string,
  idioma: string,
): string {
  return t("obraDetail.noSePuedeConvertirASeriadaDetalle", {
    detalle: listarMotivosBloqueantes(ejemplares, indicesBloqueantes, t, idioma),
  });
}

/** Cartel especifico que explica por que no se puede bajar la cantidad de ediciones de una serie. */
function describirNoSePuedeReducirSerie(
  ejemplares: EjemplarRow[],
  indicesBloqueantes: number[],
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string,
  idioma: string,
): string {
  return t("obraDetail.noSePuedeReducirSerieDetalle", {
    detalle: listarMotivosBloqueantes(ejemplares, indicesBloqueantes, t, idioma),
  });
}

/** Igual que describirNoSePuedeReducirSerie, pero para bajar la cantidad de pruebas de autor. */
function describirNoSePuedeReducirPruebasAutor(
  ejemplares: EjemplarRow[],
  indicesBloqueantes: number[],
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string,
  idioma: string,
): string {
  return t("obraDetail.noSePuedeReducirPruebasAutorDetalle", {
    detalle: listarMotivosBloqueantes(ejemplares, indicesBloqueantes, t, idioma),
  });
}

interface VentaRow {
  id: number;
  tipo: TipoVenta;
  cliente_id: number | null;
  comprador_nombre: string;
  comprador_email: string | null;
  comprador_telefono: string | null;
  fecha_venta: string;
  lugar_venta: string | null;
  valor_venta: number;
  moneda: Moneda;
  aplica_comision: number;
  porcentaje_comision: number | null;
  monto_comision: number | null;
  numero_certificado: number | null;
  iva_porcentaje: number | null;
  iva_monto: number | null;
  precio_lista: number | null;
  motivo_descuento: string | null;
  tipo_cambio: number | null;
  retenciones_monto: number | null;
  aranceles_monto: number | null;
  costo_enmarcado: number | null;
  costo_peana: number | null;
  costo_embalaje: number | null;
  costo_transporte: number | null;
  costo_seguro: number | null;
  estado_pago: EstadoPago | null;
  metodo_pago: string | null;
  fecha_cobro: string | null;
  modalidad_pago: ModalidadPago | null;
  frecuencia_cuotas: FrecuenciaCuotas | null;
  recargo_porcentaje: number | null;
  /** Los registros de pago (tabla venta_pago). */
  pagos: PagoVenta[];
  estado_liquidacion: EstadoLiquidacion | null;
  droit_suite_aplica: number;
  droit_suite_porcentaje: number | null;
  droit_suite_monto: number | null;
  direccion_entrega: string | null;
  ciudad_entrega: string | null;
  pais_entrega: string | null;
  confidencial: number;
  clausula_reventa: string | null;
  asesor_venta: string | null;
}

function toVentaExistente(v: VentaRow): VentaExistente {
  return {
    id: v.id,
    tipo: v.tipo,
    clienteId: v.cliente_id,
    compradorNombre: v.comprador_nombre,
    compradorEmail: v.comprador_email,
    compradorTelefono: v.comprador_telefono,
    fechaVenta: v.fecha_venta,
    lugarVenta: v.lugar_venta,
    valorVenta: v.valor_venta,
    moneda: v.moneda,
    aplicaComision: Number(v.aplica_comision) === 1,
    porcentajeComision: v.porcentaje_comision,
    montoComision: v.monto_comision,
    numeroCertificado: v.numero_certificado,
    ivaPorcentaje: v.iva_porcentaje,
    ivaMonto: v.iva_monto,
    precioLista: v.precio_lista,
    motivoDescuento: v.motivo_descuento,
    tipoCambio: v.tipo_cambio,
    retencionesMonto: v.retenciones_monto,
    arancelesMonto: v.aranceles_monto,
    costoEnmarcado: v.costo_enmarcado,
    costoPeana: v.costo_peana,
    costoEmbalaje: v.costo_embalaje,
    costoTransporte: v.costo_transporte,
    costoSeguro: v.costo_seguro,
    metodoPago: v.metodo_pago,
    modalidadPago: v.modalidad_pago,
    frecuenciaCuotas: v.frecuencia_cuotas,
    recargoPorcentaje: v.recargo_porcentaje,
    pagos: v.pagos,
    estadoLiquidacion: v.estado_liquidacion,
    droitSuiteAplica: Number(v.droit_suite_aplica) === 1,
    droitSuitePorcentaje: v.droit_suite_porcentaje,
    droitSuiteMonto: v.droit_suite_monto,
    direccionEntrega: v.direccion_entrega,
    ciudadEntrega: v.ciudad_entrega,
    paisEntrega: v.pais_entrega,
    confidencial: Number(v.confidencial) === 1,
    clausulaReventa: v.clausula_reventa,
    asesorVenta: v.asesor_venta,
  };
}

function buildObraDescripcionLineas(
  obra: ObraRow,
  ext: ObraExtRow | null,
  esRegistroPersonal: boolean,
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string,
  // El presupuesto reusa esta descripcion pero, a diferencia de la ficha
  // completa, no debe incluir el software de edicion (son datos internos,
  // no para compartir con un comprador). La ubicacion fisica del archivo
  // nunca se incluye aqui: es un dato interno que solo se edita/consulta
  // desde su propio campo dedicado, no como parte de la info comun.
  {
    incluirSoftwareEdicion = true,
    incluirInfoComercial = true,
    incluirDatosTecnicosArchivo = true,
    incluirNotas = true,
    incluirStatement = true,
    // El comprobante de venta solo necesita los datos basicos que
    // identifican la pieza (categoria, subtipo, tecnica), no todo el detalle
    // tecnico de produccion propio de la ficha/COA (fechas de
    // captura/edicion, escala por tamaños, y todos los campos propios de
    // cada categoria: materiales, matriz, papel, etc.).
    incluirDetalleTecnico = true,
    // Las dimensiones a nivel obra son un dato de REFERENCIA de la edicion
    // (solo tiene sentido si es seriada); para el comprobante de venta lo
    // que importa es el tamaño puntual de la copia vendida
    // (obra.serie.dimensiones), asi que este se omite y el llamador agrega
    // el de la serie aparte.
    incluirDimensionesObra = true,
    // Idioma del informe: decide si el statement y las notas salen en español, en inglés (si hay
    // version en ingles; si no, el español tal cual) o en los dos.
    idiomaTextos = "es" as "es" | "en" | "ambos",
  } = {},
): string[] {
  // Los valores cargados en el sistema (categoria, subtipo, tecnica, estado,
  // etc.) siempre se muestran en español, sea cual sea el idioma elegido
  // para el informe: el idioma del informe solo cambia los titulos/etiquetas
  // del template (ver tInforme(idioma, ...) via el parametro `t`).
  const tEs = (key: TranslationKey, vars?: Record<string, string | number>) => tInforme("es", key, vars);
  // Con el informe en los dos idiomas, las plantillas "Etiqueta: {{valor}}" repetirian el valor
  // ("Artista: X / Artist: X"): aca se juntan las etiquetas y el valor va una sola vez.
  const tv = (key: TranslationKey, vars: Record<string, string | number>) => {
    const [nombre, valor] = Object.entries(vars)[0] ?? ["valor", ""];
    const partes = t(key, { [nombre]: "\u0007" }).split("\u0007");
    if (partes.length < 2 || partes[partes.length - 1].trim() !== "") return t(key, vars);
    const etiquetas = partes
      .slice(0, -1)
      .map((x) => x.replace(/^\s*\/\s*/, "").replace(/:\s*$/, "").trim());
    return `${etiquetas.filter((e, i) => etiquetas.indexOf(e) === i).join(" / ")}: ${valor}`;
  };
  const lineas: string[] = [MARCA_GRUPO + t("fichaObra.bloquePieza")];
  if (obra.subtitulo) lineas.push(t("obraForm.subtituloLabel") + ": " + obra.subtitulo);
  if (obra.codigo_inventario) lineas.push(t("obraForm.codigoInventarioLabel") + ": " + obra.codigo_inventario);
  lineas.push(tv("obraDetail.artista", { nombre: obra.nombre_completo }));
  lineas.push(tv("obraDetail.categoria", { categoria: tEs(`categoria.${obra.categoria_obra}` as TranslationKey) }));
  if (ext?.subtipo_fotografia) {
    lineas.push(
      tv("obraDetail.subtipo", {
        subtipo: tEs(`fields.fotografia.subtipo${ext.subtipo_fotografia}` as TranslationKey),
      }),
    );
  }
  if (ext?.subtipo && obra.categoria_obra !== "Fotografia") {
    const labelKey = subtipoLabelKey(obra.categoria_obra as CategoriaObraDetalle, ext.subtipo);
    if (labelKey) {
      lineas.push(tv("obraDetail.subtipoNoEditable", { subtipo: tEs(labelKey) }));
    }
  }
  lineas.push(
    Number(obra.sin_limite) === 1
      ? tEs("obraDetail.obraSinSerie")
      : Number(obra.es_seriada) === 1
        ? tEs("obraDetail.obraSeriada")
        : tEs("obraDetail.obraUnica"),
  );
  if (ext?.tecnica_material) {
    lineas.push(tv("obraDetail.tecnica", { valor: tEs(`fields.pintura.tecnicaMaterial${ext.tecnica_material}` as TranslationKey) }));
  }
  if (ext?.soporte) {
    lineas.push(tv("obraDetail.soporte", { valor: tEs(`fields.pintura.soporte${ext.soporte}` as TranslationKey) }));
  }
  if (ext?.tecnica) lineas.push(tv("obraDetail.tecnica", { valor: ext.tecnica }));
  const conjunto = leerConjunto(obra.conjunto);
  if (conjunto) {
    // Si cada copia tiene su tamaño, las medidas van en el detalle de la copia.
    const sinMedidas = !incluirDimensionesObra || ext?.escala_por_tamanos === "Si";
    const descrito = describirConjunto(
      sinMedidas ? { ...conjunto, mismaMedida: true, medidas: [""] } : conjunto,
      (clave) => tEs(`conjunto.${clave}` as TranslationKey),
    );
    lineas.push(`${t("conjunto.formatoLabel")}: ${descrito}`);
  }
  if (incluirDimensionesObra && Number(obra.es_seriada) === 1) {
    if (ext?.escala_por_tamanos === "Si") {
      lineas.push(tEs("obraDetail.escalaPorTamanos"));
    } else if (ext?.dimensiones && !conjunto) {
      lineas.push(tv("obraDetail.dimensiones", { valor: ext.dimensiones }));
    }
  }
  if (ext?.peso) lineas.push(tv("obraDetail.peso", { valor: ext.peso }));
  if (
    incluirDetalleTecnico &&
    (ext?.fecha_captura || ext?.lugar_captura || ext?.anio_edicion || ext?.fecha_creacion || (incluirSoftwareEdicion && esRegistroPersonal && ext?.software_edicion))
  ) {
    lineas.push(MARCA_GRUPO + t(obra.categoria_obra === "Fotografia" ? "fichaObra.bloqueCaptura" : "fichaObra.bloqueCreacion"));
  }
  if (incluirDetalleTecnico && ext?.fecha_captura) {
    lineas.push(`${t("fields.fotografia.fechaCaptura")}: ${formatFechaDDMMYYYY(ext.fecha_captura)}`);
  }
  if (incluirDetalleTecnico && ext?.lugar_captura) {
    lineas.push(`${t("fields.fotografia.lugarCaptura")}: ${ext.lugar_captura}`);
  }
  if (incluirDetalleTecnico && ext?.anio_edicion) {
    lineas.push(`${t("fields.fotografia.anioEdicion")}: ${ext.anio_edicion}`);
  }
  if (incluirDetalleTecnico && incluirSoftwareEdicion && esRegistroPersonal && ext?.software_edicion) {
    lineas.push(`${t("fields.fotografia.softwareEdicion")}: ${ext.software_edicion}`);
  }
  if (incluirDetalleTecnico && ext?.fecha_creacion) {
    lineas.push(`${t("field.fechaCreacion")}: ${formatFechaDDMMYYYY(ext.fecha_creacion)}`);
  }
  if (incluirDetalleTecnico && obra.anio_periodo) lineas.push(`${t("obraForm.anioPeriodoLabel")}: ${obra.anio_periodo}`);
  if (incluirDetalleTecnico) lineas.push(MARCA_GRUPO + t("fichaObra.bloqueDetalle"));
  if (incluirDetalleTecnico && obra.categoria_obra === "Pintura") {
    if (ext?.materiales_mixtura) {
      lineas.push(`${t("fields.pintura.materialesMixturaLabel")}: ${ext.materiales_mixtura}`);
    }
    if (ext?.tipo_bastidor) lineas.push(`${t("fields.pintura.tipoBastidorLabel")}: ${ext.tipo_bastidor}`);
    if (ext?.imprimacion_base) {
      lineas.push(`${t("fields.pintura.imprimacionBaseLabel")}: ${ext.imprimacion_base}`);
    }
    if (ext?.profundidad_relieve) {
      lineas.push(`${t("fields.pintura.profundidadRelieveLabel")}: ${ext.profundidad_relieve}`);
    }
    if (ext?.configuracion_panel) {
      lineas.push(`${t("fields.pintura.configuracionPanelLabel")}: ${ext.configuracion_panel}`);
    }
    if (ext?.estabilidad_capas) {
      lineas.push(`${t("fields.pintura.estabilidadCapasLabel")}: ${ext.estabilidad_capas}`);
    }
    if (ext?.barniz_proteccion) {
      lineas.push(`${t("fields.pintura.barnizProteccionLabel")}: ${ext.barniz_proteccion}`);
    }
    if (ext?.sensibilidad_ambiental) {
      lineas.push(`${t("fields.pintura.sensibilidadAmbientalLabel")}: ${ext.sensibilidad_ambiental}`);
    }
    if (ext?.estado_cantos) lineas.push(`${t("fields.pintura.estadoCantosLabel")}: ${ext.estado_cantos}`);
  }
  if (incluirDetalleTecnico && obra.categoria_obra === "ObraGrafica") {
    if (ext?.matriz_material) {
      lineas.push(
        `${t("fields.obraGrafica.matrizMaterialLabel")}: ${tEs(`fields.obraGrafica.matrizMaterial${ext.matriz_material}` as TranslationKey)}`,
      );
    }
    if (ext?.matriz_estado) {
      lineas.push(
        `${t("fields.obraGrafica.matrizEstadoLabel")}: ${tEs(`fields.obraGrafica.matrizEstado${ext.matriz_estado}` as TranslationKey)}`,
      );
    }
    if (ext?.papel_marca) lineas.push(`${t("fields.obraGrafica.papelMarcaLabel")}: ${ext.papel_marca}`);
    if (ext?.papel_gramaje) lineas.push(`${t("fields.obraGrafica.papelGramajeLabel")}: ${ext.papel_gramaje}`);
    if (ext?.papel_caracteristicas) {
      lineas.push(`${t("fields.obraGrafica.papelCaracteristicasLabel")}: ${ext.papel_caracteristicas}`);
    }
    if (ext?.editor_publicador) {
      lineas.push(`${t("fields.obraGrafica.editorPublicadorLabel")}: ${ext.editor_publicador}`);
    }
  }
  if (incluirDetalleTecnico && obra.categoria_obra === "Escultura") {
    if (ext?.materiales_principales) {
      lineas.push(`${t("fields.escultura.materialesPrincipalesLabel")}: ${ext.materiales_principales}`);
    }
    if (ext?.acabado_patina) lineas.push(`${t("fields.escultura.acabadoPatinaLabel")}: ${ext.acabado_patina}`);
    if (ext?.elementos_complementarios) {
      lineas.push(`${t("fields.escultura.elementosComplementariosLabel")}: ${ext.elementos_complementarios}`);
    }
    if (ext?.apta_exterior) {
      lineas.push(
        `${t("fields.escultura.aptaExteriorLabel")}: ${tEs(`fields.escultura.aptaExterior${ext.apta_exterior}` as TranslationKey)}`,
      );
    }
    if (ext?.requisitos_instalacion) {
      lineas.push(`${t("fields.escultura.requisitosInstalacionLabel")}: ${ext.requisitos_instalacion}`);
    }
  }
  if (incluirDetalleTecnico && obra.categoria_obra === "Dibujo") {
    if (ext?.papel_marca) lineas.push(`${t("fields.obraGrafica.papelMarcaLabel")}: ${ext.papel_marca}`);
    if (ext?.papel_gramaje) lineas.push(`${t("fields.obraGrafica.papelGramajeLabel")}: ${ext.papel_gramaje}`);
    if (ext?.papel_caracteristicas) {
      lineas.push(`${t("fields.obraGrafica.papelCaracteristicasLabel")}: ${ext.papel_caracteristicas}`);
    }
    if (ext?.fijacion_acabado) lineas.push(`${t("fields.dibujo.fijacionAcabadoLabel")}: ${ext.fijacion_acabado}`);
    if (ext?.elementos_adicionales) {
      lineas.push(`${t("fields.dibujo.elementosAdicionalesLabel")}: ${ext.elementos_adicionales}`);
    }
  }
  if (incluirDetalleTecnico && obra.categoria_obra === "TextilCeramica") {
    if (ext?.subtipo === "TapiceriaFibra") {
      if (ext?.composicion_fibras) {
        lineas.push(`${t("fields.textilCeramica.composicionFibrasLabel")}: ${ext.composicion_fibras}`);
      }
      if (ext?.tintes_coloracion) {
        lineas.push(`${t("fields.textilCeramica.tintesColoracionLabel")}: ${ext.tintes_coloracion}`);
      }
      if (ext?.estructura_tejido) {
        lineas.push(`${t("fields.textilCeramica.estructuraTejidoLabel")}: ${ext.estructura_tejido}`);
      }
    }
    if (ext?.subtipo === "CeramicaEscultorica") {
      if (ext?.tipo_arcilla) lineas.push(`${t("fields.textilCeramica.tipoArcillaLabel")}: ${ext.tipo_arcilla}`);
      if (ext?.metodo_conformado) {
        lineas.push(`${t("fields.textilCeramica.metodoConformadoLabel")}: ${ext.metodo_conformado}`);
      }
      if (ext?.tratamiento_superficie) {
        lineas.push(`${t("fields.textilCeramica.tratamientoSuperficieLabel")}: ${ext.tratamiento_superficie}`);
      }
      if (ext?.tipo_coccion) lineas.push(`${t("fields.textilCeramica.tipoCoccionLabel")}: ${ext.tipo_coccion}`);
    }
    if (ext?.elementos_complementarios) {
      lineas.push(`${t("fields.escultura.elementosComplementariosLabel")}: ${ext.elementos_complementarios}`);
    }
    if (ext?.requisitos_instalacion) {
      lineas.push(`${t("fields.escultura.requisitosInstalacionLabel")}: ${ext.requisitos_instalacion}`);
    }
  }
  if (incluirDetalleTecnico && obra.categoria_obra === "NuevosMedios") {
    if (ext?.naturaleza_obra) {
      lineas.push(`${t("fields.nuevosMedios.naturalezaObraLabel")}: ${ext.naturaleza_obra}`);
    }
    if (ext?.componentes_entregados) {
      lineas.push(`${t("fields.nuevosMedios.componentesEntregadosLabel")}: ${ext.componentes_entregados}`);
    }
    if (ext?.plan_preservacion_digital) {
      lineas.push(`${t("fields.nuevosMedios.planPreservacionDigitalLabel")}: ${ext.plan_preservacion_digital}`);
    }
    if (ext?.instrucciones_reinstalacion) {
      lineas.push(
        `${t("fields.nuevosMedios.instruccionesReinstalacionLabel")}: ${ext.instrucciones_reinstalacion}`,
      );
    }
    if (ext?.derechos_exhibicion) {
      lineas.push(`${t("fields.nuevosMedios.derechosExhibicionLabel")}: ${ext.derechos_exhibicion}`);
    }
    if (ext?.subtipo === "VideoartFilmes") {
      if (ext?.duracion_loop) lineas.push(`${t("fields.nuevosMedios.duracionLoopLabel")}: ${ext.duracion_loop}`);
      if (ext?.especificaciones_video) {
        lineas.push(`${t("fields.nuevosMedios.especificacionesVideoLabel")}: ${ext.especificaciones_video}`);
      }
      if (ext?.audio_canales) lineas.push(`${t("fields.nuevosMedios.audioCanalesLabel")}: ${ext.audio_canales}`);
    }
    if (ext?.subtipo === "ArteDigitalGenerativo") {
      if (ext?.entorno_lenguaje) {
        lineas.push(`${t("fields.nuevosMedios.entornoLenguajeLabel")}: ${ext.entorno_lenguaje}`);
      }
      if (ext?.hardware_requerido) {
        lineas.push(`${t("fields.nuevosMedios.hardwareRequeridoLabel")}: ${ext.hardware_requerido}`);
      }
      if (ext?.conectividad) lineas.push(`${t("fields.nuevosMedios.conectividadLabel")}: ${ext.conectividad}`);
    }
    if (ext?.subtipo === "InstalacionesSiteSpecific") {
      if (ext?.dimensiones_espaciales) {
        lineas.push(`${t("fields.nuevosMedios.dimensionesEspacialesLabel")}: ${ext.dimensiones_espaciales}`);
      }
      if (ext?.condiciones_iluminacion) {
        lineas.push(`${t("fields.nuevosMedios.condicionesIluminacionLabel")}: ${ext.condiciones_iluminacion}`);
      }
      if (ext?.acondicionamiento_acustico) {
        lineas.push(
          `${t("fields.nuevosMedios.acondicionamientoAcusticoLabel")}: ${ext.acondicionamiento_acustico}`,
        );
      }
      if (ext?.equipamiento_exhibicion) {
        lineas.push(`${t("fields.nuevosMedios.equipamientoExhibicionLabel")}: ${ext.equipamiento_exhibicion}`);
      }
      if (ext?.requisitos_instalacion) {
        lineas.push(`${t("fields.escultura.requisitosInstalacionLabel")}: ${ext.requisitos_instalacion}`);
      }
    }
  }
  if (incluirDetalleTecnico && obra.categoria_obra === "Fotografia") {
    if (ext?.serie_proyecto) lineas.push(`${t("fields.fotografia.serieProyectoLabel")}: ${ext.serie_proyecto}`);
    if (ext?.subtipo_fotografia === "AnalogicaClasica") {
      if (ext?.clasificacion_positivado) {
        lineas.push(
          `${t("fields.fotografia.clasificacionPositivadoLabel")}: ${tEs(`fields.fotografia.clasificacionPositivado${ext.clasificacion_positivado}` as TranslationKey)}`,
        );
      }
      if (ext?.proceso_quimico_analogica) {
        lineas.push(`${t("fields.fotografia.procesoQuimicoLabel")}: ${ext.proceso_quimico_analogica}`);
      }
      if (ext?.viraje_conservacion) {
        lineas.push(`${t("fields.fotografia.virajeConservacionLabel")}: ${ext.viraje_conservacion}`);
      }
      if (ext?.formato_negativo) {
        lineas.push(`${t("fields.fotografia.formatoNegativoLabel")}: ${ext.formato_negativo}`);
      }
      if (ext?.estado_negativo) {
        lineas.push(`${t("fields.fotografia.estadoNegativoLabel")}: ${ext.estado_negativo}`);
      }
    }
    if (incluirDatosTecnicosArchivo && ext?.subtipo_fotografia === "DigitalFineArt") {
      if (ext?.formato_archivo_maestro) {
        lineas.push(`${t("fields.fotografia.formatoArchivoMaestroLabel")}: ${ext.formato_archivo_maestro}`);
      }
      if (ext?.espacio_color) lineas.push(`${t("fields.fotografia.espacioColorLabel")}: ${ext.espacio_color}`);
      if (ext?.condiciones_custodia_archivo) {
        lineas.push(
          `${t("fields.fotografia.condicionesCustodiaArchivoLabel")}: ${ext.condiciones_custodia_archivo}`,
        );
      }
    }
    if (ext?.subtipo_fotografia === "ProcesosHistoricos") {
      if (ext?.proceso_quimico_historicos) {
        lineas.push(`${t("fields.fotografia.procesoQuimicoLabel")}: ${ext.proceso_quimico_historicos}`);
      }
      if (ext?.preparacion_soporte) {
        lineas.push(`${t("fields.fotografia.preparacionSoporteLabel")}: ${ext.preparacion_soporte}`);
      }
      if (ext?.metales_sales) lineas.push(`${t("fields.fotografia.metalesSalesLabel")}: ${ext.metales_sales}`);
      if (ext?.pieza_unica_o_matriz) {
        lineas.push(
          `${t("fields.fotografia.piezaUnicaOMatrizLabel")}: ${tEs(`fields.fotografia.piezaUnicaOMatriz${ext.pieza_unica_o_matriz}` as TranslationKey)}`,
        );
      }
    }
    if (ext?.subtipo_fotografia === "Fotolibros") {
      if (ext?.estructura_objeto) {
        lineas.push(`${t("fields.fotografia.estructuraObjetoLabel")}: ${ext.estructura_objeto}`);
      }
      if (ext?.contenedor_estuche) {
        lineas.push(`${t("fields.fotografia.contenedorEstucheLabel")}: ${ext.contenedor_estuche}`);
      }
      if (Number(ext?.incluye_copia_coleccionista) === 1) {
        lineas.push(
          `${t("fields.fotografia.incluyeCopiaColeccionistaLabel")}${ext?.detalle_copia_coleccionista ? `: ${ext.detalle_copia_coleccionista}` : ""}`,
        );
      }
      if (ext?.creditos_editoriales) {
        lineas.push(`${t("fields.fotografia.creditosEditorialesLabel")}: ${ext.creditos_editoriales}`);
      }
      if (ext?.isbn) lineas.push(`${t("fields.fotografia.isbnLabel")}: ${ext.isbn}`);
      if (ext?.colofon) lineas.push(`${t("fields.fotografia.colofonLabel")}: ${ext.colofon}`);
    }
    if (ext?.subtipo_fotografia === "Sintografia") {
      if (ext?.motor_ia) lineas.push(`${t("fields.fotografia.motorIaLabel")}: ${ext.motor_ia}`);
      if (ext?.prompt_parametros) {
        lineas.push(`${t("fields.fotografia.promptParametrosLabel")}: ${ext.prompt_parametros}`);
      }
      if (ext?.flujo_generativo) {
        lineas.push(
          `${t("fields.fotografia.flujoGenerativoLabel")}: ${tEs(`fields.fotografia.flujoGenerativo${ext.flujo_generativo}` as TranslationKey)}`,
        );
      }
      if (ext?.intervencion_postproduccion) {
        lineas.push(
          `${t("fields.fotografia.intervencionPostproduccionLabel")}: ${ext.intervencion_postproduccion}`,
        );
      }
      if (ext?.soporte_salida) {
        lineas.push(
          `${t("fields.fotografia.soporteSalidaLabel")}: ${tEs(`fields.fotografia.soporteSalida${ext.soporte_salida}` as TranslationKey)}`,
        );
      }
      if (ext?.declaracion_derechos_ia) {
        lineas.push(`${t("fields.fotografia.declaracionDerechosIaLabel")}: ${ext.declaracion_derechos_ia}`);
      }
    }
  }
  if (incluirInfoComercial && !esRegistroPersonal && obra.regimen_ingreso) {
    lineas.push(
      `${t("obraForm.regimenIngresoLabel")}: ${tEs(`obraForm.regimenIngreso${obra.regimen_ingreso}` as TranslationKey)}`,
    );
  }
  // Los textos largos van al final, cada uno con su titulo, igual que en la ficha en pantalla.
  // Texto largo en el idioma del informe (una o dos versiones).
  const textosEnIdioma = (textoEs: string | null, textoEn: string | null): string[] => {
    const es_ = textoEs?.trim() ? textoEs : "";
    const en_ = textoEn?.trim() ? textoEn : "";
    if (idiomaTextos === "es") return es_ ? [es_] : [];
    if (idiomaTextos === "en") return en_ || es_ ? [en_ || es_] : [];
    if (es_ && en_) return [`(ES) ${es_}`, `(EN) ${en_}`];
    return es_ || en_ ? [es_ || en_] : [];
  };
  const textosStatement = textosEnIdioma(obra.statement, obra.statement_en);
  if (incluirInfoComercial && incluirStatement && textosStatement.length > 0) {
    lineas.push(MARCA_GRUPO + t("obraForm.statementLabel"), ...textosStatement.map((x) => MARCA_TEXTO + x));
  }
  if (incluirInfoComercial && !esRegistroPersonal && obra.historial_procedencia_exhibiciones) {
    lineas.push(
      MARCA_GRUPO + t("obraForm.historialProcedenciaExhibicionesLabel"),
      MARCA_TEXTO + obra.historial_procedencia_exhibiciones,
    );
  }
  const textosNotas = textosEnIdioma(obra.notas, obra.notas_en);
  if (incluirInfoComercial && incluirNotas && textosNotas.length > 0) {
    lineas.push(MARCA_GRUPO + t("obraForm.notasLabel"), ...textosNotas.map((x) => MARCA_TEXTO + x));
  }
  // Las etiquetas son para ordenar y buscar dentro del programa: no van en ningun informe.
  return limpiarGruposVacios(lineas);
}

// La ficha con firma de la galeria es la de galeria (representa a un artista distinto de quien firma como galeria): en registro personal solo se ofrece la ficha sin esa firma.
const MODELOS_CERTIFICADO_PERSONAL: FormatoCertificado[] = ["clasico", "simple", "fichaSinGaleria"];
const MODELOS_CERTIFICADO_GALERIA: FormatoCertificado[] = ["clasico", "simple", "ficha", "fichaSinGaleria"];

export function ObraDetail({
  obraId,
  onBack,
  volverALabel,
  irAEjemplares = false,
}: {
  obraId: number;
  onBack: () => void;
  /** Texto del boton de volver, cuando no corresponde el de por defecto ("Volver a obras") — por ejemplo, si se
   * llego desde Galeria de obras y "Volver" regresa ahi en vez de al listado. */
  volverALabel?: string;
  /** Abre la ficha directamente en el detalle de los ejemplares (se llego tocando la disponibilidad). */
  irAEjemplares?: boolean;
}) {
  const { context, personalArtista, galeriaPerfil } = useWorkspace();
  const { t, idioma } = useLanguage();
  const esRegistroPersonal = context?.workspace === "personal";

  const [obra, setObra] = useState<ObraRow | null>(null);
  const [ext, setExt] = useState<ObraExtRow | null>(null);
  const [menuMas, setMenuMas] = useState<{ x: number; y: number } | null>(null);
  const [ejemplares, setEjemplares] = useState<EjemplarRow[]>([]);
  const [ventas, setVentas] = useState<Record<number, VentaRow>>({});
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEscapeToDismiss(error, setError);
  const [editingEjemplarId, setEditingEjemplarId] = useState<number | null>(null);
  // La lista de series arranca mostrando las que no estan disponibles (ver
  // edicionesColapsadas/pruebasColapsadas en .ejemplares-list); el resto se
  // despliega con el boton de abajo. Las pruebas de autor tienen su propio
  // despliegue independiente, separado.
  const [mostrarTodasSeries, setMostrarTodasSeries] = useState(false);
  const [mostrarTodasPruebas, setMostrarTodasPruebas] = useState(false);
  const ejemplaresRef = useRef<HTMLDivElement>(null);
  // Al pedirlo se despliegan todas las copias y se baja hasta ellas (recien cuando la ficha ya se cargo y se dibujo).
  const [pedidoVerEjemplares, setPedidoVerEjemplares] = useState<"no" | "yaAbierta" | "alAbrir">(irAEjemplares ? "alAbrir" : "no");
  useEffect(() => {
    if (pedidoVerEjemplares === "no" || loading) return;
    setMostrarTodasSeries(true);
    // Recien abierta, la ficha todavia agrega la advertencia del archivo original, que se lleva la vista hacia arriba
    // (ver useAutoScrollToAlerts) y corta este desplazamiento: se espera a que aparezca.
    const espera = setTimeout(
      () => {
        // Salto directo: el desplazamiento animado a veces se cortaba a mitad de camino.
        ejemplaresRef.current?.scrollIntoView({ block: "start" });
        setPedidoVerEjemplares("no");
      },
      pedidoVerEjemplares === "alAbrir" ? 500 : 0,
    );
    return () => clearTimeout(espera);
  }, [pedidoVerEjemplares, loading]);
  const [editingObra, setEditingObra] = useState(false);
  const [ventaTarget, setVentaTarget] = useState<{ ejemplarId: number; existingVenta?: VentaExistente } | null>(null);
  const [fullImageUrl, setFullImageUrl] = useState<string | null>(null);
  const [loadingFullImage, setLoadingFullImage] = useState(false);
  const [menuImagenPos, setMenuImagenPos] = useState<{ x: number; y: number } | null>(null);
  const [exportarImagenAbierto, setExportarImagenAbierto] = useState(false);
  const [instagramAbierto, setInstagramAbierto] = useState(false);
  const instagramUsuario = useInstagramUsuario();
  const [enmarcadoAbierto, setEnmarcadoAbierto] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  useEscapeToDismiss(confirmingDelete, () => setConfirmingDelete(false));
  // Obra sin serie: copia nueva en blanco que quedo de mas porque otra copia volvio a estar ofrecible.
  const [copiaAEliminar, setCopiaAEliminar] = useState<{ id: number; numero: string } | null>(null);
  useEscapeToDismiss(copiaAEliminar, setCopiaAEliminar);
  const [copiaSobrante, setCopiaSobrante] = useState<{ id: number; numero: string; restaurada: string } | null>(null);
  useEscapeToDismiss(copiaSobrante, setCopiaSobrante);
  const [deleting, setDeleting] = useState(false);
  const [anulandoVenta, setAnulandoVenta] = useState(false);
  const [generandoFichaPdf, setGenerandoFichaPdf] = useState(false);
  const [fichaPdfMensaje, setFichaPdfMensaje] = useState<string | null>(null);
  const [agregarSeleccionAbierto, setAgregarSeleccionAbierto] = useState(false);
  useEscapeToDismiss(fichaPdfMensaje, setFichaPdfMensaje);
  const [informesMenuAbierto, setInformesMenuAbierto] = useState(false);
  const [informeSeleccionId, setInformeSeleccionId] = useState("completa");
  const [informeIdioma, setInformeIdioma] = useState<InformeIdioma>("es");
  const [informeIncluirLogo, setInformeIncluirLogo] = useState(true);
  const [informeIncluirFecha, setInformeIncluirFecha] = useState(true);
  const [informeIncluirNotas, setInformeIncluirNotas] = useState(true);
  const [informeIncluirStatement, setInformeIncluirStatement] = useState(true);
  const [informeFirma, setInformeFirma] = useState<FirmaEleccion>("ninguna");
  const [firmaBytesDisponibles, setFirmaBytesDisponibles] = useState<Uint8Array | null>(null);
  const [fichaPdfIncluirTodas, setFichaPdfIncluirTodas] = useState(true);
  const [fichaPdfSeleccionadas, setFichaPdfSeleccionadas] = useState<Set<number>>(new Set());
  const [ventaInformeTarget, setVentaInformeTarget] = useState<{ ejemplar: EjemplarRow; venta: VentaRow | undefined } | null>(
    null,
  );
  const [ventaInformeSeleccionId, setVentaInformeSeleccionId] = useState("presupuesto");
  const [ventaInformeIdioma, setVentaInformeIdioma] = useState<InformeIdioma>("es");
  const [ventaInformeIncluirLogo, setVentaInformeIncluirLogo] = useState(true);
  const [ventaInformeFirma, setVentaInformeFirma] = useState<FirmaEleccion>("ninguna");
  const [generandoVentaInforme, setGenerandoVentaInforme] = useState(false);
  const [ventaInformeMensaje, setVentaInformeMensaje] = useState<string | null>(null);
  useEscapeToDismiss(ventaInformeMensaje, setVentaInformeMensaje);
  // Pantalla del certificado de autenticidad (ver CertificadoEditor): tiene su propia ventana, aparte de "Informes".
  // Mientras se juntan los datos (imagen, firmas, logo) para abrir la pantalla del certificado.
  const [abriendoCertificado, setAbriendoCertificado] = useState(false);
  const [certificadoTarget, setCertificadoTarget] = useState<{
    ejemplar: EjemplarRow;
    venta: VentaRow | undefined;
    datos: DatosStudioCertificado;
  } | null>(null);
  // Donde quedo guardado el ultimo certificado de cada copia (mientras esta pantalla sigue
  // abierta): permite preguntar, al tocar "Certificado" de nuevo, si lo que se quiere es ver
  // ese PDF o armar uno nuevo, en vez de reabrir la pantalla del certificado en blanco y perder
  // de vista que ya se habia generado uno.
  const [certificadosGuardados, setCertificadosGuardados] = useState<Record<number, string>>({});
  const [confirmarCertificado, setConfirmarCertificado] = useState<{
    ejemplar: EjemplarRow;
    venta: VentaRow | undefined;
    path: string;
  } | null>(null);
  const [rofrPlazoAnios, setRofrPlazoAnios] = useState("3");
  const [rofrPlazoDias, setRofrPlazoDias] = useState("30");
  const [rofrCriterioPrecio, setRofrCriterioPrecio] = useState("");
  const objectUrlRef = useRef<string | null>(null);
  const fullImageUrlRef = useRef<string | null>(null);

  async function reload() {
    if (!context) return;
    setLoading(true);
    setError(null);
    setEjemplares([]);
    setExt(null);
    setMostrarTodasSeries(false);
    setMostrarTodasPruebas(false);
    try {
      const obraRows = await context.db.query<ObraRow>(
        `SELECT obra.id, obra.titulo, obra.categoria_obra, obra.estado, obra.es_seriada, obra.sin_limite,
                obra.ubicacion_fisica_actual, obra.en_lightroom, obra.conjunto, obra.miniatura_path, obra.imagen_alta_resolucion_path, obra.tags,
                obra.artista_id, artista.nombre_completo, obra.subtitulo, obra.codigo_inventario,
                obra.anio_periodo, obra.regimen_ingreso, obra.historial_procedencia_exhibiciones, obra.notas,
                obra.statement, obra.notas_en, obra.statement_en, obra.calificacion
         FROM obra JOIN artista ON artista.id = obra.artista_id
         WHERE obra.id = ?`,
        [obraId],
      );
      const obraRow = obraRows[0] ?? null;
      setObra(obraRow);

      if (obraRow?.miniatura_path) {
        try {
          const bytes = await context.fs.readFile(obraRow.miniatura_path);
          if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
          const url = bytesToObjectUrl(bytes);
          objectUrlRef.current = url;
          setThumbnailUrl(url);
        } catch {
          setThumbnailUrl(null);
        }
      } else {
        if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
        setThumbnailUrl(null);
      }

      if (obraRow) {
        if (obraRow.categoria_obra === "Fotografia") {
          const rows = await context.db.query<ObraExtRow>(
            `SELECT subtipo_fotografia, fecha_captura, lugar_captura, anio_edicion, software_edicion, tecnica,
                    dimensiones, escala_por_tamanos,
                    serie_proyecto, clasificacion_positivado, proceso_quimico_analogica,
                    viraje_conservacion, formato_negativo, estado_negativo, formato_archivo_maestro, espacio_color,
                    condiciones_custodia_archivo, proceso_quimico_historicos, preparacion_soporte, metales_sales,
                    pieza_unica_o_matriz, estructura_objeto, contenedor_estuche, incluye_copia_coleccionista,
                    detalle_copia_coleccionista, creditos_editoriales, isbn, colofon, camara, iso,
                    velocidad_obturador, diafragma, distancia_focal, motor_ia, prompt_parametros,
                    flujo_generativo, intervencion_postproduccion, soporte_salida, declaracion_derechos_ia
             FROM obra_fotografia WHERE obra_id = ?`,
            [obraId],
          );
          setExt(rows[0] ?? null);
        } else {
          const rows = await context.db.query<ObraExtRow>(
            `SELECT subtipo, tecnica_material, soporte, tecnica, dimensiones, peso, fecha_creacion,
                    materiales_mixtura, tipo_bastidor, imprimacion_base, profundidad_relieve, configuracion_panel,
                    estabilidad_capas, barniz_proteccion, sensibilidad_ambiental, estado_cantos,
                    matriz_material, matriz_estado, papel_marca, papel_gramaje, papel_caracteristicas, editor_publicador,
                    materiales_principales, acabado_patina, elementos_complementarios, apta_exterior, requisitos_instalacion,
                    fijacion_acabado, elementos_adicionales,
                    composicion_fibras, tintes_coloracion, estructura_tejido,
                    tipo_arcilla, metodo_conformado, tratamiento_superficie, tipo_coccion,
                    naturaleza_obra, componentes_entregados, plan_preservacion_digital, instrucciones_reinstalacion,
                    derechos_exhibicion, duracion_loop, especificaciones_video, audio_canales,
                    entorno_lenguaje, hardware_requerido, conectividad,
                    dimensiones_espaciales, condiciones_iluminacion, acondicionamiento_acustico, equipamiento_exhibicion
             FROM obra_detalle WHERE obra_id = ?`,
            [obraId],
          );
          setExt(rows[0] ?? null);
        }
      }

      if (obraRow) {
        // Obra sin serie: si ya no queda ninguna copia lista para vender (se vendió, se reservó…), se genera la siguiente.
        await asegurarCopiaOfrecible(context.db, obraId);
        const ejemplarRows = await context.db.query<EjemplarRow>(
          `SELECT id, tipo, indice, numero, estado, venta_id, fecha_impresion, tipo_impresion, soporte_impresion, tipo_tintas, taller_impresion, ubicacion_actual, dimensiones, tipo_enmarcado, tamano_final_enmarcado, ubicacion_firma, sello_seco_holograma, fecha_limite, fecha_salida, notas, precio_venta, moneda_venta,
                  coa_numero, coa_emisor, coa_fecha, valor_seguro, moneda_seguro, vidrio_proteccion_frontal, sistema_cuelgue,
                  coa_sistema_seguridad, informe_conservacion, dimensiones_soporte_completo, peso,
                  tipo_firma, clasificacion_prueba_especial, instrucciones_manipulacion,
                  adhesivos_montaje, inscripciones_anotaciones,
                  moneda_costos, costo_impresion, costo_enmarcado, costo_peana, costo_embalaje, costo_transporte, costo_seguro
           FROM ejemplar WHERE obra_id = ? ORDER BY tipo, indice`,
          [obraId],
        );
        setEjemplares(ejemplarRows);
      }

      const ventaRows = await context.db.query<VentaRow>(
        `SELECT id, tipo, cliente_id, comprador_nombre, comprador_email, comprador_telefono, fecha_venta, lugar_venta, valor_venta, moneda, aplica_comision, porcentaje_comision, monto_comision, numero_certificado, iva_porcentaje, iva_monto,
                precio_lista, motivo_descuento, tipo_cambio, retenciones_monto, aranceles_monto,
                costo_enmarcado, costo_peana, costo_embalaje, costo_transporte, costo_seguro,
                estado_pago, metodo_pago, fecha_cobro, estado_liquidacion,
                droit_suite_aplica, droit_suite_porcentaje, droit_suite_monto,
                direccion_entrega, ciudad_entrega, pais_entrega, confidencial, clausula_reventa, asesor_venta,
                modalidad_pago, frecuencia_cuotas, recargo_porcentaje
         FROM venta WHERE obra_id = ?`,
        [obraId],
      );
      const pagosPorVenta = await leerPagosDeObra(context.db, obraId);
      setVentas(Object.fromEntries(ventaRows.map((v) => [v.id, { ...v, pagos: pagosPorVenta[v.id] ?? [] }])));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setEditingObra(false);
    setEditingEjemplarId(null);
    setVentaTarget(null);
    setFullImageUrl(null);
    reload();
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      if (fullImageUrlRef.current) URL.revokeObjectURL(fullImageUrlRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context, obraId]);

  async function handleShowFullImage() {
    if (!context || !obra) return;
    const path = obra.imagen_alta_resolucion_path || obra.miniatura_path;
    if (!path) return;
    setLoadingFullImage(true);
    try {
      const bytes = await context.fs.readFile(path);
      if (fullImageUrlRef.current) URL.revokeObjectURL(fullImageUrlRef.current);
      const url = bytesToObjectUrl(bytes);
      fullImageUrlRef.current = url;
      setFullImageUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingFullImage(false);
    }
  }

  function handleAbrirMenuImagen(e: ReactMouseEvent) {
    e.preventDefault();
    setMenuImagenPos({ x: e.clientX, y: e.clientY });
  }

  function handleExportarImagenClick() {
    if (!obra?.ubicacion_fisica_actual) {
      setError(t("obraDetail.errorExportarSinArchivo"));
      return;
    }
    setError(null);
    setExportarImagenAbierto(true);
  }

  function handleInstagramClick() {
    if (!obra?.ubicacion_fisica_actual) {
      setError(t("obraDetail.errorExportarSinArchivo"));
      return;
    }
    setError(null);
    setInstagramAbierto(true);
  }

  async function handleRehacerImagenes() {
    if (!context || !obra) return;
    setError(null);
    setFichaPdfMensaje(null);
    const resultado = await rehacerImagenesDeObra(context, obra, { forzar: true });
    if (resultado === "rehecha") {
      await reload();
      setFichaPdfMensaje(t("obraDetail.imagenRehecha"));
    } else {
      setError(t(resultado === "sin_archivo" ? "obraDetail.errorRehacerSinArchivo" : "obraDetail.errorRehacer"));
    }
  }

  async function handleAbrirEnPhotoshopClick() {
    if (!context || !obra) return;
    setError(null);
    try {
      const abierta = await abrirObraEnPhotoshop(context.db, obra, t("obraDetail.elegirOriginalPhotoshop", { titulo: obra.titulo }));
      if (abierta) setObra((previa) => previa && { ...previa, ubicacion_fisica_actual: abierta });
    } catch {
      setError(t("obraDetail.errorAbrirPhotoshop"));
    }
  }

  // Mismo pedido que el boton "LrC" de FilePathField.tsx (en el formulario de
  // edicion), pero disponible tambien desde la vista de solo lectura (el
  // boton de acá al lado de "Editar obra" y el menú del click derecho sobre
  // la imagen): asi no hace falta entrar a "Editar" para mandar la foto a
  // Lightroom.
  async function handleAbrirEnLightroomDesdeVista() {
    if (!obra?.ubicacion_fisica_actual) {
      setError(t("obraDetail.errorAbrirLightroomSinArchivo"));
      return;
    }
    setError(null);
    try {
      await pedirAbrirEnLightroom(obra.ubicacion_fisica_actual);
    } catch {
      setError(t("filePathField.errorNoSePudoAbrir"));
    }
  }

  async function handleAbrirInformesMenu() {
    if (!obra) return;
    setInformeSeleccionId("completa");
    setFichaPdfIncluirTodas(true);
    setFichaPdfSeleccionadas(new Set());
    setInformeIdioma(idioma);
    setInformeIncluirLogo(true);
    setInformeIncluirFecha(true);
    setInformeFirma("ninguna");
    setFirmaBytesDisponibles(context ? await resolveFirmaBytes(context, personalArtista, galeriaPerfil) : null);
    setInformesMenuAbierto(true);
  }

  async function handleConfirmarInforme() {
    if (informeSeleccionId === "completa") {
      const incluidos = fichaPdfIncluirTodas ? ejemplares : ejemplares.filter((ej) => fichaPdfSeleccionadas.has(ej.id));
      setInformesMenuAbierto(false);
      await handleGenerarFichaPdf(incluidos);
      return;
    }
    setInformesMenuAbierto(false);
    await handleGenerarInformeSeries(
      informeSeleccionId as "disponibles" | "no_disponibles" | "primera_disponible" | "terceros",
    );
  }

  function formatearVentaTexto(ej: EjemplarRow): string | null {
    const venta = ej.venta_id ? ventas[ej.venta_id] : undefined;
    if (!venta) return null;
    return `${tInforme(
      "es",
      claveEstadoDeVenta(venta.tipo),
    )} — ${venta.comprador_nombre} (${formatFechaDDMMYYYY(venta.fecha_venta)})`;
  }

  async function handleGenerarInformeSeries(
    tipo: "disponibles" | "no_disponibles" | "primera_disponible" | "terceros",
  ) {
    if (!obra || !context) return;
    setGenerandoFichaPdf(true);
    setError(null);
    setFichaPdfMensaje(null);
    try {
      const filtradas =
        tipo === "disponibles"
          ? ejemplares.filter((ej) => ej.estado === "disponible")
          : tipo === "no_disponibles"
            ? ejemplares.filter((ej) => ej.estado !== "disponible")
            : ejemplares.filter((ej) => ej.estado === "disponible").slice(0, 1);

      const ejemplaresDetalle: ObraEjemplarDetalle[] = filtradas.map((ej) => ({
        numero: ej.numero,
        estado: ej.estado,
        fecha_impresion: ej.fecha_impresion,
        tipo_impresion: ej.tipo_impresion,
        soporte_impresion: ej.soporte_impresion,
        tipo_tintas: ej.tipo_tintas,
        taller_impresion: ej.taller_impresion,
        ubicacion_actual: ej.ubicacion_actual,
        dimensiones: medidaCopia(ej.dimensiones, obra.conjunto) || null,
        tipo_enmarcado: ej.tipo_enmarcado,
        tamano_final_enmarcado: ej.tamano_final_enmarcado,
        ubicacion_firma: ej.ubicacion_firma,
        sello_seco_holograma: ej.sello_seco_holograma,
        notas: ej.notas,
        coa_numero: ej.coa_numero,
        coa_emisor: ej.coa_emisor,
        coa_fecha: ej.coa_fecha,
        coa_sistema_seguridad: ej.coa_sistema_seguridad,
        valor_seguro: ej.valor_seguro,
        moneda_seguro: ej.moneda_seguro,
        vidrio_proteccion_frontal: ej.vidrio_proteccion_frontal,
        sistema_cuelgue: ej.sistema_cuelgue,
        informe_conservacion: ej.informe_conservacion,
        dimensiones_soporte_completo: ej.dimensiones_soporte_completo,
        peso: ej.peso,
        tipo_firma: ej.tipo_firma,
        clasificacion_prueba_especial: ej.clasificacion_prueba_especial,
        instrucciones_manipulacion: ej.instrucciones_manipulacion,
        adhesivos_montaje: ej.adhesivos_montaje,
        inscripciones_anotaciones: ej.inscripciones_anotaciones,
        ventaTexto: formatearVentaTexto(ej),
      }));

      const imagenResuelta = await resolveObraImagenParaPdf(context, obra);

      const logoBytes = await resolveMembreteLogoBytes(context, personalArtista, galeriaPerfil);
      const lineas = buildObraDescripcionLineas(obra, ext, esRegistroPersonal, (key, vars) => tInforme(informeIdioma, key, vars), {
        ...(tipo === "terceros" ? { incluirSoftwareEdicion: false, incluirDatosTecnicosArchivo: false } : {}),
        incluirNotas: informeIncluirNotas,
        incluirStatement: informeIncluirStatement,
        idiomaTextos: informeIdioma,
      });
      const mensajeSinSeries = t(
        tipo === "no_disponibles" ? "obraDetail.sinSeriesNoDisponibles" : "obraDetail.sinSeriesDisponibles",
      );

      const bytes = await buildObraSeriesDetalladoPdfBytes(
        obra.titulo,
        imagenResuelta?.bytes ?? null,
        lineas,
        ejemplaresDetalle,
        mensajeSinSeries,
        {
          idioma: informeIdioma,
          logoBytes,
          incluirLogo: informeIncluirLogo,
          firma: informeFirma,
          firmaBytes: firmaBytesDisponibles,
          localidad: resolveLocalidad(context, personalArtista, galeriaPerfil),
          incluirFecha: informeIncluirFecha,
        },
      );

      const sufijo =
        tipo === "disponibles"
          ? "_disponibles"
          : tipo === "no_disponibles"
            ? "_no_disponibles"
            : tipo === "terceros"
              ? "_terceros"
              : "_primera_disponible";
      const nombreArchivo = `series_${obra.titulo.replace(/[^a-zA-Z0-9]+/g, "_")}${sufijo}.pdf`;
      const guardado = await savePdfWithDialog(bytes, nombreArchivo);
      if (guardado) setFichaPdfMensaje(t("obraDetail.fichaPdfGenerada"));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setGenerandoFichaPdf(false);
    }
  }

  async function handleGenerarFichaPdf(ejemplaresIncluidos: EjemplarRow[]) {
    if (!obra || !context) return;
    setGenerandoFichaPdf(true);
    setError(null);
    setFichaPdfMensaje(null);
    try {
      // jsPDF/autotable son pesados: se cargan recien al generar el PDF, no
      // en el bundle principal de la app (mismo criterio que VentasReport).
      const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const marginLeft = 14;
      const logoBytes = await resolveMembreteLogoBytes(context, personalArtista, galeriaPerfil);
      const localidad = resolveLocalidad(context, personalArtista, galeriaPerfil);
      const startY = await drawPdfHeader(doc, obra.titulo, {
        marginLeft,
        logoBytes,
        incluirLogo: informeIncluirLogo,
        localidad,
        incluirFecha: informeIncluirFecha,
      });
      const imagenResuelta = await resolveObraImagenParaPdf(context, obra);
      const lineas = buildObraDescripcionLineas(obra, ext, esRegistroPersonal, (key, vars) => tInforme(informeIdioma, key, vars), {
        incluirNotas: informeIncluirNotas,
        incluirStatement: informeIncluirStatement,
        idiomaTextos: informeIdioma,
      });
      // Imagen centrada y datos a todo el ancho, agrupados con los titulos de la ficha en pantalla.
      const descripcionFinY = await dibujarObraEnPdf(doc, {
        imgBytes: imagenResuelta?.bytes ?? null,
        formato: imagenResuelta?.formato ?? null,
        lineas,
        marginLeft,
        startY,
      });

      const tableStartY = descripcionFinY + 6;

      autoTable(doc, {
        startY: tableStartY,
        styles: { font: "Inter" },
        headStyles: { fontStyle: "normal" },
        head: [
          [
            tInforme(informeIdioma, "ventasReport.colSerie"),
            tInforme(informeIdioma, "obraDetail.estadoLabel"),
            tInforme(informeIdioma, "obraDetail.fechaImpresion"),
            tInforme(informeIdioma, "obraDetail.soporteImpresion"),
            tInforme(informeIdioma, "obraDetail.tamanoEjemplarLabel"),
            tInforme(informeIdioma, "obraDetail.ventaReserva"),
          ],
        ],
        body: ejemplaresIncluidos.map((ej) => {
          const venta = ej.venta_id ? ventas[ej.venta_id] : undefined;
          const ventaTexto = venta
            ? `${tInforme(
                "es",
                claveEstadoDeVenta(venta.tipo),
              )} — ${venta.comprador_nombre} (${formatFechaDDMMYYYY(venta.fecha_venta)})`
            : "—";
          return [
            ej.numero,
            tInforme("es", `estado.${ej.estado}` as TranslationKey),
            ej.fecha_impresion ? formatFechaDDMMYYYY(ej.fecha_impresion) : "—",
            ej.soporte_impresion ?? "—",
            medidaCopia(ej.dimensiones, obra.conjunto) || "—",
            ventaTexto,
          ];
        }),
      });

      const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? tableStartY;
      await drawSignatureBlock(doc, finalY + 10, {
        idioma: informeIdioma,
        firma: informeFirma,
        firmaBytes: firmaBytesDisponibles,
        marginLeft,
      });

      const bytes = new Uint8Array(doc.output("arraybuffer"));
      const nombreArchivo = `ficha_${obra.titulo.replace(/[^a-zA-Z0-9]+/g, "_")}.pdf`;
      const guardado = await savePdfWithDialog(bytes, nombreArchivo);
      if (guardado) setFichaPdfMensaje(t("obraDetail.fichaPdfGenerada"));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setGenerandoFichaPdf(false);
    }
  }

  function presupuestoBloqueadoPara(estado: string): boolean {
    return ["vendida", "reservada", "donada", "obsequiada", "descartada", "coleccion_autor", "destruida"].includes(estado);
  }

  async function handleAbrirInformesVenta(ejemplar: EjemplarRow) {
    if (!context) return;
    const venta = ejemplar.venta_id ? ventas[ejemplar.venta_id] : undefined;
    setVentaInformeTarget({ ejemplar, venta });
    const defaultId = !presupuestoBloqueadoPara(ejemplar.estado)
      ? "presupuesto"
      : venta && esSinValorComercial(venta.tipo)
        ? "remito"
        : "comprobante";
    setVentaInformeSeleccionId(defaultId);
    setVentaInformeIdioma(idioma);
    setVentaInformeIncluirLogo(true);
    setVentaInformeFirma("ninguna");
    setRofrPlazoAnios("3");
    setRofrPlazoDias("30");
    setRofrCriterioPrecio("");
    setVentaInformeMensaje(null);
    setFirmaBytesDisponibles(await resolveFirmaBytes(context, personalArtista, galeriaPerfil));
  }

  // Lo que llama el boton "Certificado" de cada copia: si ya se guardo un certificado de esta
  // copia en lo que va de esta sesion, pregunta si se quiere ver ese PDF o armar uno nuevo, en
  // vez de reabrir la pantalla del certificado directamente y perder de vista el que ya existe.
  function handleCertificadoBotonClick(ejemplar: EjemplarRow, venta: VentaRow | undefined) {
    const path = certificadosGuardados[ejemplar.id];
    if (path) {
      setConfirmarCertificado({ ejemplar, venta, path });
      return;
    }
    handleAbrirCertificado(ejemplar, venta);
  }

  async function handleVerCertificadoGuardado(path: string, ejemplarId: number) {
    setConfirmarCertificado(null);
    try {
      await openLocalFile(path);
    } catch {
      // El archivo puede haberse movido o borrado desde que se guardo: se avisa y se olvida esa
      // ruta, para que la proxima vez vaya directo a armar uno nuevo en vez de volver a fallar.
      setError(t("certificado.errorNoSeEncontroGuardado"));
      setCertificadosGuardados((previo) => {
        const { [ejemplarId]: _quitado, ...resto } = previo;
        return resto;
      });
    }
  }

  function handleRehacerCertificado(ejemplar: EjemplarRow, venta: VentaRow | undefined) {
    setConfirmarCertificado(null);
    handleAbrirCertificado(ejemplar, venta);
  }

  // Junta todo lo que Studio ya sabe de esta obra, copia y venta, y abre la
  // pantalla del certificado con esos datos (que ahi salen en gris). Se abre
  // con el boton "Certificado" de cada copia (no hace falta que tenga una venta).
  async function handleAbrirCertificado(ejemplar: EjemplarRow, venta: VentaRow | undefined) {
    if (!obra || !context) return;
    setAbriendoCertificado(true);
    setError(null);
    try {
      const imagenResuelta = await resolveObraImagenParaPdf(context, obra);
      const artistaRows = await context.db.query<{ firma_path: string | null; lugar_residencia_trabajo: string | null }>(
        "SELECT firma_path, lugar_residencia_trabajo FROM artista WHERE id = ?",
        [obra.artista_id],
      );
      const artistaFirmaPath = artistaRows[0]?.firma_path ?? null;
      const subtipoLabel = ext?.subtipo_fotografia
        ? tInforme("es", `fields.fotografia.subtipo${ext.subtipo_fotografia}` as TranslationKey)
        : "";
      const fechaVenta = venta?.fecha_venta?.slice(0, 10) ?? "";
      const datos: DatosStudioCertificado = {
        sintografia: ext?.subtipo_fotografia === "Sintografia",
        imagen: imagenResuelta?.bytes ?? null,
        titulo: obra.titulo,
        artista: obra.nombre_completo,
        artistaReside: artistaRows[0]?.lugar_residencia_trabajo ?? "",
        anioPeriodo: obra.anio_periodo ?? "",
        anioCaptura: ext?.fecha_captura ? ext.fecha_captura.slice(0, 4) : "",
        anioEdicion: ext?.anio_edicion ?? "",
        copia: ejemplar.numero,
        cantidadPruebasAutor: ejemplares.filter((e) => e.tipo === "prueba_artista").length,
        medidas: medidaCopia(ejemplar.dimensiones, obra.conjunto),
        categoriaLabel: [tInforme("es", `categoria.${obra.categoria_obra}` as TranslationKey), subtipoLabel].filter(Boolean).join(" — "),
        subtipoLabel,
        tipoImpresion: ejemplar.tipo_impresion ?? "",
        soporteImpresion: ejemplar.soporte_impresion ?? "",
        serieProyecto: ext?.serie_proyecto ?? "",
        ubicacionFirma: ejemplar.ubicacion_firma ?? "",
        firmaPerfil: await resolveFirmaBytes(context, personalArtista, galeriaPerfil),
        logoPerfil: await resolveMembreteLogoBytes(context, personalArtista, galeriaPerfil),
        firmaArtistaObra: artistaFirmaPath ? await context.fs.readFile(artistaFirmaPath).catch(() => null) : null,
        galeriaNombre: galeriaPerfil?.nombre ?? "",
        galeriaTelefono: galeriaPerfil?.telefono ?? "",
        galeriaEmail: galeriaPerfil?.email ?? "",
        galeriaFirma: await resolveFirmaBytes(context, null, galeriaPerfil),
        lugar: venta?.lugar_venta ?? "",
        fecha: /^\d{4}-\d{2}-\d{2}$/.test(fechaVenta) ? fechaVenta : "",
      };
      setCertificadoTarget({ ejemplar, venta, datos });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setAbriendoCertificado(false);
    }
  }

  // Documento distinto de la ficha: la ficha describe toda la obra con todas
  // sus series; estos documentos son puntuales de una unica serie (y, salvo
  // el presupuesto, de una venta ya registrada).
  async function handleGenerarInformeVenta() {
    if (!obra || !context || !ventaInformeTarget) return;
    const { ejemplar, venta } = ventaInformeTarget;
    setGenerandoVentaInforme(true);
    setError(null);
    setVentaInformeMensaje(null);
    try {
      const logoBytes = await resolveMembreteLogoBytes(context, personalArtista, galeriaPerfil);
      const tr = (key: TranslationKey, vars?: Record<string, string | number>) => tInforme(ventaInformeIdioma, key, vars);
      const brandOpts = {
        idioma: ventaInformeIdioma,
        logoBytes,
        incluirLogo: ventaInformeIncluirLogo,
        firma: ventaInformeFirma,
        firmaBytes: firmaBytesDisponibles,
      };
      const base = `${obra.titulo.replace(/[^a-zA-Z0-9]+/g, "_")}_${ejemplar.numero.replace(/[^a-zA-Z0-9]+/g, "_")}`;

      const descripcionAgrupada = buildObraDescripcionLineas(obra, ext, esRegistroPersonal, tr, {
        incluirSoftwareEdicion: false,
        incluirInfoComercial: false,
        idiomaTextos: ventaInformeIdioma,
        // El comprobante de venta es el unico documento que se recorta a
        // los datos basicos de identificacion: sin fechas/detalle tecnico
        // de produccion.
        ...(ventaInformeSeleccionId === "comprobante"
          ? { incluirDetalleTecnico: false, incluirDatosTecnicosArchivo: false, incluirDimensionesObra: false }
          : {}),
      });

      const obraDatos = {
        titulo: obra.titulo,
        autor: obra.nombre_completo,
        codigoInventario: obra.codigo_inventario ?? "",
        informeConservacion: ejemplar.informe_conservacion ?? "",
        // Texto corrido para comprobante, remito y contrato; el presupuesto usa la version agrupada.
        descripcionLineas: aplanarLineas(descripcionAgrupada),
        descripcionAgrupada,
        serie: {
          numero: ejemplar.numero,
          precioVenta: ejemplar.precio_venta,
          monedaVenta: ejemplar.moneda_venta ?? "ARS",
          fechaImpresion: ejemplar.fecha_impresion ?? "",
          tipoImpresion: ejemplar.tipo_impresion ?? "",
          soporteImpresion: ejemplar.soporte_impresion ?? "",
          tallerImpresion: ejemplar.taller_impresion ?? "",
          cantidadPruebasAutor: ejemplares.filter((e) => e.tipo === "prueba_artista").length,
          dimensiones: medidaCopia(ejemplar.dimensiones, obra.conjunto),
          tipoEnmarcado: ejemplar.tipo_enmarcado ?? "",
          tamanoFinalEnmarcado: ejemplar.tamano_final_enmarcado ?? "",
          notas: ejemplar.notas ?? "",
        },
      };

      let bytes: Uint8Array;
      let nombreArchivo: string;

      if (ventaInformeSeleccionId === "presupuesto") {
        const imagenResuelta = await resolveObraImagenParaPdf(context, obra);
        bytes = await buildPresupuestoPdfBytes(obraDatos, imagenResuelta?.bytes ?? null, brandOpts);
        nombreArchivo = `presupuesto_${base}.pdf`;
      } else if (venta) {
        const ventaDatos = {
          tipo: venta.tipo,
          fechaVenta: venta.fecha_venta,
          lugarVenta: venta.lugar_venta ?? "",
          valorVenta: venta.valor_venta,
          moneda: venta.moneda,
          precioLista: venta.precio_lista,
          motivoDescuento: venta.motivo_descuento ?? "",
          tipoCambio: venta.tipo_cambio,
          metodoPago: venta.metodo_pago ?? "",
          estadoPago: venta.estado_pago ?? "",
          fechaCobro: venta.fecha_cobro ?? "",
          modalidadPago: venta.modalidad_pago,
          recargoPorcentaje: venta.recargo_porcentaje,
          pagos: venta.pagos,
          numeroCertificado: venta.numero_certificado,
          ivaPorcentaje: venta.iva_porcentaje,
          ivaMonto: venta.iva_monto,
          retencionesMonto: venta.retenciones_monto,
          arancelesMonto: venta.aranceles_monto,
          costoEnmarcado: ejemplar.costo_enmarcado ?? venta.costo_enmarcado,
          costoPeana: ejemplar.costo_peana ?? venta.costo_peana,
          costoEmbalaje: ejemplar.costo_embalaje ?? venta.costo_embalaje,
          costoTransporte: ejemplar.costo_transporte ?? venta.costo_transporte,
          costoSeguro: ejemplar.costo_seguro ?? venta.costo_seguro,
          direccionEntrega: venta.direccion_entrega ?? "",
          ciudadEntrega: venta.ciudad_entrega ?? "",
          paisEntrega: venta.pais_entrega ?? "",
          confidencial: Number(venta.confidencial) === 1,
          clausulaReventa: venta.clausula_reventa ?? "",
        };

        let compradorDomicilio = "";
        let compradorCuit = "";
        if (venta.cliente_id) {
          const rows = await context.db.query<{ domicilio: string | null; cuit: string | null }>(
            "SELECT domicilio, cuit FROM cliente WHERE id = ?",
            [venta.cliente_id],
          );
          compradorDomicilio = rows[0]?.domicilio ?? "";
          compradorCuit = rows[0]?.cuit ?? "";
        }
        const compradorDatos = {
          nombre: venta.comprador_nombre,
          email: venta.comprador_email ?? "",
          telefono: venta.comprador_telefono ?? "",
          domicilio: compradorDomicilio,
          cuit: compradorCuit,
        };

        if (ventaInformeSeleccionId === "comprobante") {
          const imagenResuelta = await resolveObraImagenParaPdf(context, obra);
          bytes = await buildComprobanteVentaPdfBytes(obraDatos, ventaDatos, compradorDatos, imagenResuelta?.bytes ?? null, brandOpts);
          nombreArchivo = `comprobante_${base}.pdf`;
        } else if (ventaInformeSeleccionId === "remito") {
          bytes = await buildRemitoPdfBytes(obraDatos, ventaDatos, compradorDatos, brandOpts);
          nombreArchivo = `remito_${base}.pdf`;
        } else {
          const esRofr = ventaInformeSeleccionId === "contratoRofr";
          const vendedorDatos = {
            nombre: esRegistroPersonal ? personalArtista?.nombreCompleto ?? "" : galeriaPerfil?.nombre ?? "",
            cuit: (esRegistroPersonal ? personalArtista?.cuit : galeriaPerfil?.cuit) ?? "",
            domicilio: (esRegistroPersonal ? personalArtista?.direccion : galeriaPerfil?.direccion) ?? "",
          };
          bytes = await buildContratoPdfBytes(
            obraDatos,
            ventaDatos,
            compradorDatos,
            vendedorDatos,
            esRofr ? "rofr" : "estandar",
            esRofr
              ? {
                  plazoAnios: parseInt(rofrPlazoAnios, 10) || 3,
                  plazoDias: parseInt(rofrPlazoDias, 10) || 30,
                  criterioPrecio: rofrCriterioPrecio,
                }
              : null,
            { logoBytes, incluirLogo: ventaInformeIncluirLogo, firma: ventaInformeFirma, firmaBytes: firmaBytesDisponibles },
          );
          nombreArchivo = `contrato_${esRofr ? "rofr_" : ""}${base}.pdf`;
        }
      } else {
        return;
      }

      const guardado = await savePdfWithDialog(bytes, nombreArchivo);
      if (guardado) setVentaInformeMensaje(t("ventaForm.informeGenerado"));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setGenerandoVentaInforme(false);
    }
  }

  async function handleSaveEjemplar(
    ejemplarId: number,
    fields: {
      estado: string;
      fechaImpresion: string;
      tipoImpresion: string;
      soporteImpresion: string;
      tipoTintas: string;
      tallerImpresion: string;
      ubicacionActual: string;
      dimensiones: string;
      tipoEnmarcado: string;
      tamanoFinalEnmarcado: string;
      ubicacionFirma: string;
      selloSecoHolograma: string;
      fechaLimite: string;
      fechaSalida: string;
      notas: string;
      precioVenta: string;
      monedaVenta: string;
      coaNumero: string;
      coaEmisor: string;
      coaFecha: string;
      valorSeguro: string;
      monedaSeguro: string;
      vidrioProteccionFrontal: string;
      sistemaCuelgue: string;
      coaSistemaSeguridad: string;
      informeConservacion: string;
      dimensionesSoporteCompleto: string;
      peso: string;
      tipoFirma: string;
      clasificacionPruebaEspecial: string;
      instruccionesManipulacion: string;
      adhesivosMontaje: string;
      inscripcionesAnotaciones: string;
      costos: CostosCopia;
    },
  ) {
    if (!context) return;
    await context.db.transaction(async (tx) => {
      await tx.execute(
        `UPDATE ejemplar SET
           estado = ?, fecha_impresion = ?, tipo_impresion = ?, soporte_impresion = ?, tipo_tintas = ?,
           taller_impresion = ?, ubicacion_actual = ?, dimensiones = ?, tipo_enmarcado = ?,
           tamano_final_enmarcado = ?, ubicacion_firma = ?, sello_seco_holograma = ?, fecha_limite = ?, fecha_salida = ?, notas = ?,
           precio_venta = ?, moneda_venta = ?, coa_numero = ?, coa_emisor = ?, coa_fecha = ?, valor_seguro = ?,
           moneda_seguro = ?, vidrio_proteccion_frontal = ?, sistema_cuelgue = ?, coa_sistema_seguridad = ?,
           informe_conservacion = ?, dimensiones_soporte_completo = ?, peso = ?, tipo_firma = ?,
           clasificacion_prueba_especial = ?, instrucciones_manipulacion = ?, adhesivos_montaje = ?,
           inscripciones_anotaciones = ?,
           moneda_costos = ?, costo_impresion = ?, costo_enmarcado = ?, costo_peana = ?, costo_embalaje = ?,
           costo_transporte = ?, costo_seguro = ?
         WHERE id = ?`,
        [
          fields.estado,
          fields.fechaImpresion || null,
          fields.tipoImpresion || null,
          fields.soporteImpresion || null,
          fields.tipoTintas || null,
          fields.tallerImpresion || null,
          fields.ubicacionActual || null,
          fields.dimensiones || null,
          fields.tipoEnmarcado || null,
          fields.tamanoFinalEnmarcado || null,
          fields.ubicacionFirma || null,
          fields.selloSecoHolograma || null,
          fields.estado === "exhibicion" || fields.estado === "consignacion" ? fields.fechaLimite || null : null,
          esTipoSalida(fields.estado) ? fields.fechaSalida || null : null,
          fields.notas || null,
          fields.precioVenta ? parseFloat(fields.precioVenta) : null,
          fields.precioVenta ? fields.monedaVenta : null,
          fields.coaNumero || null,
          fields.coaEmisor || null,
          fields.coaFecha || null,
          fields.valorSeguro ? parseFloat(fields.valorSeguro) : null,
          fields.valorSeguro ? fields.monedaSeguro : null,
          fields.vidrioProteccionFrontal || null,
          fields.sistemaCuelgue || null,
          fields.coaSistemaSeguridad || null,
          fields.informeConservacion || null,
          fields.dimensionesSoporteCompleto || null,
          fields.peso || null,
          fields.tipoFirma || null,
          fields.clasificacionPruebaEspecial || null,
          fields.instruccionesManipulacion || null,
          fields.adhesivosMontaje || null,
          fields.inscripcionesAnotaciones || null,
          ...costosCopiaParaGuardar(fields.costos),
          ejemplarId,
        ],
      );
      // Una obra unica es, por dentro, una serie de un solo ejemplar —
      // mantenemos obra.estado reflejando ese unico ejemplar para que el
      // resto de las pantallas (listado, etc.) lo sigan leyendo sin tener
      // que consultar ejemplares para obras unicas.
      if (obra && Number(obra.es_seriada) !== 1 && Number(obra.sin_limite) !== 1) {
        await tx.execute(`UPDATE obra SET estado = ? WHERE id = ?`, [fields.estado, obraId]);
      }
    });
    setEditingEjemplarId(null);
    const estadoPrevio = ejemplares.find((ej) => ej.id === ejemplarId)?.estado;
    if (estadoPrevio && !ESTADOS_OFRECIBLES.has(estadoPrevio)) await revisarCopiaSobrante(ejemplarId);
    await reload();
  }

  async function handleSaveObra(fields: {
    conjunto: Conjunto | null;
    titulo: string;
    subtitulo: string;
    codigoInventario: string;
    anioPeriodo: string;
    regimenIngreso: string;
    historialProcedenciaExhibiciones: string;
    notas: string;
    statement: string;
    notasEn: string;
    statementEn: string;
    ubicacion: string;
    enLightroom: EnLightroom;
    tags: string[];
    categoria: CategoriaObra;
    ext: ObraExtRow;
    esSeriada: boolean;
    sinLimite: boolean;
    cantidadTotalEdiciones: number;
    cantidadPruebaArtista: number;
    imageFile: File | null;
    removeImage: boolean;
    artistaId: number;
    calificacion: number;
  }) {
    if (!context || !obra) return;
    const eraSeriada = Number(obra.es_seriada) === 1;
    const eraSinLimite = Number(obra.sin_limite) === 1;
    // Pasar una obra sin serie a única o a seriada reduce sus copias a una sola, con el mismo criterio que
    // convertir entre única y seriada (evaluarDeshacerSerie): solo si como mucho una copia tiene historial propio.
    const cambiaSeriada = eraSeriada !== fields.esSeriada || (eraSinLimite && !fields.sinLimite && !fields.esSeriada);
    const cambiaCategoria = obra.categoria_obra !== fields.categoria;

    // Serie -> sin serie: solo cuentan las copias de la edicion (las pruebas de autor se conservan).
    const aSinSerieDesdeSeriada = eraSeriada && fields.sinLimite && !fields.esSeriada;
    const listaDeshacer = aSinSerieDesdeSeriada ? ejemplares.filter((ej) => ej.tipo === "edicion") : ejemplares;
    const resultadoDeshacer = evaluarDeshacerSerie(
      listaDeshacer.map((ej) => ({ estado: ej.estado, tieneDatosCargados: tieneDatosCargados(ej) })),
    );
    // El mismo chequeo aplica en las dos direcciones: tanto para deshacer
    // una serie (volverla pieza unica) como para convertir una pieza unica
    // en serie hay que reducir los ejemplares existentes a uno solo, y no
    // es seguro hacerlo si mas de uno tiene un estado o datos propios
    // cargados (por ejemplo, por un estado inconsistente de datos previo a
    // este cambio en una obra que nunca deberia haber tenido mas de un
    // ejemplar).
    if (cambiaSeriada && !resultadoDeshacer.permitido) {
      throw new Error(
        fields.esSeriada
          ? describirNoSePuedeConvertirASeriada(ejemplares, resultadoDeshacer.indicesBloqueantes, t, idioma)
          : describirNoSePuedeDeshacerSerie(listaDeshacer, resultadoDeshacer.indicesBloqueantes, t, idioma),
      );
    }

    const cantidadEdicionesActual = ejemplares.filter((ej) => ej.tipo === "edicion").length;
    const reduceEdiciones =
      !cambiaSeriada && eraSeriada && fields.esSeriada && fields.cantidadTotalEdiciones < cantidadEdicionesActual;
    const resultadoReducir = reduceEdiciones
      ? evaluarReducirSerie(
          ejemplares.map((ej) => ({
            tipo: ej.tipo as "edicion" | "prueba_artista",
            indice: ej.indice,
            estado: ej.estado,
            tieneDatosCargados: tieneDatosCargados(ej),
          })),
          fields.cantidadTotalEdiciones,
        )
      : null;
    if (resultadoReducir && !resultadoReducir.permitido) {
      throw new Error(describirNoSePuedeReducirSerie(ejemplares, resultadoReducir.indicesBloqueantes, t, idioma));
    }

    const cantidadPruebasArtistaActual = ejemplares.filter((ej) => ej.tipo === "prueba_artista").length;
    const mantieneSinLimite = eraSinLimite && fields.sinLimite && !fields.esSeriada;
    const mantieneUnica = !eraSeriada && !eraSinLimite && !fields.esSeriada && !fields.sinLimite;
    // Se pueden agregar y quitar pruebas de autor cuando la obra no cambia de modalidad.
    const gestionaPruebas = (eraSeriada && fields.esSeriada) || mantieneSinLimite || mantieneUnica;
    // Al pasar de seriada a sin serie tambien se puede cambiar la cantidad de pruebas de autor en el mismo guardado.
    const reducePruebasAutor =
      ((!cambiaSeriada && gestionaPruebas) || aSinSerieDesdeSeriada) &&
      fields.cantidadPruebaArtista < cantidadPruebasArtistaActual;
    const aumentaPruebasAutor =
      !cambiaSeriada && gestionaPruebas && fields.cantidadPruebaArtista > cantidadPruebasArtistaActual;
    const resultadoReducirPruebas = reducePruebasAutor
      ? evaluarReducirSerie(
          ejemplares.map((ej) => ({
            tipo: ej.tipo as "edicion" | "prueba_artista",
            indice: ej.indice,
            estado: ej.estado,
            tieneDatosCargados: tieneDatosCargados(ej),
          })),
          cantidadEdicionesActual,
          fields.cantidadPruebaArtista,
        )
      : null;
    if (resultadoReducirPruebas && !resultadoReducirPruebas.permitido) {
      throw new Error(
        describirNoSePuedeReducirPruebasAutor(ejemplares, resultadoReducirPruebas.indicesBloqueantes, t, idioma),
      );
    }

    await context.db.transaction(async (tx) => {
      await tx.execute(
        `UPDATE obra SET
           titulo = ?, categoria_obra = ?, ubicacion_fisica_actual = ?, tags = ?, es_seriada = ?, sin_limite = ?, artista_id = ?,
           subtitulo = ?, codigo_inventario = ?, anio_periodo = ?, regimen_ingreso = ?,
           historial_procedencia_exhibiciones = ?, notas = ?, statement = ?, notas_en = ?, statement_en = ?, calificacion = ?, en_lightroom = ?, conjunto = ?
         WHERE id = ?`,
        [
          fields.titulo,
          fields.categoria,
          fields.ubicacion || null,
          formatTags(fields.tags) || null,
          fields.esSeriada ? 1 : 0,
          fields.sinLimite && !fields.esSeriada ? 1 : 0,
          esRegistroPersonal ? obra.artista_id : fields.artistaId,
          fields.subtitulo || null,
          fields.codigoInventario || null,
          fields.anioPeriodo || null,
          fields.regimenIngreso || null,
          fields.historialProcedenciaExhibiciones || null,
          fields.notas || null,
          fields.statement || null,
          fields.notasEn || null,
          fields.statementEn || null,
          fields.calificacion,
          fields.enLightroom || null,
          guardarConjunto(fields.conjunto),
          obraId,
        ],
      );

      for (const tag of fields.tags) {
        await tx.execute("INSERT OR IGNORE INTO etiqueta (nombre) VALUES (?)", [tag]);
      }

      // Obra única que pasa a sin serie: su copia pasa a numerarse "1" (sin total) y desde ahora se genera una nueva
      // cada vez que se vende.
      if (!eraSinLimite && !eraSeriada && fields.sinLimite && !fields.esSeriada) {
        await tx.execute(
          "UPDATE ejemplar SET numero = CAST(indice AS TEXT), total_ediciones = indice WHERE obra_id = ? AND tipo = 'edicion'",
          [obraId],
        );
        await tx.execute(`INSERT INTO historial_evento (obra_id, tipo, descripcion) VALUES (?, 'edicion', ?)`, [
          obraId,
          "Obra convertida a sin serie (venta sin límite)",
        ]);
      }

      if (cambiaSeriada) {
        if (fields.esSeriada) {
          // El ejemplar unico que ya existia pasa a ser la edicion 1/N de la
          // serie sin tocar su estado ni los datos que ya tenia cargados
          // (notas, fecha de impresion, venta asociada, etc.) — solo se
          // agregan de cero los ejemplares nuevos que hacen falta. Se usa
          // indiceAConservar (ya validado arriba con evaluarDeshacerSerie)
          // en vez de asumir directamente ejemplares[0]: por las dudas de
          // que hubiera mas de un ejemplar asociado a esta obra (nunca
          // deberia pasar en una no seriada, pero un estado inconsistente
          // de datos previo a este cambio podria haberlo dejado asi), es el
          // que efectivamente corresponde conservar.
          const idAConservar =
            resultadoDeshacer.permitido && resultadoDeshacer.indiceAConservar !== null
              ? ejemplares[resultadoDeshacer.indiceAConservar].id
              : ejemplares[0].id;
          const [primero, ...resto] = generarEjemplares(fields.cantidadTotalEdiciones, fields.cantidadPruebaArtista);
          // Cualquier otro ejemplar de mas (ver comentario arriba) se borra
          // antes de insertar los nuevos, para no chocar contra la
          // restriccion unica de (obra_id, tipo, indice) de la tabla.
          await tx.execute(`DELETE FROM ejemplar WHERE obra_id = ? AND id != ?`, [obraId, idAConservar]);
          await tx.execute(`UPDATE ejemplar SET tipo = ?, indice = ?, total_ediciones = ?, numero = ? WHERE id = ?`, [
            primero.tipo,
            primero.indice,
            primero.totalEdiciones,
            primero.numero,
            idAConservar,
          ]);
          for (const ejemplar of resto) {
            await tx.execute(
              `INSERT INTO ejemplar (obra_id, tipo, indice, total_ediciones, numero) VALUES (?, ?, ?, ?, ?)`,
              [obraId, ejemplar.tipo, ejemplar.indice, ejemplar.totalEdiciones, ejemplar.numero],
            );
          }
        } else if (aSinSerieDesdeSeriada) {
          // Serie -> sin serie: se conserva una sola copia (la que tenga historial, si la hay) numerada "1", se
          // eliminan las demas copias en blanco y las pruebas de autor se mantienen (PA 1, PA 2…).
          const idAConservar =
            resultadoDeshacer.permitido && resultadoDeshacer.indiceAConservar !== null
              ? listaDeshacer[resultadoDeshacer.indiceAConservar].id
              : -1;
          await tx.execute(`DELETE FROM ejemplar WHERE obra_id = ? AND tipo = 'edicion' AND id != ?`, [
            obraId,
            idAConservar,
          ]);
          if (idAConservar !== -1) {
            await tx.execute(`UPDATE ejemplar SET indice = 1, total_ediciones = 1, numero = '1' WHERE id = ?`, [
              idAConservar,
            ]);
          } else {
            await tx.execute(
              `INSERT INTO ejemplar (obra_id, tipo, indice, total_ediciones, numero) VALUES (?, 'edicion', 1, 1, '1')`,
              [obraId],
            );
          }
          // Pruebas de autor: se aplica la cantidad pedida (se quitan las de indice mayor o se agregan nuevas) y
          // todas quedan numeradas "PA 1", "PA 2"…
          const nuevaCantidadPA = fields.cantidadPruebaArtista;
          await tx.execute(
            `DELETE FROM ejemplar WHERE obra_id = ? AND tipo = 'prueba_artista' AND indice > ?`,
            [obraId, nuevaCantidadPA],
          );
          for (let i = cantidadPruebasArtistaActual + 1; i <= nuevaCantidadPA; i++) {
            await tx.execute(
              `INSERT INTO ejemplar (obra_id, tipo, indice, total_ediciones, numero) VALUES (?, 'prueba_artista', ?, ?, ?)`,
              [obraId, i, nuevaCantidadPA, `PA ${i}`],
            );
          }
          await tx.execute(
            `UPDATE ejemplar SET numero = 'PA ' || indice, total_ediciones = ? WHERE obra_id = ? AND tipo = 'prueba_artista'`,
            [nuevaCantidadPA, obraId],
          );
        } else {
          const unico = generarEjemplarUnico();
          const idAConservar =
            resultadoDeshacer.permitido && resultadoDeshacer.indiceAConservar !== null
              ? ejemplares[resultadoDeshacer.indiceAConservar].id
              : null;
          if (idAConservar !== null) {
            // Se conserva tal cual la unica copia con historial propio
            // (estado, notas, venta asociada, etc.) — solo se le borran las
            // demas copias en blanco y se la renombra a pieza unica 1/1.
            await tx.execute(`DELETE FROM ejemplar WHERE obra_id = ? AND id != ?`, [obraId, idAConservar]);
            await tx.execute(
              `UPDATE ejemplar SET tipo = ?, indice = ?, total_ediciones = ?, numero = ? WHERE id = ?`,
              [unico.tipo, unico.indice, unico.totalEdiciones, unico.numero, idAConservar],
            );
          } else {
            await tx.execute(`DELETE FROM ejemplar WHERE obra_id = ?`, [obraId]);
            await tx.execute(
              `INSERT INTO ejemplar (obra_id, tipo, indice, total_ediciones, numero) VALUES (?, ?, ?, ?, ?)`,
              [obraId, unico.tipo, unico.indice, unico.totalEdiciones, unico.numero],
            );
          }
        }
        await tx.execute(`INSERT INTO historial_evento (obra_id, tipo, descripcion) VALUES (?, 'edicion', ?)`, [
          obraId,
          fields.esSeriada
            ? `Obra convertida a seriada (${fields.cantidadTotalEdiciones} ediciones)`
            : aSinSerieDesdeSeriada
              ? "Obra convertida de seriada a sin serie (venta sin límite)"
              : "Obra convertida a pieza única",
        ]);
      } else {
        if (reduceEdiciones) {
          // Se borran las ediciones sobrantes (las de mayor indice) y se
          // renumera el "numero" (i/N) de las que quedan para reflejar el
          // nuevo total. Las pruebas de artista se manejan aparte, abajo.
          const nuevaCantidad = fields.cantidadTotalEdiciones;
          for (const ej of ejemplares) {
            if (ej.tipo === "edicion" && ej.indice > nuevaCantidad) {
              await tx.execute(`DELETE FROM ejemplar WHERE id = ?`, [ej.id]);
            }
          }
          await tx.execute(`UPDATE ejemplar SET total_ediciones = ? WHERE obra_id = ?`, [nuevaCantidad, obraId]);
          for (const ej of ejemplares) {
            if (ej.tipo === "edicion" && ej.indice <= nuevaCantidad) {
              await tx.execute(`UPDATE ejemplar SET numero = ? WHERE id = ?`, [
                formatearNumeroEjemplar(ej.indice, nuevaCantidad),
                ej.id,
              ]);
            }
          }
          await tx.execute(`INSERT INTO historial_evento (obra_id, tipo, descripcion) VALUES (?, 'edicion', ?)`, [
            obraId,
            `Cantidad de ediciones de la serie reducida de ${cantidadEdicionesActual} a ${nuevaCantidad}`,
          ]);
        }
        if (aumentaPruebasAutor) {
          // Se agregan pruebas de autor nuevas (en blanco) y se renumera el total en las que ya existian.
          // Obra sin serie: "PA 1", "PA 2"… (sin total); el resto: "PA i/N".
          const nuevoTotal = fields.cantidadPruebaArtista;
          for (let i = cantidadPruebasArtistaActual + 1; i <= nuevoTotal; i++) {
            await tx.execute(
              `INSERT INTO ejemplar (obra_id, tipo, indice, total_ediciones, numero) VALUES (?, 'prueba_artista', ?, ?, ?)`,
              [obraId, i, nuevoTotal, mantieneSinLimite ? `PA ${i}` : formatearNumeroPruebaArtista(i, nuevoTotal)],
            );
          }
          for (const ej of ejemplares) {
            if (ej.tipo === "prueba_artista") {
              await tx.execute(`UPDATE ejemplar SET total_ediciones = ?, numero = ? WHERE id = ?`, [
                nuevoTotal,
                mantieneSinLimite ? `PA ${ej.indice}` : formatearNumeroPruebaArtista(ej.indice, nuevoTotal),
                ej.id,
              ]);
            }
          }
          await tx.execute(`INSERT INTO historial_evento (obra_id, tipo, descripcion) VALUES (?, 'edicion', ?)`, [
            obraId,
            `Pruebas de autor aumentadas de ${cantidadPruebasArtistaActual} a ${fields.cantidadPruebaArtista}`,
          ]);
        }
        if (reducePruebasAutor) {
          // Mismo criterio que reduceEdiciones, pero sobre las pruebas de
          // artista: se borran las de indice mayor a la nueva cantidad y se
          // renumera el "numero" (PA i/N) de las que quedan.
          const nuevaCantidadPruebas = fields.cantidadPruebaArtista;
          for (const ej of ejemplares) {
            if (ej.tipo === "prueba_artista" && ej.indice > nuevaCantidadPruebas) {
              await tx.execute(`DELETE FROM ejemplar WHERE id = ?`, [ej.id]);
            }
          }
          for (const ej of ejemplares) {
            if (ej.tipo === "prueba_artista" && ej.indice <= nuevaCantidadPruebas) {
              await tx.execute(`UPDATE ejemplar SET numero = ? WHERE id = ?`, [
                mantieneSinLimite ? `PA ${ej.indice}` : formatearNumeroPruebaArtista(ej.indice, nuevaCantidadPruebas),
                ej.id,
              ]);
            }
          }
          await tx.execute(`INSERT INTO historial_evento (obra_id, tipo, descripcion) VALUES (?, 'edicion', ?)`, [
            obraId,
            `Cantidad de pruebas de autor reducida de ${cantidadPruebasArtistaActual} a ${nuevaCantidadPruebas}`,
          ]);
        }
      }

      if (cambiaCategoria) {
        await tx.execute(`DELETE FROM obra_fotografia WHERE obra_id = ?`, [obraId]);
        await tx.execute(`DELETE FROM obra_detalle WHERE obra_id = ?`, [obraId]);
      }

      if (fields.categoria === "Fotografia") {
        const upsert = cambiaCategoria
          ? `INSERT INTO obra_fotografia (
               obra_id, subtipo_fotografia, fecha_captura, anio_toma, anio_edicion, software_edicion,
               tecnica, dimensiones, escala_por_tamanos, serie_proyecto, clasificacion_positivado, proceso_quimico_analogica,
               viraje_conservacion, formato_negativo, estado_negativo, formato_archivo_maestro, espacio_color,
               condiciones_custodia_archivo, proceso_quimico_historicos, preparacion_soporte, metales_sales,
               pieza_unica_o_matriz, estructura_objeto, contenedor_estuche, incluye_copia_coleccionista,
               detalle_copia_coleccionista, creditos_editoriales, isbn, colofon, camara, iso, velocidad_obturador,
               diafragma, distancia_focal, motor_ia, prompt_parametros,
               flujo_generativo, intervencion_postproduccion, soporte_salida, declaracion_derechos_ia
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          : `UPDATE obra_fotografia SET
               subtipo_fotografia = ?, fecha_captura = ?, anio_toma = ?, anio_edicion = ?, software_edicion = ?,
               tecnica = ?, dimensiones = ?, escala_por_tamanos = ?, serie_proyecto = ?,
               clasificacion_positivado = ?, proceso_quimico_analogica = ?, viraje_conservacion = ?,
               formato_negativo = ?, estado_negativo = ?, formato_archivo_maestro = ?, espacio_color = ?,
               condiciones_custodia_archivo = ?, proceso_quimico_historicos = ?, preparacion_soporte = ?,
               metales_sales = ?, pieza_unica_o_matriz = ?, estructura_objeto = ?, contenedor_estuche = ?,
               incluye_copia_coleccionista = ?, detalle_copia_coleccionista = ?, creditos_editoriales = ?,
               isbn = ?, colofon = ?, camara = ?, iso = ?, velocidad_obturador = ?, diafragma = ?, distancia_focal = ?,
               motor_ia = ?, prompt_parametros = ?, flujo_generativo = ?,
               intervencion_postproduccion = ?, soporte_salida = ?, declaracion_derechos_ia = ?
             WHERE obra_id = ?`;
        const softwareEdicion = esRegistroPersonal ? fields.ext.software_edicion || null : null;
        const anioToma = derivarAnioDesdeFecha(fields.ext.fecha_captura);
        const camposComunes = [
          fields.ext.tecnica || null,
          fields.ext.dimensiones || null,
          fields.ext.escala_por_tamanos || null,
          fields.ext.serie_proyecto || null,
          fields.ext.clasificacion_positivado || null,
          fields.ext.proceso_quimico_analogica || null,
          fields.ext.viraje_conservacion || null,
          fields.ext.formato_negativo || null,
          fields.ext.estado_negativo || null,
          fields.ext.formato_archivo_maestro || null,
          fields.ext.espacio_color || null,
          fields.ext.condiciones_custodia_archivo || null,
          fields.ext.proceso_quimico_historicos || null,
          fields.ext.preparacion_soporte || null,
          fields.ext.metales_sales || null,
          fields.ext.pieza_unica_o_matriz || null,
          fields.ext.estructura_objeto || null,
          fields.ext.contenedor_estuche || null,
          fields.ext.incluye_copia_coleccionista ? 1 : 0,
          fields.ext.detalle_copia_coleccionista || null,
          fields.ext.creditos_editoriales || null,
          fields.ext.isbn || null,
          fields.ext.colofon || null,
          fields.ext.camara || null,
          fields.ext.iso || null,
          fields.ext.velocidad_obturador || null,
          fields.ext.diafragma || null,
          fields.ext.distancia_focal || null,
          fields.ext.motor_ia || null,
          fields.ext.prompt_parametros || null,
          fields.ext.flujo_generativo || null,
          fields.ext.intervencion_postproduccion || null,
          fields.ext.soporte_salida || null,
          fields.ext.declaracion_derechos_ia || null,
        ];
        const params = cambiaCategoria
          ? [
              obraId,
              fields.ext.subtipo_fotografia,
              fields.ext.fecha_captura || null,
              anioToma,
              fields.ext.anio_edicion || null,
              softwareEdicion,
              ...camposComunes,
            ]
          : [
              fields.ext.subtipo_fotografia,
              fields.ext.fecha_captura || null,
              anioToma,
              fields.ext.anio_edicion || null,
              softwareEdicion,
              ...camposComunes,
              obraId,
            ];
        await tx.execute(upsert, params);
        await tx.execute(`UPDATE obra_fotografia SET lugar_captura = ? WHERE obra_id = ?`, [
          fields.ext.lugar_captura || null,
          obraId,
        ]);
      } else {
        const upsert = cambiaCategoria
          ? `INSERT INTO obra_detalle (
               obra_id, subtipo, tecnica_material, soporte, tecnica, dimensiones, peso, fecha_creacion,
               materiales_mixtura, tipo_bastidor, imprimacion_base, profundidad_relieve, configuracion_panel,
               estabilidad_capas, barniz_proteccion, sensibilidad_ambiental, estado_cantos,
               matriz_material, matriz_estado, papel_marca, papel_gramaje, papel_caracteristicas, editor_publicador,
               materiales_principales, acabado_patina, elementos_complementarios, apta_exterior, requisitos_instalacion,
               fijacion_acabado, elementos_adicionales,
               composicion_fibras, tintes_coloracion, estructura_tejido,
               tipo_arcilla, metodo_conformado, tratamiento_superficie, tipo_coccion,
               naturaleza_obra, componentes_entregados, plan_preservacion_digital, instrucciones_reinstalacion,
               derechos_exhibicion, duracion_loop, especificaciones_video, audio_canales,
               entorno_lenguaje, hardware_requerido, conectividad,
               dimensiones_espaciales, condiciones_iluminacion, acondicionamiento_acustico, equipamiento_exhibicion
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          : `UPDATE obra_detalle SET
               subtipo = ?, tecnica_material = ?, soporte = ?, tecnica = ?, dimensiones = ?, peso = ?,
               fecha_creacion = ?, materiales_mixtura = ?, tipo_bastidor = ?, imprimacion_base = ?,
               profundidad_relieve = ?, configuracion_panel = ?, estabilidad_capas = ?, barniz_proteccion = ?,
               sensibilidad_ambiental = ?, estado_cantos = ?, matriz_material = ?, matriz_estado = ?,
               papel_marca = ?, papel_gramaje = ?, papel_caracteristicas = ?, editor_publicador = ?,
               materiales_principales = ?, acabado_patina = ?, elementos_complementarios = ?, apta_exterior = ?,
               requisitos_instalacion = ?, fijacion_acabado = ?, elementos_adicionales = ?,
               composicion_fibras = ?, tintes_coloracion = ?, estructura_tejido = ?,
               tipo_arcilla = ?, metodo_conformado = ?, tratamiento_superficie = ?, tipo_coccion = ?,
               naturaleza_obra = ?, componentes_entregados = ?, plan_preservacion_digital = ?,
               instrucciones_reinstalacion = ?, derechos_exhibicion = ?, duracion_loop = ?,
               especificaciones_video = ?, audio_canales = ?, entorno_lenguaje = ?, hardware_requerido = ?,
               conectividad = ?, dimensiones_espaciales = ?, condiciones_iluminacion = ?,
               acondicionamiento_acustico = ?, equipamiento_exhibicion = ?
             WHERE obra_id = ?`;
        const params = cambiaCategoria
          ? [
              obraId,
              fields.ext.subtipo || null,
              fields.ext.tecnica_material || null,
              fields.ext.soporte || null,
              fields.ext.tecnica || null,
              fields.ext.dimensiones || null,
              fields.ext.peso || null,
              fields.ext.fecha_creacion || null,
              fields.ext.materiales_mixtura || null,
              fields.ext.tipo_bastidor || null,
              fields.ext.imprimacion_base || null,
              fields.ext.profundidad_relieve || null,
              fields.ext.configuracion_panel || null,
              fields.ext.estabilidad_capas || null,
              fields.ext.barniz_proteccion || null,
              fields.ext.sensibilidad_ambiental || null,
              fields.ext.estado_cantos || null,
              fields.ext.matriz_material || null,
              fields.ext.matriz_estado || null,
              fields.ext.papel_marca || null,
              fields.ext.papel_gramaje || null,
              fields.ext.papel_caracteristicas || null,
              fields.ext.editor_publicador || null,
              fields.ext.materiales_principales || null,
              fields.ext.acabado_patina || null,
              fields.ext.elementos_complementarios || null,
              fields.ext.apta_exterior || null,
              fields.ext.requisitos_instalacion || null,
              fields.ext.fijacion_acabado || null,
              fields.ext.elementos_adicionales || null,
              fields.ext.composicion_fibras || null,
              fields.ext.tintes_coloracion || null,
              fields.ext.estructura_tejido || null,
              fields.ext.tipo_arcilla || null,
              fields.ext.metodo_conformado || null,
              fields.ext.tratamiento_superficie || null,
              fields.ext.tipo_coccion || null,
              fields.ext.naturaleza_obra || null,
              fields.ext.componentes_entregados || null,
              fields.ext.plan_preservacion_digital || null,
              fields.ext.instrucciones_reinstalacion || null,
              fields.ext.derechos_exhibicion || null,
              fields.ext.duracion_loop || null,
              fields.ext.especificaciones_video || null,
              fields.ext.audio_canales || null,
              fields.ext.entorno_lenguaje || null,
              fields.ext.hardware_requerido || null,
              fields.ext.conectividad || null,
              fields.ext.dimensiones_espaciales || null,
              fields.ext.condiciones_iluminacion || null,
              fields.ext.acondicionamiento_acustico || null,
              fields.ext.equipamiento_exhibicion || null,
            ]
          : [
              fields.ext.subtipo || null,
              fields.ext.tecnica_material || null,
              fields.ext.soporte || null,
              fields.ext.tecnica || null,
              fields.ext.dimensiones || null,
              fields.ext.peso || null,
              fields.ext.fecha_creacion || null,
              fields.ext.materiales_mixtura || null,
              fields.ext.tipo_bastidor || null,
              fields.ext.imprimacion_base || null,
              fields.ext.profundidad_relieve || null,
              fields.ext.configuracion_panel || null,
              fields.ext.estabilidad_capas || null,
              fields.ext.barniz_proteccion || null,
              fields.ext.sensibilidad_ambiental || null,
              fields.ext.estado_cantos || null,
              fields.ext.matriz_material || null,
              fields.ext.matriz_estado || null,
              fields.ext.papel_marca || null,
              fields.ext.papel_gramaje || null,
              fields.ext.papel_caracteristicas || null,
              fields.ext.editor_publicador || null,
              fields.ext.materiales_principales || null,
              fields.ext.acabado_patina || null,
              fields.ext.elementos_complementarios || null,
              fields.ext.apta_exterior || null,
              fields.ext.requisitos_instalacion || null,
              fields.ext.fijacion_acabado || null,
              fields.ext.elementos_adicionales || null,
              fields.ext.composicion_fibras || null,
              fields.ext.tintes_coloracion || null,
              fields.ext.estructura_tejido || null,
              fields.ext.tipo_arcilla || null,
              fields.ext.metodo_conformado || null,
              fields.ext.tratamiento_superficie || null,
              fields.ext.tipo_coccion || null,
              fields.ext.naturaleza_obra || null,
              fields.ext.componentes_entregados || null,
              fields.ext.plan_preservacion_digital || null,
              fields.ext.instrucciones_reinstalacion || null,
              fields.ext.derechos_exhibicion || null,
              fields.ext.duracion_loop || null,
              fields.ext.especificaciones_video || null,
              fields.ext.audio_canales || null,
              fields.ext.entorno_lenguaje || null,
              fields.ext.hardware_requerido || null,
              fields.ext.conectividad || null,
              fields.ext.dimensiones_espaciales || null,
              fields.ext.condiciones_iluminacion || null,
              fields.ext.acondicionamiento_acustico || null,
              fields.ext.equipamiento_exhibicion || null,
              obraId,
            ];
        await tx.execute(upsert, params);
      }

      if (fields.removeImage) {
        if (obra.imagen_alta_resolucion_path) {
          await context.fs.remove(obra.imagen_alta_resolucion_path).catch(() => {});
        }
        if (obra.miniatura_path) {
          await context.fs.remove(obra.miniatura_path).catch(() => {});
        }
        await tx.execute(`UPDATE obra SET imagen_alta_resolucion_path = NULL, miniatura_path = NULL WHERE id = ?`, [
          obraId,
        ]);
      } else if (fields.imageFile) {
        const fileExt = fields.imageFile.name.split(".").pop() || "jpg";
        const bytes = new Uint8Array(await fields.imageFile.arrayBuffer());
        const originalPath = obraOriginalPath(obraId, fileExt);
        const miniaturaPath = obraMiniaturaPath(obraId);
        const miniaturaBytes = await generarMiniatura(fields.imageFile, bytes);

        await context.fs.writeFile(originalPath, bytes);
        await context.fs.writeFile(miniaturaPath, miniaturaBytes);
        await guardarMiniaturaGrande(context.fs, obraId, fields.imageFile, bytes);

        await tx.execute(`UPDATE obra SET imagen_alta_resolucion_path = ?, miniatura_path = ? WHERE id = ?`, [
          originalPath,
          miniaturaPath,
          obraId,
        ]);
      }

      await tx.execute(`INSERT INTO historial_evento (obra_id, tipo, descripcion) VALUES (?, 'edicion', 'Obra editada')`, [
        obraId,
      ]);
    });
    setEditingObra(false);
    await reload();
  }

  async function handleDeleteObra() {
    if (!context || !obra) return;
    setDeleting(true);
    setError(null);
    try {
      const ventaCount = await context.db.query<{ n: number }>(
        "SELECT COUNT(*) as n FROM venta WHERE obra_id = ?",
        [obraId],
      );
      if (ventaCount[0].n > 0) {
        throw new Error(t("obraDetail.errorTieneVentas"));
      }

      const fondos = await context.db.query<{ fondo_path: string | null }>("SELECT fondo_path FROM enmarcado WHERE obra_id = ?", [obraId]);
      await context.db.execute("DELETE FROM obra WHERE id = ?", [obraId]);
      for (const { fondo_path } of fondos) {
        if (fondo_path) await context.fs.remove(fondo_path).catch(() => {});
      }
      await borrarMiniaturaGrande(context.fs, obraId);

      if (obra.imagen_alta_resolucion_path) {
        await context.fs.remove(obra.imagen_alta_resolucion_path).catch(() => {});
      }
      if (obra.miniatura_path) {
        await context.fs.remove(obra.miniatura_path).catch(() => {});
      }

      onBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setConfirmingDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  /** Obra sin serie: si una copia vuelve a estar ofrecible (se anulo la venta, etc.) y ya existe la copia nueva en
   * blanco generada para la proxima venta, ofrece anularla (no lo hace sola). */
  async function revisarCopiaSobrante(restauradaId: number | null) {
    if (!context || !restauradaId || Number(obra?.sin_limite) !== 1) return;
    const copias = await context.db.query<{
      id: number;
      indice: number;
      numero: string;
      estado: string;
      venta_id: number | null;
      propios: number;
    }>(
      `SELECT id, indice, numero, estado, venta_id,
              (fecha_impresion IS NOT NULL OR ubicacion_actual IS NOT NULL OR ubicacion_firma IS NOT NULL
               OR sello_seco_holograma IS NOT NULL OR notas IS NOT NULL OR coa_numero IS NOT NULL OR coa_emisor IS NOT NULL
               OR coa_fecha IS NOT NULL OR valor_seguro IS NOT NULL OR informe_conservacion IS NOT NULL) AS propios
       FROM ejemplar WHERE obra_id = ? AND tipo = 'edicion' ORDER BY indice`,
      [obraId],
    );
    const restaurada = copias.find((c) => c.id === restauradaId);
    if (!restaurada || !ESTADOS_OFRECIBLES.has(restaurada.estado)) return;
    const sobrantes = copias.filter(
      (c) => c.id !== restauradaId && c.estado === "disponible" && c.venta_id == null && Number(c.propios) === 0,
    );
    const sobrante = sobrantes[sobrantes.length - 1];
    if (sobrante) setCopiaSobrante({ id: sobrante.id, numero: sobrante.numero, restaurada: restaurada.numero });
  }

  async function handleAgregarCopiaSinSerie() {
    if (!context) return;
    try {
      await agregarCopiaSinSerie(context.db, obraId);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  /** Obra sin serie: una copia solo se puede eliminar si esta disponible; si no, se explica que hay que cambiarle el estado antes. */
  function solicitarEliminarCopia(ej: EjemplarRow): string | null {
    if (ej.estado !== "disponible" || ej.venta_id) {
      // El aviso se muestra en la propia copia (ver ventaBloqueada en EjemplarCard), no arriba de la pantalla.
      return t("obraDetail.noSePuedeEliminarCopia", {
        numero: ej.numero,
        estado: t(`estado.${ej.estado}` as TranslationKey),
      });
    }
    setError(null);
    setCopiaAEliminar({ id: ej.id, numero: ej.numero });
    return null;
  }

  async function handleEliminarCopia() {
    if (!context || !copiaAEliminar) return;
    const { id, numero } = copiaAEliminar;
    setCopiaAEliminar(null);
    try {
      await context.db.transaction(async (tx) => {
        await tx.execute("DELETE FROM ejemplar WHERE id = ? AND estado = 'disponible' AND venta_id IS NULL", [id]);
        // Las copias que quedan se renumeran sin huecos (1, 2, 3… y PA 1, PA 2…), en el mismo orden que tenian.
        for (const tipo of ["edicion", "prueba_artista"] as const) {
          const restantes = await tx.query<{ id: number }>(
            "SELECT id FROM ejemplar WHERE obra_id = ? AND tipo = ? ORDER BY indice",
            [obraId, tipo],
          );
          for (let i = 0; i < restantes.length; i++) {
            const nuevo = i + 1;
            await tx.execute("UPDATE ejemplar SET indice = ?, total_ediciones = ?, numero = ? WHERE id = ?", [
              nuevo,
              tipo === "edicion" ? nuevo : restantes.length,
              tipo === "edicion" ? String(nuevo) : `PA ${nuevo}`,
              restantes[i].id,
            ]);
          }
        }
        await tx.execute("INSERT INTO historial_evento (obra_id, tipo, descripcion) VALUES (?, 'edicion', ?)", [
          obraId,
          `Copia ${numero} eliminada`,
        ]);
      });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function handleAnularCopiaSobrante() {
    if (!context || !copiaSobrante) return;
    const { id, numero } = copiaSobrante;
    setCopiaSobrante(null);
    try {
      await context.db.transaction(async (tx) => {
        await tx.execute("DELETE FROM ejemplar WHERE id = ? AND tipo = 'edicion' AND venta_id IS NULL", [id]);
        await tx.execute("INSERT INTO historial_evento (obra_id, tipo, descripcion) VALUES (?, 'cambio_estado', ?)", [
          obraId,
          `Copia ${numero} anulada (obra sin serie: otra copia volvió a estar disponible)`,
        ]);
      });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function handleAnularVenta(venta: VentaRow, ejemplarId: number | null, nuevoEstado: string) {
    if (!context) return;
    setAnulandoVenta(true);
    setError(null);
    try {
      await context.db.transaction(async (tx) => {
        if (ejemplarId) {
          await tx.execute("UPDATE ejemplar SET estado = ?, venta_id = NULL WHERE id = ?", [
            nuevoEstado,
            ejemplarId,
          ]);
          if (Number(obra?.es_seriada) !== 1 && Number(obra?.sin_limite) !== 1) {
            await tx.execute("UPDATE obra SET estado = ? WHERE id = ?", [nuevoEstado, obraId]);
          }
        } else {
          await tx.execute("UPDATE obra SET estado = ? WHERE id = ?", [nuevoEstado, obraId]);
        }
        if (venta.tipo === "reserva") {
          await tx.execute(
            `INSERT INTO reserva_resultado (obra_id, artista_id, fecha_reserva, resultado, valor_venta, moneda)
             VALUES (?, ?, ?, 'caida', ?, ?)`,
            [obraId, obra?.artista_id ?? null, venta.fecha_venta, venta.valor_venta, venta.moneda],
          );
        }
        await tx.execute("DELETE FROM venta WHERE id = ?", [venta.id]);
        await tx.execute("INSERT INTO historial_evento (obra_id, tipo, descripcion) VALUES (?, 'cambio_estado', ?)", [
          obraId,
          `${venta.tipo === "venta" ? "Venta" : venta.tipo === "donacion" ? "Donación" : venta.tipo === "obsequio" ? "Obsequio" : "Reserva"} anulada (comprador: ${venta.comprador_nombre})`,
        ]);
      });
      await revisarCopiaSobrante(ejemplarId);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setAnulandoVenta(false);
    }
  }

  async function handleConfirmarVenta(venta: VentaRow, ejemplarId: number | null) {
    if (!context) return;
    setAnulandoVenta(true);
    setError(null);
    try {
      await context.db.transaction(async (tx) => {
        const counter = await tx.query<{ siguiente_numero: number }>(
          "SELECT siguiente_numero FROM certificado_contador WHERE id = 1",
        );
        const numeroCertificado = counter[0].siguiente_numero;
        await tx.execute("UPDATE certificado_contador SET siguiente_numero = siguiente_numero + 1 WHERE id = 1");

        await tx.execute("UPDATE venta SET tipo = 'venta', numero_certificado = ? WHERE id = ?", [
          numeroCertificado,
          venta.id,
        ]);

        if (ejemplarId) {
          await tx.execute("UPDATE ejemplar SET estado = 'vendida' WHERE id = ?", [ejemplarId]);
          if (Number(obra?.es_seriada) !== 1 && Number(obra?.sin_limite) !== 1) {
            await tx.execute("UPDATE obra SET estado = 'vendida' WHERE id = ?", [obraId]);
          }
        } else {
          await tx.execute("UPDATE obra SET estado = 'vendida' WHERE id = ?", [obraId]);
        }

        await tx.execute(
          `INSERT INTO reserva_resultado (obra_id, artista_id, fecha_reserva, resultado, valor_venta, moneda)
           VALUES (?, ?, ?, 'cumplida', ?, ?)`,
          [obraId, obra?.artista_id ?? null, venta.fecha_venta, venta.valor_venta, venta.moneda],
        );

        await tx.execute("INSERT INTO historial_evento (obra_id, tipo, descripcion) VALUES (?, 'venta', ?)", [
          obraId,
          `Reserva confirmada como venta — certificado #${numeroCertificado}`,
        ]);
      });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setAnulandoVenta(false);
    }
  }

  if (!context) return null;

  // Ediciones y pruebas de autor se muestran (y se despliegan/colapsan) por
  // separado: cada una tiene su propio boton de "ver mas", ver mas abajo.
  const edicionesEjemplares = ejemplares.filter((ej) => ej.tipo === "edicion");
  const pruebasEjemplares = ejemplares.filter((ej) => ej.tipo === "prueba_artista");
  // Colapsado, de la serie se muestra la primera copia que esta en condiciones de ofrecerse (disponible, en
  // stock, en exhibicion, en consignacion o en produccion) y, si existe, la copia anterior a ella; si ninguna
  // lo esta, la primera de todas. El resto se despliega con el boton "ver mas".
  const indicePrimeraOfrecible = edicionesEjemplares.findIndex((ej) => ESTADOS_OFRECIBLES.has(ej.estado));
  const primeraOfrecible = edicionesEjemplares[indicePrimeraOfrecible];
  const anterior = edicionesEjemplares[indicePrimeraOfrecible - 1];
  // Obra sin serie: se muestran todas las copias ofrecibles (puede haber varias a la vez).
  const edicionesColapsadas =
    Number(obra?.sin_limite) === 1
      ? primeraOfrecible
        ? edicionesEjemplares.filter((ej) => ej === anterior || ESTADOS_OFRECIBLES.has(ej.estado))
        : edicionesEjemplares.slice(-1)
      : primeraOfrecible
        ? anterior
          ? [anterior, primeraOfrecible]
          : [primeraOfrecible]
        : edicionesEjemplares.slice(0, 1);
  const pruebasNoDisponibles = pruebasEjemplares.filter((ej) => ej.estado !== "disponible");
  const pruebasColapsadas = pruebasNoDisponibles.length > 0 ? pruebasNoDisponibles : pruebasEjemplares.slice(0, 1);

  // Mismas condiciones que habilitan el campo "Ubicacion del archivo
  // original" en el formulario de edicion (ver FotografiaFields.tsx,
  // mostrarUbicacion): solo tiene sentido ir a Lightroom si hay un archivo
  // cargado y es una foto digital (no una analogica o un negativo escaneado
  // sin master digital propio).
  const mostrarBotonLightroomVista =
    !!obra && !!rutaEnLightroom(obra) &&
    (ext?.subtipo_fotografia === "DigitalFineArt" || ext?.subtipo_fotografia === "Sintografia");

  const sinSerie = Number(obra?.sin_limite) === 1;
  const ficha = obra
    ? armarFichaObra(
        {
          obra,
          ext,
          esRegistroPersonal,
          cantidadEdiciones: edicionesEjemplares.length,
          copiasSalidasSinSerie: edicionesEjemplares.filter((ej) => ESTADOS_SALIDA_SIN_SERIE.has(ej.estado)).length,
        },
        t,
      )
    : null;
  // Etiqueta de disponibilidad: en una serie, cuántas copias quedan disponibles; en una obra única, su estado.
  const disponibilidad =
    !obra || sinSerie || edicionesEjemplares.length === 0
      ? null
      : Number(obra.es_seriada) === 1
        ? t("obrasList.fraccionDisponibles", {
            disponibles: edicionesEjemplares.filter((ej) => ej.estado === "disponible").length,
            total: edicionesEjemplares.length,
          })
        : t(`estado.${edicionesEjemplares[0].estado}` as TranslationKey);

  // Recorrido de ayuda de la sección (botón "?" del encabezado).
  const pasosAyuda = [
    pasoAyuda(t, "obra-imagen", "ayudaObra.imagen", t("obraForm.imagenLabel")),
    pasoAyuda(t, "obra-editar", "ayudaObra.editar", t("obraDetail.editarObra")),
    pasoAyuda(t, "obra-informe", "ayudaObra.informe", t("common.generarInforme")),
    pasoAyuda(t, "obra-lightroom", "ayudaObra.lightroom", "LrC"),
    pasoAyuda(t, "obra-photoshop", "ayudaObra.photoshop", "Ps"),
    pasoAyuda(t, "obra-mas", "ayudaObra.mas", t("fichaObra.mas")),
    pasoAyuda(t, "obra-ejemplares", "ayudaObra.ejemplares", t("obraDetail.ejemplares")),
    pasoAyuda(t, "obra-ver-mas", "ayudaObra.verMas", t("obraDetail.verMenosSeries")),
    pasoAyuda(t, "obra-ej-editar", "ayudaObra.ejEditar", t("common.edit")),
    pasoAyuda(t, "obra-ej-vender", "ayudaObra.ejVender", t("obraDetail.ventaReserva")),
    pasoAyuda(t, "obra-ej-informes", "ayudaObra.ejInformes", t("ventaForm.informesButton")),
    pasoAyuda(t, "obra-ej-certificado", "ayudaObra.ejCertificado", t("certificado.boton")),
  ];

  // Mientras se edita la obra, cerrar vuelve a la ficha resumen; recien desde la ficha se vuelve al listado.
  function cerrarOVolver() {
    if (editingObra) setEditingObra(false);
    else onBack();
  }

  return (
    <div className="obra-detail">
      <div className="obras-list-header">
        <h1>{obra?.titulo ?? t("obraDetail.fallbackTitulo")}</h1>
        <div className="header-actions">
          <AyudaSeccion pasos={pasosAyuda} />
          <button
            type="button"
            className="header-close-button"
            onClick={cerrarOVolver}
            aria-label={editingObra ? t("common.cancel") : (volverALabel ?? t("obraDetail.volverAObras"))}
            title={editingObra ? t("common.cancel") : (volverALabel ?? t("obraDetail.volverAObras"))}
          >
            ✕
          </button>
        </div>
      </div>

      {loading && <p>{t("common.loading")}</p>}
      {error && (
        <p className="error" role="alert">
          ⚠️ {error}
        </p>
      )}

      {obra && !editingObra && !loading && leerConjunto(obra.conjunto)?.imagen === "separadas" &&
        (ext?.subtipo_fotografia === "DigitalFineArt" || ext?.subtipo_fotografia === "Sintografia") &&
        (() => {
          const conjunto = leerConjunto(obra.conjunto)!;
          const cargadas = (conjunto.ubicaciones ?? []).slice(0, conjunto.cantidad).filter(Boolean).length;
          return cargadas < conjunto.cantidad ? (
            <div className="warning" role="alert">
              ⚠️ {t("conjunto.faltanOriginales", { n: conjunto.cantidad - cargadas, total: conjunto.cantidad })}
            </div>
          ) : null;
        })()}

      {obra && !editingObra && !loading && leerConjunto(obra.conjunto)?.imagen !== "separadas" && (
        <AvisoArchivoOriginal
          key={obra.id}
          obraId={obra.id}
          titulo={obra.titulo}
          ruta={obra.ubicacion_fisica_actual}
          requerido={ext?.subtipo_fotografia === "DigitalFineArt" || ext?.subtipo_fotografia === "Sintografia"}
          onElegido={(elegida) => setObra((previa) => previa && { ...previa, ubicacion_fisica_actual: elegida })}
        />
      )}

      {obra && !editingObra && (
        <div className="obra-detail-header">
          {thumbnailUrl && (
            <button
              type="button"
              className="obra-detail-thumbnail-button"
              data-recorrido="obra-imagen"
              onClick={handleShowFullImage}
              onContextMenu={handleAbrirMenuImagen}
              disabled={loadingFullImage}
            >
              <ImagenObra conjunto={obra.conjunto} src={thumbnailUrl} alt={obra.titulo} className="obra-detail-thumbnail" />
            </button>
          )}
          <div className="obra-detail-info">
            <p className="ficha-resumen">{ficha?.resumen}</p>
            <ArchivosDePiezas conjuntoTexto={obra.conjunto} enLightroom={obra.en_lightroom} />
            <div className="ficha-chips">
              {obra.codigo_inventario && (
                <span className="ficha-chip" title={t("obraForm.codigoInventarioLabel")}>
                  {obra.codigo_inventario}
                </span>
              )}
              {disponibilidad && (
                <button
                  type="button"
                  className="ficha-chip ficha-chip-disponibilidad"
                  onClick={() => setPedidoVerEjemplares("yaAbierta")}
                  title={t("obraDetail.verEjemplares")}
                >
                  {disponibilidad} ↓
                </button>
              )}
              {obra.en_lightroom === "si" &&
                (ext?.subtipo_fotografia === "DigitalFineArt" || ext?.subtipo_fotografia === "Sintografia") && (
                  <span className="ficha-chip ficha-chip-lightroom">{t("fichaObra.enLightroom")}</span>
                )}
            </div>
            <div className="ficha-acciones">
              <button type="button" data-recorrido="obra-editar" onClick={() => setEditingObra(true)}>
                {t("obraDetail.editarObra")}
              </button>
              {thumbnailUrl && obra.categoria_obra !== "Escultura" && obra.categoria_obra !== "NuevosMedios" && (
                <button type="button" data-recorrido="obra-enmarcado" onClick={() => setEnmarcadoAbierto(true)}>
                  {t("enmarcado.boton")}
                </button>
              )}
              <button type="button" data-recorrido="obra-informe" onClick={handleAbrirInformesMenu} disabled={generandoFichaPdf}>
                {generandoFichaPdf ? t("common.saving") : t("common.generarInforme")}
              </button>
              {mostrarBotonLightroomVista && (
                <button
                  type="button"
                  className="link-icon-button link-icon-button-lightroom"
                  data-recorrido="obra-lightroom"
                  onClick={handleAbrirEnLightroomDesdeVista}
                  aria-label={t("filePathField.abrirEnLightroom")}
                  title={t("filePathField.abrirEnLightroom")}
                >
                  LrC
                </button>
              )}
              <button
                type="button"
                className="link-icon-button link-icon-button-photoshop"
                data-recorrido="obra-photoshop"
                onClick={handleAbrirEnPhotoshopClick}
                aria-label={t("obraDetail.abrirEnPhotoshop")}
                title={t("obraDetail.abrirEnPhotoshop")}
              >
                Ps
              </button>
              <button
                type="button"
                data-recorrido="obra-mas"
                aria-haspopup="menu"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setMenuMas({ x: r.left, y: r.bottom + 4 });
                }}
              >
                {t("fichaObra.mas")}
              </button>
            </div>
            {menuMas && (
              <MenuContextual
                x={menuMas.x}
                y={menuMas.y}
                onClose={() => setMenuMas(null)}
                items={[
                  { label: t("selecciones.agregarABoton"), onClick: () => setAgregarSeleccionAbierto(true) },
                  ...(obra.ubicacion_fisica_actual
                    ? [{ label: t("obraDetail.rehacerImagenBoton"), onClick: () => void handleRehacerImagenes() }]
                    : []),
                  { label: t("obraDetail.eliminarObra"), onClick: () => setConfirmingDelete(true) },
                ]}
              />
            )}
            {agregarSeleccionAbierto && (
              <AgregarASeleccionModal
                obraIds={[obraId]}
                onClose={() => setAgregarSeleccionAbierto(false)}
                onDone={(mensaje) => {
                  setAgregarSeleccionAbierto(false);
                  setFichaPdfMensaje(mensaje);
                }}
              />
            )}
            {fichaPdfMensaje && (
              <p className="success" role="status">
                ✅ {fichaPdfMensaje}
              </p>
            )}
            {copiaAEliminar && (
              <div className="confirm-box">
                <p>{t("obraDetail.confirmarEliminarCopia", { numero: copiaAEliminar.numero })}</p>
                <div className="obra-form-saved-actions">
                  <button type="button" onClick={handleEliminarCopia}>
                    {t("common.siEliminar")}
                  </button>
                  <button type="button" onClick={() => setCopiaAEliminar(null)}>
                    {t("common.cancel")}
                  </button>
                </div>
              </div>
            )}
            {copiaSobrante && (
              <div className="confirm-box">
                <p>
                  {t("obraDetail.copiaSobranteSinSerie", {
                    numero: copiaSobrante.restaurada,
                    sobrante: copiaSobrante.numero,
                  })}
                </p>
                <div className="obra-form-saved-actions">
                  <button type="button" onClick={handleAnularCopiaSobrante}>
                    {t("obraDetail.copiaSobranteSi")}
                  </button>
                  <button type="button" onClick={() => setCopiaSobrante(null)}>
                    {t("obraDetail.copiaSobranteNo")}
                  </button>
                </div>
              </div>
            )}
            {confirmingDelete && (
              <div className="confirm-box">
                <p>{t("obraDetail.confirmarEliminarObra")}</p>
                <div className="obra-form-saved-actions">
                  <button type="button" onClick={handleDeleteObra} disabled={deleting}>
                    {deleting ? t("common.deleting") : t("common.siEliminar")}
                  </button>
                  <button type="button" onClick={() => setConfirmingDelete(false)} disabled={deleting}>
                    {t("common.cancel")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {obra && !editingObra && ficha && <FichaObraDetalle
          datos={ficha}
          etiquetasTitulo={t("obraForm.etiquetasLabel")}
          tomaTitulo={t("fichaObra.bloqueToma")}
        />}

      {obra && editingObra && (
        <ObraEditForm
          obra={obra}
          ext={ext}
          ejemplares={ejemplares}
          esRegistroPersonal={esRegistroPersonal}
          thumbnailUrl={thumbnailUrl}
          loadingFullImage={loadingFullImage}
          onShowFullImage={handleShowFullImage}
          onSave={handleSaveObra}
          onCancel={() => setEditingObra(false)}
        />
      )}

      {obra && (
        <div className="ejemplares-list" ref={ejemplaresRef}>
          <h2 data-recorrido="obra-ejemplares">{t("obraDetail.ejemplares")}</h2>
          {(mostrarTodasSeries ? edicionesEjemplares : edicionesColapsadas).map((ej, indice) => (
            <EjemplarRowView
              conjuntoTexto={obra.conjunto}
              obraId={obraId}
              key={ej.id}
              // El recorrido guiado apunta a la copia que se puede vender, no a la anterior.
              recorrido={primeraOfrecible ? ej === primeraOfrecible : indice === 0}
              ejemplar={ej}
              categoria={obra.categoria_obra}
              esFotografiaDigital={obra.categoria_obra === "Fotografia" && ext?.subtipo_fotografia === "DigitalFineArt"}
              esFotografiaDigitalOSintografia={
                obra.categoria_obra === "Fotografia" &&
                (ext?.subtipo_fotografia === "DigitalFineArt" || ext?.subtipo_fotografia === "Sintografia")
              }
              venta={ej.venta_id ? ventas[ej.venta_id] : undefined}
              esGaleria={!esRegistroPersonal}
              editing={editingEjemplarId === ej.id}
              onEdit={() => setEditingEjemplarId(ej.id)}
              onCancelEdit={() => setEditingEjemplarId(null)}
              onSave={(fields) => handleSaveEjemplar(ej.id, fields)}
              onVender={() => setVentaTarget({ ejemplarId: ej.id })}
              onEditarVenta={(venta) => setVentaTarget({ ejemplarId: ej.id, existingVenta: toVentaExistente(venta) })}
              onAnularVenta={(venta, nuevoEstado) => handleAnularVenta(venta, ej.id, nuevoEstado)}
              onConfirmarVenta={(venta) => handleConfirmarVenta(venta, ej.id)}
              anulando={anulandoVenta}
              onAbrirInformes={() => handleAbrirInformesVenta(ej)}
              onEliminar={Number(obra.sin_limite) === 1 ? () => solicitarEliminarCopia(ej) : undefined}
              onAbrirCertificado={() => handleCertificadoBotonClick(ej, ej.venta_id ? ventas[ej.venta_id] : undefined)}
              abriendoCertificado={abriendoCertificado}
            />
          ))}
          {edicionesEjemplares.length > edicionesColapsadas.length && (
            <button
              type="button"
              className="ejemplares-ver-mas"
              data-recorrido="obra-ver-mas"
              onClick={() => setMostrarTodasSeries((v) => !v)}
            >
              {mostrarTodasSeries
                ? t("obraDetail.verMenosSeries")
                : t("obraDetail.verMasSeries", { n: edicionesEjemplares.length - edicionesColapsadas.length })}
            </button>
          )}

          {Number(obra.sin_limite) === 1 && (
            <button type="button" className="ejemplares-ver-mas" onClick={handleAgregarCopiaSinSerie}>
              {t("obraDetail.agregarCopia")}
            </button>
          )}

          {pruebasEjemplares.length > 0 && (
            <>
              <h2>
                {t("obraDetail.pruebasDeAutorTitulo")} <HelpIcon fieldKey="prueba_artista_info" />
              </h2>
              {(pruebasEjemplares.length > pruebasColapsadas.length
                ? mostrarTodasPruebas
                  ? pruebasEjemplares
                  : pruebasColapsadas
                : pruebasEjemplares
              ).map((ej) => (
                <EjemplarRowView
                  conjuntoTexto={obra.conjunto}
                  obraId={obraId}
                  key={ej.id}
                  ejemplar={ej}
                  categoria={obra.categoria_obra}
                  esFotografiaDigital={obra.categoria_obra === "Fotografia" && ext?.subtipo_fotografia === "DigitalFineArt"}
                  esFotografiaDigitalOSintografia={
                    obra.categoria_obra === "Fotografia" &&
                    (ext?.subtipo_fotografia === "DigitalFineArt" || ext?.subtipo_fotografia === "Sintografia")
                  }
                  venta={ej.venta_id ? ventas[ej.venta_id] : undefined}
                  esGaleria={!esRegistroPersonal}
                  editing={editingEjemplarId === ej.id}
                  onEdit={() => setEditingEjemplarId(ej.id)}
                  onCancelEdit={() => setEditingEjemplarId(null)}
                  onSave={(fields) => handleSaveEjemplar(ej.id, fields)}
                  onVender={() => setVentaTarget({ ejemplarId: ej.id })}
                  onEditarVenta={(venta) => setVentaTarget({ ejemplarId: ej.id, existingVenta: toVentaExistente(venta) })}
                  onAnularVenta={(venta, nuevoEstado) => handleAnularVenta(venta, ej.id, nuevoEstado)}
                  onConfirmarVenta={(venta) => handleConfirmarVenta(venta, ej.id)}
                  anulando={anulandoVenta}
                  onAbrirInformes={() => handleAbrirInformesVenta(ej)}
                  onEliminar={Number(obra.sin_limite) === 1 ? () => solicitarEliminarCopia(ej) : undefined}
                  onAbrirCertificado={() => handleCertificadoBotonClick(ej, ej.venta_id ? ventas[ej.venta_id] : undefined)}
                  abriendoCertificado={abriendoCertificado}
                />
              ))}
              {pruebasEjemplares.length > pruebasColapsadas.length && (
                <button
                  type="button"
                  className="ejemplares-ver-mas"
                  onClick={() => setMostrarTodasPruebas((v) => !v)}
                >
                  {mostrarTodasPruebas
                    ? t("obraDetail.verMenosSeries")
                    : t("obraDetail.verMasPruebasAutor", { n: pruebasEjemplares.length - pruebasColapsadas.length })}
                </button>
              )}
            </>
          )}
        </div>
      )}

      <div className="screen-footer-back">
        <button type="button" onClick={cerrarOVolver}>
          {editingObra ? t("common.cancel") : (volverALabel ?? t("obraDetail.volverAObras"))}
        </button>
      </div>

      {informesMenuAbierto && obra && (
        <InformesModal
          titulo={t("informes.tituloDe", { nombre: obra.titulo })}
          opciones={[
            {
              id: "completa",
              label: t("obraDetail.informeOpcionFichaPdf"),
              extra:
                Number(obra.es_seriada) === 1 && ejemplares.length > 0 ? (
                  <>
                    <label className="ficha-pdf-alcance-opcion">
                      <input
                        type="radio"
                        name="fichaPdfAlcance"
                        checked={fichaPdfIncluirTodas}
                        onChange={() => setFichaPdfIncluirTodas(true)}
                      />
                      {t("obraDetail.fichaPdfTodasLasSeries")}
                    </label>
                    <label className="ficha-pdf-alcance-opcion">
                      <input
                        type="radio"
                        name="fichaPdfAlcance"
                        checked={!fichaPdfIncluirTodas}
                        onChange={() => setFichaPdfIncluirTodas(false)}
                      />
                      {t("obraDetail.fichaPdfSeriesEspecificas")}
                    </label>
                    {!fichaPdfIncluirTodas && (
                      <div className="ficha-pdf-series-checklist">
                        {ejemplares.map((ej) => (
                          <label key={ej.id} className="ficha-pdf-serie-opcion">
                            <input
                              type="checkbox"
                              checked={fichaPdfSeleccionadas.has(ej.id)}
                              onChange={(e) => {
                                setFichaPdfSeleccionadas((prev) => {
                                  const next = new Set(prev);
                                  if (e.target.checked) next.add(ej.id);
                                  else next.delete(ej.id);
                                  return next;
                                });
                              }}
                            />
                            {ej.numero}
                          </label>
                        ))}
                      </div>
                    )}
                  </>
                ) : undefined,
            },
            { id: "no_disponibles", label: t("obraDetail.informeOpcionNoDisponibles") },
            { id: "disponibles", label: t("obraDetail.informeOpcionDisponibles") },
            { id: "primera_disponible", label: t("obraDetail.informeOpcionPrimeraDisponible") },
            { id: "terceros", label: t("obraDetail.informeOpcionTerceros") },
          ]}
          selectedId={informeSeleccionId}
          onSelectId={setInformeSeleccionId}
          idioma={informeIdioma}
          onIdiomaChange={setInformeIdioma}
          incluirLogo={informeIncluirLogo}
          onIncluirLogoChange={setInformeIncluirLogo}
          incluirFecha={informeIncluirFecha}
          onIncluirFechaChange={setInformeIncluirFecha}
          incluirNotas={informeIncluirNotas}
          onIncluirNotasChange={obra.notas ? setInformeIncluirNotas : undefined}
          incluirStatement={informeIncluirStatement}
          onIncluirStatementChange={obra.statement ? setInformeIncluirStatement : undefined}
          firma={informeFirma}
          onFirmaChange={setInformeFirma}
          firmaDigitalDisponible={firmaBytesDisponibles !== null}
          onGenerar={handleConfirmarInforme}
          generando={generandoFichaPdf}
          disabled={informeSeleccionId === "completa" && !fichaPdfIncluirTodas && fichaPdfSeleccionadas.size === 0}
          onClose={() => setInformesMenuAbierto(false)}
        />
      )}

      {ventaInformeTarget &&
        (() => {
          const { ejemplar, venta } = ventaInformeTarget;
          const opciones = [
            ...(!presupuestoBloqueadoPara(ejemplar.estado)
              ? [{ id: "presupuesto", label: t("obraDetail.generarPresupuesto") }]
              : []),
            ...(venta && !esSinValorComercial(venta.tipo) ? [{ id: "comprobante", label: t("ventaForm.informeOpcionComprobante") }] : []),
            ...(venta ? [{ id: "remito", label: t("ventaForm.informeOpcionRemito") }] : []),
            ...(venta && venta.tipo === "venta"
              ? [{ id: "contratoEstandar", label: t("ventaForm.informeOpcionContratoEstandar"), hideIdioma: true }]
              : []),
            ...(venta && venta.tipo === "venta"
              ? [
                  {
                    id: "contratoRofr",
                    label: t("ventaForm.informeOpcionContratoRofr"),
                    hideIdioma: true,
                    extra: (
                      <>
                        <div className="venta-form-row-2">
                          <label>
                            <span className="field-label">{t("ventaForm.plazoAniosLabel")}</span>
                            <input
                              type="number"
                              min={1}
                              value={rofrPlazoAnios}
                              onChange={(e) => setRofrPlazoAnios(e.target.value)}
                            />
                          </label>
                          <label>
                            <span className="field-label">{t("ventaForm.plazoDiasLabel")}</span>
                            <input
                              type="number"
                              min={1}
                              value={rofrPlazoDias}
                              onChange={(e) => setRofrPlazoDias(e.target.value)}
                            />
                          </label>
                        </div>
                        <label>
                          <span className="field-label">{t("ventaForm.criterioPrecioLabel")}</span>
                          <input
                            type="text"
                            value={rofrCriterioPrecio}
                            onChange={(e) => setRofrCriterioPrecio(e.target.value)}
                          />
                        </label>
                      </>
                    ),
                  },
                ]
              : []),
          ];
          return (
            <InformesModal
              titulo={t("ventaForm.informesButton")}
              opciones={opciones}
              selectedId={ventaInformeSeleccionId}
              onSelectId={setVentaInformeSeleccionId}
              idioma={ventaInformeIdioma}
              onIdiomaChange={setVentaInformeIdioma}
              incluirLogo={ventaInformeIncluirLogo}
              onIncluirLogoChange={setVentaInformeIncluirLogo}
              firma={ventaInformeFirma}
              onFirmaChange={setVentaInformeFirma}
              firmaDigitalDisponible={firmaBytesDisponibles !== null}
              onGenerar={handleGenerarInformeVenta}
              generando={generandoVentaInforme}
              mensaje={ventaInformeMensaje}
              onClose={() => {
                setVentaInformeTarget(null);
                setVentaInformeMensaje(null);
              }}
            />
          );
        })()}

      {certificadoTarget && obra && (
        <CertificadoEditor
          datos={certificadoTarget.datos}
          modelosDisponibles={esRegistroPersonal ? MODELOS_CERTIFICADO_PERSONAL : MODELOS_CERTIFICADO_GALERIA}
          idiomaInicial={idioma}
          nombreArchivo={`coa_${obra.titulo.replace(/[^a-zA-Z0-9]+/g, "_")}_${certificadoTarget.ejemplar.numero.replace(/[^a-zA-Z0-9]+/g, "_")}`}
          onEditarObra={() => {
            setCertificadoTarget(null);
            setEditingObra(true);
            setTimeout(() => document.querySelector(".obra-form")?.scrollIntoView({ block: "start" }), 50);
          }}
          onEditarCopia={() => {
            setEditingEjemplarId(certificadoTarget.ejemplar.id);
            setCertificadoTarget(null);
          }}
          guardarCorrecciones={async (correcciones) => {
            if (!context) return;
            await guardarCorreccionesRegistro(
              context.db,
              { obraId, ejemplarId: certificadoTarget.ejemplar.id, ventaId: certificadoTarget.venta?.id ?? null },
              correcciones,
            );
            // La pantalla de atras (obra, copias, venta) se actualiza sin cerrar el certificado.
            await reload();
          }}
          onEditarVenta={() => {
            const { ejemplar, venta } = certificadoTarget;
            setCertificadoTarget(null);
            if (venta) setVentaTarget({ ejemplarId: ejemplar.id, existingVenta: toVentaExistente(venta) });
          }}
          onGuardado={(path) =>
            setCertificadosGuardados((previo) => ({ ...previo, [certificadoTarget.ejemplar.id]: path }))
          }
          onClose={() => setCertificadoTarget(null)}
        />
      )}

      {confirmarCertificado && (
        <Modal onClose={() => setConfirmarCertificado(null)}>
          <p>{t("certificado.yaExisteTexto")}</p>
          <div className="obra-form-saved-actions obra-form-saved-actions-wrap">
            <button
              type="button"
              onClick={() => handleVerCertificadoGuardado(confirmarCertificado.path, confirmarCertificado.ejemplar.id)}
            >
              {t("certificado.yaExisteVer")}
            </button>
            <button
              type="button"
              onClick={() => handleRehacerCertificado(confirmarCertificado.ejemplar, confirmarCertificado.venta)}
            >
              {t("certificado.yaExisteRehacer")}
            </button>
            <button type="button" onClick={() => setConfirmarCertificado(null)}>
              {t("common.cancel")}
            </button>
          </div>
        </Modal>
      )}

      {ventaTarget && (
        <Modal onClose={() => setVentaTarget(null)} className="modal-content-drawer">
          <VentaForm
            obraId={obraId}
            ejemplarId={ventaTarget.ejemplarId}
            esSeriada={Number(obra?.es_seriada) === 1}
            existingVenta={ventaTarget.existingVenta}
            onDone={async () => {
              setVentaTarget(null);
              await reload();
            }}
            onCancel={() => setVentaTarget(null)}
          />
        </Modal>
      )}

      {fullImageUrl && (
        <Modal onClose={() => setFullImageUrl(null)} wide className="modal-content-image">
          {error && (
            <p className="error" role="alert">
              ⚠️ {error}
            </p>
          )}
          <ImagenObra
            conjunto={obra?.conjunto}
            src={fullImageUrl}
            alt={obra?.titulo}
            className="obra-full-image"
            onContextMenu={handleAbrirMenuImagen}
          />
        </Modal>
      )}

      {menuImagenPos && (
        <MenuContextual
          x={menuImagenPos.x}
          y={menuImagenPos.y}
          onClose={() => setMenuImagenPos(null)}
          items={[
            { label: t("obraDetail.exportarImagen"), onClick: handleExportarImagenClick },
            ...(instagramUsuario ? [{ label: t("instagram.publicarObra"), onClick: handleInstagramClick }] : []),
            { label: t("obraDetail.abrirEnPhotoshop"), onClick: handleAbrirEnPhotoshopClick },
            ...(mostrarBotonLightroomVista ? [{ label: t("obraDetail.abrirEnLightroom"), onClick: handleAbrirEnLightroomDesdeVista }] : []),
            { label: t("obraDetail.rehacerImagen"), onClick: handleRehacerImagenes },
          ]}
        />
      )}

      {enmarcadoAbierto && obra && (
        <EnmarcadoModal
          obra={obra}
          medidaTexto={ext?.dimensiones || ejemplares.find((e) => e.dimensiones)?.dimensiones || null}
          textoInstagram={textoPosteoObra({
            titulo: obra.titulo,
            nombreArtista: obra.nombre_completo,
            anio: obra.anio_periodo,
            lugar: ext?.lugar_captura,
          })}
          onClose={() => setEnmarcadoAbierto(false)}
        />
      )}

      {instagramAbierto && obra?.ubicacion_fisica_actual && (
        <PosteoInstagramModal
          imagenes={[{ titulo: obra.titulo, rutaOriginal: obra.ubicacion_fisica_actual }]}
          textoInicial={textoPosteoObra({
            titulo: obra.titulo,
            nombreArtista: obra.nombre_completo,
            anio: obra.anio_periodo,
            lugar: ext?.lugar_captura,
          })}
          nombreArchivoBase={obra.titulo}
          onClose={() => setInstagramAbierto(false)}
        />
      )}

      {exportarImagenAbierto && obra?.ubicacion_fisica_actual && (
        <ExportarImagenModal
          titulo={obra.titulo}
          nombreArtista={obra.nombre_completo}
          rutaOriginal={obra.ubicacion_fisica_actual}
          onClose={() => setExportarImagenAbierto(false)}
        />
      )}
    </div>
  );
}

function ObraEditForm({
  obra,
  ext,
  ejemplares,
  esRegistroPersonal,
  thumbnailUrl,
  loadingFullImage,
  onShowFullImage,
  onSave,
  onCancel,
}: {
  obra: ObraRow;
  ext: ObraExtRow | null;
  ejemplares: EjemplarRow[];
  esRegistroPersonal: boolean;
  thumbnailUrl: string | null;
  loadingFullImage: boolean;
  onShowFullImage: () => void;
  onSave: (fields: {
    conjunto: Conjunto | null;
    titulo: string;
    subtitulo: string;
    codigoInventario: string;
    anioPeriodo: string;
    regimenIngreso: string;
    historialProcedenciaExhibiciones: string;
    notas: string;
    statement: string;
    notasEn: string;
    statementEn: string;
    ubicacion: string;
    enLightroom: EnLightroom;
    tags: string[];
    categoria: CategoriaObra;
    ext: ObraExtRow;
    esSeriada: boolean;
    sinLimite: boolean;
    cantidadTotalEdiciones: number;
    cantidadPruebaArtista: number;
    imageFile: File | null;
    removeImage: boolean;
    artistaId: number;
    calificacion: number;
  }) => Promise<void>;
  onCancel: () => void;
}) {
  const { t, idioma } = useLanguage();
  const [titulo, setTitulo] = useState(obra.titulo);
  const [subtitulo, setSubtitulo] = useState(obra.subtitulo ?? "");
  const [codigoInventario, setCodigoInventario] = useState(obra.codigo_inventario ?? "");
  const [anioPeriodo, setAnioPeriodo] = useState(obra.anio_periodo ?? "");
  const [regimenIngreso, setRegimenIngreso] = useState(obra.regimen_ingreso ?? "");
  const [historialProcedenciaExhibiciones, setHistorialProcedenciaExhibiciones] = useState(
    obra.historial_procedencia_exhibiciones ?? "",
  );
  const [notas, setNotas] = useState(obra.notas ?? "");
  const [statement, setStatement] = useState(obra.statement ?? "");
  const [notasEn, setNotasEn] = useState(obra.notas_en ?? "");
  const [statementEn, setStatementEn] = useState(obra.statement_en ?? "");
  const [artistaId, setArtistaId] = useState<number | null>(obra.artista_id);
  const tituloInputRef = useRef<HTMLInputElement>(null);
  const [secciones, setSecciones] = useState({ identificacion: true, clasificacion: false, creacion: false, rigurosa: false, edicion: false, textos: false });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const imagePreviewUrlRef = useRef<string | null>(null);
  const [removerImagen, setRemoverImagen] = useState(false);
  // Calificacion en estrellas leida de un archivo re-elegido en "Ubicacion
  // del archivo" (ver aplicarMetadataFotografia): null significa que no se
  // re-eligio ningun archivo con calificacion en esta edicion, asi que se
  // guarda la que la obra ya tenia (obra.calificacion) sin tocarla.
  const [calificacionDesdeArchivo, setCalificacionDesdeArchivo] = useState<number | null>(null);
  const [ubicacion, setUbicacion] = useState(obra.ubicacion_fisica_actual ?? "");
  const [enLightroom, setEnLightroom] = useState((obra.en_lightroom ?? "") as EnLightroom);
  const [conjunto, setConjunto] = useState<Conjunto | null>(() => leerConjunto(obra.conjunto));
  const [tags, setTags] = useState<string[]>(parseTags(obra.tags));
  const [categoriaObra, setCategoriaObra] = useState<CategoriaObra>(obra.categoria_obra);
  const [fotografia, setFotografia] = useState<FotografiaFieldsState>({
    ...initialFotografiaFieldsState,
    subtipoFotografia: (ext?.subtipo_fotografia ?? "DigitalFineArt") as FotografiaFieldsState["subtipoFotografia"],
    fechaCaptura: ext?.fecha_captura ?? "",
    lugarCaptura: ext?.lugar_captura ?? "",
    anioEdicion: ext?.anio_edicion ?? "",
    softwareEdicion: ext?.software_edicion ?? "",
    tecnica: ext?.tecnica ?? "",
    dimensiones: ext?.dimensiones ?? "",
    escalaPorTamanos: ext?.escala_por_tamanos ?? "",
    serieProyecto: ext?.serie_proyecto ?? "",
    clasificacionPositivado: (ext?.clasificacion_positivado ??
      "") as FotografiaFieldsState["clasificacionPositivado"],
    procesoQuimicoAnalogica: ext?.proceso_quimico_analogica ?? "",
    virajeConservacion: ext?.viraje_conservacion ?? "",
    formatoNegativo: ext?.formato_negativo ?? "",
    estadoNegativo: ext?.estado_negativo ?? "",
    formatoArchivoMaestro: ext?.formato_archivo_maestro ?? "",
    espacioColor: ext?.espacio_color ?? "",
    condicionesCustodiaArchivo: ext?.condiciones_custodia_archivo ?? "",
    procesoQuimicoHistoricos: ext?.proceso_quimico_historicos ?? "",
    preparacionSoporte: ext?.preparacion_soporte ?? "",
    metalesSales: ext?.metales_sales ?? "",
    piezaUnicaOMatriz: (ext?.pieza_unica_o_matriz ?? "") as FotografiaFieldsState["piezaUnicaOMatriz"],
    estructuraObjeto: ext?.estructura_objeto ?? "",
    contenedorEstuche: ext?.contenedor_estuche ?? "",
    incluyeCopiaColeccionista: Number(ext?.incluye_copia_coleccionista) === 1,
    detalleCopiaColeccionista: ext?.detalle_copia_coleccionista ?? "",
    creditosEditoriales: ext?.creditos_editoriales ?? "",
    isbn: ext?.isbn ?? "",
    colofon: ext?.colofon ?? "",
    camara: ext?.camara ?? "",
    iso: ext?.iso ?? "",
    velocidadObturador: ext?.velocidad_obturador ?? "",
    diafragma: ext?.diafragma ?? "",
    distanciaFocal: ext?.distancia_focal ?? "",
    motorIa: ext?.motor_ia ?? "",
    promptParametros: ext?.prompt_parametros ?? "",
    flujoGenerativo: (ext?.flujo_generativo ?? "") as FotografiaFieldsState["flujoGenerativo"],
    intervencionPostproduccion: ext?.intervencion_postproduccion ?? "",
    soporteSalida: (ext?.soporte_salida ?? "") as FotografiaFieldsState["soporteSalida"],
    declaracionDerechosIa: ext?.declaracion_derechos_ia ?? "",
  });
  const [obraDetalle, setObraDetalle] = useState<ObraDetalleFieldsState>({
    subtipo: ext?.subtipo ?? "",
    tecnicaMaterial: ext?.tecnica_material ?? "",
    soporte: ext?.soporte ?? "",
    tecnica: ext?.tecnica ?? "",
    dimensiones: ext?.dimensiones ?? "",
    peso: ext?.peso ?? "",
    fechaCreacion: ext?.fecha_creacion ?? "",
    esSeriada: false,
    materialesMixtura: ext?.materiales_mixtura ?? "",
    tipoBastidor: ext?.tipo_bastidor ?? "",
    imprimacionBase: ext?.imprimacion_base ?? "",
    profundidadRelieve: ext?.profundidad_relieve ?? "",
    configuracionPanel: ext?.configuracion_panel ?? "",
    estabilidadCapas: ext?.estabilidad_capas ?? "",
    barnizProteccion: ext?.barniz_proteccion ?? "",
    sensibilidadAmbiental: ext?.sensibilidad_ambiental ?? "",
    estadoCantos: ext?.estado_cantos ?? "",
    matrizMaterial: ext?.matriz_material ?? "",
    matrizEstado: ext?.matriz_estado ?? "",
    papelMarca: ext?.papel_marca ?? "",
    papelGramaje: ext?.papel_gramaje ?? "",
    papelCaracteristicas: ext?.papel_caracteristicas ?? "",
    editorPublicador: ext?.editor_publicador ?? "",
    materialesPrincipales: ext?.materiales_principales ?? "",
    acabadoPatina: ext?.acabado_patina ?? "",
    elementosComplementarios: ext?.elementos_complementarios ?? "",
    aptaExterior: ext?.apta_exterior ?? "",
    requisitosInstalacion: ext?.requisitos_instalacion ?? "",
    fijacionAcabado: ext?.fijacion_acabado ?? "",
    elementosAdicionales: ext?.elementos_adicionales ?? "",
    composicionFibras: ext?.composicion_fibras ?? "",
    tintesColoracion: ext?.tintes_coloracion ?? "",
    estructuraTejido: ext?.estructura_tejido ?? "",
    tipoArcilla: ext?.tipo_arcilla ?? "",
    metodoConformado: ext?.metodo_conformado ?? "",
    tratamientoSuperficie: ext?.tratamiento_superficie ?? "",
    tipoCoccion: ext?.tipo_coccion ?? "",
    naturalezaObra: ext?.naturaleza_obra ?? "",
    componentesEntregados: ext?.componentes_entregados ?? "",
    planPreservacionDigital: ext?.plan_preservacion_digital ?? "",
    instruccionesReinstalacion: ext?.instrucciones_reinstalacion ?? "",
    derechosExhibicion: ext?.derechos_exhibicion ?? "",
    duracionLoop: ext?.duracion_loop ?? "",
    especificacionesVideo: ext?.especificaciones_video ?? "",
    audioCanales: ext?.audio_canales ?? "",
    entornoLenguaje: ext?.entorno_lenguaje ?? "",
    hardwareRequerido: ext?.hardware_requerido ?? "",
    conectividad: ext?.conectividad ?? "",
    dimensionesEspaciales: ext?.dimensiones_espaciales ?? "",
    condicionesIluminacion: ext?.condiciones_iluminacion ?? "",
    acondicionamientoAcustico: ext?.acondicionamiento_acustico ?? "",
    equipamientoExhibicion: ext?.equipamiento_exhibicion ?? "",
  });
  const eraSeriada = Number(obra.es_seriada) === 1;
  const [esSeriada, setEsSeriada] = useState(eraSeriada);
  const eraSinLimite = Number(obra.sin_limite) === 1;
  const [sinLimite, setSinLimite] = useState(eraSinLimite);
  const [cantidadTotalEdiciones, setCantidadTotalEdiciones] = useState(() =>
    eraSeriada ? String(ejemplares.filter((ej) => ej.tipo === "edicion").length || 1) : "1",
  );
  const [hayPruebaAutor, setHayPruebaAutor] = useState(false);
  // Si la obra ya era seriada, arranca con la cantidad real que ya tiene
  // (para poder bajarla desde aca); si se esta por convertir de unica a
  // seriada recien ahora, arranca en "1" como valor inicial sugerido.
  const [cantidadPruebaAutor, setCantidadPruebaAutor] = useState(() =>
    String(ejemplares.filter((ej) => ej.tipo === "prueba_artista").length),
  );
  const [advertenciaPruebaAutorVista, setAdvertenciaPruebaAutorVista] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEscapeToDismiss(error, setError);
  const [confirmandoSalir, setConfirmandoSalir] = useState(false);

  // Snapshot de los valores con los que arranco el formulario, para poder
  // avisar antes de descartar cambios sin guardar al cancelar o cerrar con
  // Escape (mismo patron que VentaForm).
  const valoresInicialesRef = useRef(
    JSON.stringify({
      titulo,
      subtitulo,
      codigoInventario,
      anioPeriodo,
      regimenIngreso,
      historialProcedenciaExhibiciones,
      notas,
      artistaId,
      ubicacion,
      tags,
      categoriaObra,
      esSeriada,
      sinLimite,
      cantidadTotalEdiciones,
      hayPruebaAutor,
      cantidadPruebaAutor,
      fotografia,
      obraDetalle,
      conjunto,
    }),
  ).current;
  const isDirty =
    imageFile !== null ||
    removerImagen ||
    JSON.stringify({
      titulo,
      subtitulo,
      codigoInventario,
      anioPeriodo,
      regimenIngreso,
      historialProcedenciaExhibiciones,
      notas,
      artistaId,
      ubicacion,
      tags,
      categoriaObra,
      esSeriada,
      sinLimite,
      cantidadTotalEdiciones,
      hayPruebaAutor,
      cantidadPruebaAutor,
      fotografia,
      obraDetalle,
      conjunto,
    }) !== valoresInicialesRef;

  function handleCancelClick() {
    if (isDirty) {
      setConfirmandoSalir(true);
      return;
    }
    onCancel();
  }

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      // El cartel de error ya se cierra solo con su propio listener
      // (useEscapeToDismiss); si esta abierto, dejarlo a el en vez de
      // tambien intentar cerrar el formulario entero.
      if (error) return;
      if (confirmandoSalir) {
        setConfirmandoSalir(false);
        return;
      }
      handleCancelClick();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [error, confirmandoSalir, isDirty, onCancel]);

  const permiteCambiarSeriada = categoriaObra !== "ObraGrafica";
  const resultadoDeshacer = evaluarDeshacerSerie(
    ejemplares.map((ej) => ({ estado: ej.estado, tieneDatosCargados: tieneDatosCargados(ej) })),
  );
  const puedeDesconvertir = resultadoDeshacer.permitido;
  // Serie -> sin serie: solo cuentan las copias de la edicion (las pruebas de autor se conservan).
  const edicionesParaSinSerie = ejemplares.filter((ej) => ej.tipo === "edicion");
  const resultadoASinSerie = evaluarDeshacerSerie(
    edicionesParaSinSerie.map((ej) => ({ estado: ej.estado, tieneDatosCargados: tieneDatosCargados(ej) })),
  );
  const puedeASinSerie = resultadoASinSerie.permitido;
  const mensajeNoSePuedeASinSerie = resultadoASinSerie.permitido
    ? null
    : describirNoSePuedeDeshacerSerie(edicionesParaSinSerie, resultadoASinSerie.indicesBloqueantes, t, idioma);
  const mensajeNoSePuedeDeshacer = resultadoDeshacer.permitido
    ? null
    : describirNoSePuedeDeshacerSerie(ejemplares, resultadoDeshacer.indicesBloqueantes, t, idioma);
  const esSeriadaCalculada =
    categoriaObra === "ObraGrafica"
      ? obraDetalle.subtipo
        ? derivarEsSeriadaObraGrafica(obraDetalle.subtipo as SubtipoObraGrafica)
        : false
      : esSeriada;

  // Cantidad de ediciones (sin contar pruebas de artista) que tiene hoy la
  // serie. Solo permitimos bajarla desde aca, no subirla: para agregar mas
  // ediciones a una serie existente hay otras implicancias (numeracion ya
  // entregada, etc.) que no se cubren en este flujo.
  const cantidadEdicionesActual = ejemplares.filter((ej) => ej.tipo === "edicion").length;
  const nuevaCantidadEdicionesNum = Math.max(1, parseInt(cantidadTotalEdiciones, 10) || 1);
  const reduceEdiciones =
    eraSeriada && esSeriadaCalculada && nuevaCantidadEdicionesNum < cantidadEdicionesActual;
  const resultadoReducir = reduceEdiciones
    ? evaluarReducirSerie(
        ejemplares.map((ej) => ({
          tipo: ej.tipo as "edicion" | "prueba_artista",
          indice: ej.indice,
          estado: ej.estado,
          tieneDatosCargados: tieneDatosCargados(ej),
        })),
        nuevaCantidadEdicionesNum,
      )
    : null;
  const mensajeNoSePuedeReducir =
    resultadoReducir && !resultadoReducir.permitido
      ? describirNoSePuedeReducirSerie(ejemplares, resultadoReducir.indicesBloqueantes, t, idioma)
      : null;

  // Cantidad de pruebas de artista que ya tiene la serie. La pregunta de
  // "¿hay prueba de autor?" (hayPruebaAutor) solo aplica al convertir de
  // obra unica a seriada; si la obra ya era seriada, el campo de cantidad
  // directamente vale como la nueva cantidad (se puede bajar, igual que la
  // cantidad de ediciones).
  const cantidadPruebasArtistaActual = ejemplares.filter((ej) => ej.tipo === "prueba_artista").length;
  const mantieneUnica = !eraSeriada && !eraSinLimite && !esSeriadaCalculada && !sinLimite;
  const cantidadPruebaAutorNum = eraSeriada || eraSinLimite || mantieneUnica
    ? Math.max(0, parseInt(cantidadPruebaAutor, 10) || 0)
    : hayPruebaAutor
      ? Math.max(0, parseInt(cantidadPruebaAutor, 10) || 0)
      : 0;
  const excedePruebaAutor =
    !eraSeriada &&
    esSeriadaCalculada &&
    hayPruebaAutor &&
    cantidadPruebaAutorNum > nuevaCantidadEdicionesNum * 0.1 &&
    !advertenciaPruebaAutorVista;
  useEscapeToDismiss(excedePruebaAutor, () => setAdvertenciaPruebaAutorVista(true));
  const mantieneSinLimite = eraSinLimite && sinLimite && !esSeriadaCalculada;
  // Seriada que se pasa a sin serie: las pruebas de autor se pueden cambiar en el mismo paso.
  const aSinSerieConPruebas = eraSeriada && sinLimite && !esSeriadaCalculada;
  const gestionaPruebas = (eraSeriada && esSeriadaCalculada) || mantieneSinLimite || mantieneUnica || aSinSerieConPruebas;
  const reducePruebasAutor = gestionaPruebas && cantidadPruebaAutorNum < cantidadPruebasArtistaActual;
  // Se pasa cantidadEdicionesActual (sin cambios) como primer umbral para que
  // esta evaluacion, al reusar evaluarReducirSerie, no marque ninguna edicion
  // como bloqueante — solo interesan las pruebas de artista aca.
  const resultadoReducirPruebas = reducePruebasAutor
    ? evaluarReducirSerie(
        ejemplares.map((ej) => ({
          tipo: ej.tipo as "edicion" | "prueba_artista",
          indice: ej.indice,
          estado: ej.estado,
          tieneDatosCargados: tieneDatosCargados(ej),
        })),
        cantidadEdicionesActual,
        cantidadPruebaAutorNum,
      )
    : null;
  const mensajeNoSePuedeReducirPruebas =
    resultadoReducirPruebas && !resultadoReducirPruebas.permitido
      ? describirNoSePuedeReducirPruebasAutor(ejemplares, resultadoReducirPruebas.indicesBloqueantes, t, idioma)
      : null;

  useEffect(() => {
    return () => {
      if (imagePreviewUrlRef.current) URL.revokeObjectURL(imagePreviewUrlRef.current);
    };
  }, []);

  // Foco inicial en Titulo para que el usuario vea de entrada donde esta
  // parado (el cursor titilando), igual que en el alta de una obra nueva.
  useEffect(() => {
    tituloInputRef.current?.focus();
  }, []);

  function aplicarMetadataFotografia(metadata: ArchivoMetadata | null | undefined) {
    if (!metadata) return;
    setFotografia((prev) => ({
      ...prev,
      fechaCaptura: metadata.fechaCaptura ?? prev.fechaCaptura,
      softwareEdicion: metadata.software ?? prev.softwareEdicion,
      camara: metadata.camara ?? prev.camara,
      iso: metadata.iso ?? prev.iso,
      velocidadObturador: metadata.velocidadObturador ?? prev.velocidadObturador,
      diafragma: metadata.diafragma ?? prev.diafragma,
      distanciaFocal: metadata.distanciaFocal ?? prev.distanciaFocal,
    }));
    if (metadata.palabrasClave.length > 0) {
      setTags((prev) => [...prev, ...metadata.palabrasClave.filter((p) => !prev.includes(p))]);
    }
    // Solo se toma la calificacion del archivo si la obra todavia no tiene
    // ninguna: si ya la calificaste (desde las estrellas de la lista), volver
    // a elegir o corregir la ubicacion del archivo NUNCA debe pisarla.
    if (metadata.calificacion !== null && obra.calificacion === 0) {
      setCalificacionDesdeArchivo(metadata.calificacion);
    }
  }

  function handleImageChange(file: File | null) {
    setImageFile(file);
    setRemoverImagen(false);
    if (imagePreviewUrlRef.current) URL.revokeObjectURL(imagePreviewUrlRef.current);
    if (file) {
      const url = URL.createObjectURL(file);
      imagePreviewUrlRef.current = url;
      setImagePreviewUrl(url);
    } else {
      imagePreviewUrlRef.current = null;
      setImagePreviewUrl(null);
    }
  }

  function handleQuitarImagen() {
    if (imageFile) {
      handleImageChange(null);
    } else {
      setRemoverImagen(true);
    }
  }

  async function handleSubmit() {
    if (!titulo.trim()) {
      setSecciones((previo) => ({ ...previo, identificacion: true }));
      setError(t("obraForm.errorTituloRequerido"));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSave({
        titulo,
        subtitulo,
        codigoInventario,
        anioPeriodo,
        regimenIngreso,
        historialProcedenciaExhibiciones,
        notas,
        statement,
        notasEn,
        statementEn,
        ubicacion,
        enLightroom,
        conjunto,
        tags,
        categoria: categoriaObra,
        esSeriada: esSeriadaCalculada,
        sinLimite: sinLimite && !esSeriadaCalculada,
        cantidadTotalEdiciones: Math.max(1, parseInt(cantidadTotalEdiciones, 10) || 1),
        cantidadPruebaArtista: cantidadPruebaAutorNum,
        ext:
          categoriaObra === "Fotografia"
            ? {
                subtipo_fotografia: fotografia.subtipoFotografia,
                fecha_captura: fotografia.fechaCaptura,
                lugar_captura: fotografia.lugarCaptura,
                anio_edicion: fotografia.anioEdicion,
                software_edicion: fotografia.softwareEdicion,
                tecnica: fotografia.tecnica,
                dimensiones: fotografia.dimensiones,
                escala_por_tamanos: fotografia.escalaPorTamanos,
                serie_proyecto: fotografia.serieProyecto,
                clasificacion_positivado: fotografia.clasificacionPositivado,
                proceso_quimico_analogica: fotografia.procesoQuimicoAnalogica,
                viraje_conservacion: fotografia.virajeConservacion,
                formato_negativo: fotografia.formatoNegativo,
                estado_negativo: fotografia.estadoNegativo,
                formato_archivo_maestro: fotografia.formatoArchivoMaestro,
                espacio_color: fotografia.espacioColor,
                condiciones_custodia_archivo: fotografia.condicionesCustodiaArchivo,
                proceso_quimico_historicos: fotografia.procesoQuimicoHistoricos,
                preparacion_soporte: fotografia.preparacionSoporte,
                metales_sales: fotografia.metalesSales,
                pieza_unica_o_matriz: fotografia.piezaUnicaOMatriz,
                estructura_objeto: fotografia.estructuraObjeto,
                contenedor_estuche: fotografia.contenedorEstuche,
                incluye_copia_coleccionista: fotografia.incluyeCopiaColeccionista ? 1 : 0,
                detalle_copia_coleccionista: fotografia.detalleCopiaColeccionista,
                creditos_editoriales: fotografia.creditosEditoriales,
                isbn: fotografia.isbn,
                colofon: fotografia.colofon,
                camara: fotografia.camara,
                iso: fotografia.iso,
                velocidad_obturador: fotografia.velocidadObturador,
                diafragma: fotografia.diafragma,
                distancia_focal: fotografia.distanciaFocal,
                motor_ia: fotografia.motorIa,
                prompt_parametros: fotografia.promptParametros,
                flujo_generativo: fotografia.flujoGenerativo,
                intervencion_postproduccion: fotografia.intervencionPostproduccion,
                soporte_salida: fotografia.soporteSalida,
                declaracion_derechos_ia: fotografia.declaracionDerechosIa,
              }
            : {
                subtipo: obraDetalle.subtipo,
                tecnica_material: obraDetalle.tecnicaMaterial,
                soporte: obraDetalle.soporte,
                tecnica: obraDetalle.tecnica,
                dimensiones: obraDetalle.dimensiones,
                peso: obraDetalle.peso,
                fecha_creacion: obraDetalle.fechaCreacion,
                materiales_mixtura: obraDetalle.materialesMixtura,
                tipo_bastidor: obraDetalle.tipoBastidor,
                imprimacion_base: obraDetalle.imprimacionBase,
                profundidad_relieve: obraDetalle.profundidadRelieve,
                configuracion_panel: obraDetalle.configuracionPanel,
                estabilidad_capas: obraDetalle.estabilidadCapas,
                barniz_proteccion: obraDetalle.barnizProteccion,
                sensibilidad_ambiental: obraDetalle.sensibilidadAmbiental,
                estado_cantos: obraDetalle.estadoCantos,
                matriz_material: obraDetalle.matrizMaterial,
                matriz_estado: obraDetalle.matrizEstado,
                papel_marca: obraDetalle.papelMarca,
                papel_gramaje: obraDetalle.papelGramaje,
                papel_caracteristicas: obraDetalle.papelCaracteristicas,
                editor_publicador: obraDetalle.editorPublicador,
                materiales_principales: obraDetalle.materialesPrincipales,
                acabado_patina: obraDetalle.acabadoPatina,
                elementos_complementarios: obraDetalle.elementosComplementarios,
                apta_exterior: obraDetalle.aptaExterior,
                requisitos_instalacion: obraDetalle.requisitosInstalacion,
                fijacion_acabado: obraDetalle.fijacionAcabado,
                elementos_adicionales: obraDetalle.elementosAdicionales,
                composicion_fibras: obraDetalle.composicionFibras,
                tintes_coloracion: obraDetalle.tintesColoracion,
                estructura_tejido: obraDetalle.estructuraTejido,
                tipo_arcilla: obraDetalle.tipoArcilla,
                metodo_conformado: obraDetalle.metodoConformado,
                tratamiento_superficie: obraDetalle.tratamientoSuperficie,
                tipo_coccion: obraDetalle.tipoCoccion,
                naturaleza_obra: obraDetalle.naturalezaObra,
                componentes_entregados: obraDetalle.componentesEntregados,
                plan_preservacion_digital: obraDetalle.planPreservacionDigital,
                instrucciones_reinstalacion: obraDetalle.instruccionesReinstalacion,
                derechos_exhibicion: obraDetalle.derechosExhibicion,
                duracion_loop: obraDetalle.duracionLoop,
                especificaciones_video: obraDetalle.especificacionesVideo,
                audio_canales: obraDetalle.audioCanales,
                entorno_lenguaje: obraDetalle.entornoLenguaje,
                hardware_requerido: obraDetalle.hardwareRequerido,
                conectividad: obraDetalle.conectividad,
                dimensiones_espaciales: obraDetalle.dimensionesEspaciales,
                condiciones_iluminacion: obraDetalle.condicionesIluminacion,
                acondicionamiento_acustico: obraDetalle.acondicionamientoAcustico,
                equipamiento_exhibicion: obraDetalle.equipamientoExhibicion,
              },
        imageFile,
        removeImage: removerImagen,
        artistaId: artistaId ?? obra.artista_id,
        calificacion: calificacionDesdeArchivo ?? obra.calificacion,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  // Al abrir una seccion se cierran las demas; "Desplegar todo" las abre todas juntas.
  function alternarSeccion(clave: keyof typeof secciones, abierta: boolean) {
    setSecciones((previo) =>
      abierta
        ? (Object.fromEntries(Object.keys(previo).map((k) => [k, k === clave])) as typeof previo)
        : { ...previo, [clave]: false },
    );
  }

  // Los campos propios de cada categoria se reparten en secciones: cada una pide solo su grupo.
  function camposCategoria(grupo: GrupoCampos) {
    return categoriaObra === "Fotografia" ? (
      <FotografiaFields
        ubicacionPorPieza={conjunto?.imagen === "separadas"}
        grupo={grupo}
        value={fotografia}
        onChange={setFotografia}
        mostrarSoftwareEdicion={esRegistroPersonal}
        mostrarEsSeriada={false}
        ubicacion={ubicacion}
        enLightroom={enLightroom}
        onEnLightroomChange={setEnLightroom}
        onUbicacionChange={setUbicacion}
        onUbicacionMetadata={aplicarMetadataFotografia}
        mostrarUbicacion
        statement={statement}
        onStatementChange={setStatement}
      />
    ) : (
      <ObraDetalleFields
        grupo={grupo}
        categoria={categoriaObra}
        value={obraDetalle}
        onChange={setObraDetalle}
        mostrarEsSeriada={false}
        statement={statement}
        onStatementChange={setStatement}
      />
    );
  }

  // Titulo de la seccion de la ficha rigurosa: en fotografia digital es el archivo maestro.
  const tituloRigurosa = t(
    (categoriaObra === "Fotografia"
      ? fotografia.subtipoFotografia === "DigitalFineArt"
        ? "seccion.archivoMaestro"
        : `fields.fotografia.rigurosa${
            { AnalogicaClasica: "Analogica", ProcesosHistoricos: "Historicos", Fotolibros: "Fotolibros", Sintografia: "Sintografia" }[
              fotografia.subtipoFotografia as "AnalogicaClasica" | "ProcesosHistoricos" | "Fotolibros" | "Sintografia"
            ]
          }Legend`
      : `fields.${categoriaObra.charAt(0).toLowerCase()}${categoriaObra.slice(1)}.rigurosaLegend`) as TranslationKey,
  );

  return (
    <div className="obra-form" onKeyDown={focusNextOnEnter}>
      <div className="obra-edit-cabecera">
      <label className="obra-edit-imagen">
        {imagePreviewUrl ? (
          <ImagenObra conjunto={guardarConjunto(conjunto)} src={imagePreviewUrl} alt="" className="obra-edit-imagen-actual" />
        ) : (
          !removerImagen &&
          thumbnailUrl && (
            <button
              type="button"
              className="obra-detail-thumbnail-button"
              onClick={onShowFullImage}
              disabled={loadingFullImage}
            >
              <ImagenObra conjunto={guardarConjunto(conjunto)} src={thumbnailUrl} alt={obra.titulo} className="obra-edit-imagen-actual" />
            </button>
          )
        )}
        <div className="obra-edit-imagen-controles">
        {removerImagen && <p className="field-note">{t("obraDetail.imagenSeEliminara")}</p>}
        <div className="image-file-field-row">
          <span>
            {t("obraForm.imagenLabel")} <HelpIcon fieldKey="imagen_obra" />
          </span>
          <ImageFileField
            value={imageFile}
            onChange={(archivo) => {
              setConjunto((previo) => previo && { ...previo, recortes: undefined });
              handleImageChange(archivo);
            }}
            hasImage={!removerImagen && !!thumbnailUrl}
          />
          {(imageFile || thumbnailUrl) &&
            (!removerImagen ? (
              <button type="button" onClick={handleQuitarImagen}>
                {t("obraDetail.quitarImagen")}
              </button>
            ) : (
              <button type="button" onClick={() => setRemoverImagen(false)}>
                {t("obraDetail.deshacerQuitarImagen")}
              </button>
            ))}
        </div>
        </div>
      </label>

      <ConjuntoFields enLightroom={enLightroom}
        value={conjunto}
        onChange={setConjunto}
        onImagen={handleImageChange}
        imagenGuardada={removerImagen ? null : obra.imagen_alta_resolucion_path}
      />

      <div className="seccion-plegable-acciones">
        <button
          type="button"
          className="secondary"
          onClick={() => {
            const todasAbiertas = Object.values(secciones).every(Boolean);
            setSecciones({
              identificacion: !todasAbiertas,
              clasificacion: !todasAbiertas,
              creacion: !todasAbiertas,
              rigurosa: !todasAbiertas,
              edicion: !todasAbiertas,
              textos: !todasAbiertas,
            });
          }}
        >
          {Object.values(secciones).every(Boolean) ? t("seccion.plegarTodo") : t("seccion.desplegarTodo")}
        </button>
      </div>
      </div>
      <NotaObligatorios />
      <SeccionPlegable
        titulo={t("seccion.identificacion")}
        abierta={secciones.identificacion}
        onCambiar={(abierta) => alternarSeccion("identificacion", abierta)}
      >
      <label>
        {t("obraForm.codigoInventarioLabel")} <HelpIcon fieldKey="codigo_inventario" />
        <input type="text" value={codigoInventario} onChange={(e) => setCodigoInventario(e.target.value)} />
      </label>

      <label>
        {t("obraForm.tituloLabel")} <Obligatorio />
        <input ref={tituloInputRef} type="text" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      </label>

      <div className="venta-form-row-2 fila-alineada-abajo">
        <label>
          {t("obraForm.subtituloLabel")} <HelpIcon fieldKey="subtitulo" />
          <input type="text" value={subtitulo} onChange={(e) => setSubtitulo(e.target.value)} />
        </label>

        <label>
          {t("obraForm.anioPeriodoLabel")} <HelpIcon fieldKey="anio_periodo" />
          <input type="text" value={anioPeriodo} onChange={(e) => setAnioPeriodo(e.target.value)} />
        </label>
      </div>

      {!esRegistroPersonal && (
        <label>
          {t("obraForm.regimenIngresoLabel")} <HelpIcon fieldKey="regimen_ingreso" />
          <select value={regimenIngreso} onChange={(e) => setRegimenIngreso(e.target.value)}>
            <option value="">—</option>
            <option value="ConsignacionTaller">{t("obraForm.regimenIngresoConsignacionTaller")}</option>
            <option value="DepositoColeccionPrivada">
              {t("obraForm.regimenIngresoDepositoColeccionPrivada")}
            </option>
            <option value="CompraFirmeGaleria">{t("obraForm.regimenIngresoCompraFirmeGaleria")}</option>
          </select>
        </label>
      )}

      {!esRegistroPersonal && (
        <label>
          {t("obraForm.artistaLabel")} <Obligatorio />
          <ArtistaSelector value={artistaId} onChange={setArtistaId} />
        </label>
      )}

      </SeccionPlegable>

      <SeccionPlegable
        titulo={t("seccion.clasificacion")}
        abierta={secciones.clasificacion}
        onCambiar={(abierta) => alternarSeccion("clasificacion", abierta)}
      >
      <label>
        {t("obraForm.categoriaLabel")} <Obligatorio /> <HelpIcon fieldKey="categoria_obra" />
        <select value={categoriaObra} onChange={(e) => setCategoriaObra(e.target.value as CategoriaObra)}>
          <option value="Fotografia">{t("fields.fotografia.legend")}</option>
          <option value="Pintura">{t("fields.pintura.legend")}</option>
          <option value="ObraGrafica">{t("fields.obraGrafica.legend")}</option>
          <option value="Escultura">{t("fields.escultura.legend")}</option>
          <option value="Dibujo">{t("fields.dibujo.legend")}</option>
          <option value="TextilCeramica">{t("fields.textilCeramica.legend")}</option>
          <option value="NuevosMedios">{t("fields.nuevosMedios.legend")}</option>
        </select>
      </label>

      {camposCategoria("clasificacion")}
      </SeccionPlegable>

      <SeccionPlegable
        titulo={t(categoriaObra === "Fotografia" ? "seccion.captura" : "seccion.creacion")}
        abierta={secciones.creacion}
        onCambiar={(abierta) => alternarSeccion("creacion", abierta)}
      >
      {camposCategoria("creacion")}
      </SeccionPlegable>

      <SeccionPlegable
        titulo={tituloRigurosa}
        abierta={secciones.rigurosa}
        onCambiar={(abierta) => alternarSeccion("rigurosa", abierta)}
      >
      {camposCategoria("rigurosa")}
      </SeccionPlegable>

      <SeccionPlegable
        titulo={t("seccion.edicion")}
        abierta={secciones.edicion}
        onCambiar={(abierta) => alternarSeccion("edicion", abierta)}
      >
      {camposCategoria("edicion")}
      {categoriaObra === "ObraGrafica" && (
        <>
          {eraSeriada && !esSeriadaCalculada && !puedeDesconvertir && (
            <p className="field-note">{mensajeNoSePuedeDeshacer}</p>
          )}
          {!eraSeriada && esSeriadaCalculada && (
            <>
              <label className="cantidad-ediciones-compacta">
                {t("obraForm.cantidadEdicionesLabel")} <Obligatorio /> <span className="cantidad-ediciones-ayuda"><HelpIcon fieldKey="pruebas_artista" /></span>
                <input
                  type="number"
                  min={1}
                  value={cantidadTotalEdiciones}
                  onChange={(e) => setCantidadTotalEdiciones(e.target.value)}
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={hayPruebaAutor}
                  onChange={(e) => {
                    setHayPruebaAutor(e.target.checked);
                    if (e.target.checked && !(parseInt(cantidadPruebaAutor, 10) > 0)) setCantidadPruebaAutor("1");
                    setAdvertenciaPruebaAutorVista(false);
                  }}
                />
                {t("obraForm.hayPruebaAutorLabel")} <HelpIcon fieldKey="pruebas_artista" />
              </label>
              {hayPruebaAutor && (
                <label className="cantidad-ediciones-compacta">
                  {t("obraForm.cantidadPruebaAutorLabel")}
                  <input
                    type="number"
                    min={0}
                    value={cantidadPruebaAutor}
                    onChange={(e) => {
                      setCantidadPruebaAutor(e.target.value);
                      setAdvertenciaPruebaAutorVista(true);
                    }}
                    onBlur={() => setAdvertenciaPruebaAutorVista(true)}
                  />
                </label>
              )}
              {excedePruebaAutor && (
                <p className="warning" role="alert">
                  ⚠️ {t("obraForm.advertenciaPruebaAutor")}
                </p>
              )}
            </>
          )}
          {eraSeriada && esSeriadaCalculada && (
            <>
              <label className="cantidad-ediciones-compacta">
                {t("obraForm.cantidadEdicionesLabel")} <Obligatorio /> <span className="cantidad-ediciones-ayuda"><HelpIcon fieldKey="pruebas_artista" /></span>
                <input
                  type="number"
                  min={1}
                  max={cantidadEdicionesActual}
                  value={cantidadTotalEdiciones}
                  onChange={(e) => setCantidadTotalEdiciones(e.target.value)}
                />
              </label>
              {reduceEdiciones && (
                <p className={mensajeNoSePuedeReducir ? "error" : "field-note"} role={mensajeNoSePuedeReducir ? "alert" : undefined}>
                  {mensajeNoSePuedeReducir ??
                    t("obraDetail.reducirSerieAviso", {
                      desde: nuevaCantidadEdicionesNum + 1,
                      hasta: cantidadEdicionesActual,
                    })}
                </p>
              )}
              <label className="cantidad-ediciones-compacta">
                {t("obraForm.cantidadPruebaAutorLabel")} <HelpIcon fieldKey="pruebas_artista" />
                <input
                  type="number"
                  min={0}
                  value={cantidadPruebaAutor}
                  onChange={(e) => setCantidadPruebaAutor(e.target.value)}
                />
              </label>
              {reducePruebasAutor && (
                <p
                  className={mensajeNoSePuedeReducirPruebas ? "error" : "field-note"}
                  role={mensajeNoSePuedeReducirPruebas ? "alert" : undefined}
                >
                  {mensajeNoSePuedeReducirPruebas ??
                    t("obraDetail.reducirPruebasAutorAviso", {
                      desde: cantidadPruebaAutorNum + 1,
                      hasta: cantidadPruebasArtistaActual,
                    })}
                </p>
              )}
            </>
          )}
          {obraDetalle.subtipo && (
            <p className="field-note">
              {t("fields.pintura.esSeriadaPrefix")} <strong>{esSeriadaCalculada ? t("common.yes") : t("common.no")}</strong>{" "}
              {t("fields.pintura.esSeriadaSuffix")} <HelpIcon fieldKey="es_seriada" />
            </p>
          )}
        </>
      )}

      {permiteCambiarSeriada && (
        <>
          <div className="serie-checkbox-cantidad-fila">
            <div className="radio-row">
              <label>
                <input
                  type="radio"
                  name="modalidadObraEdicion"
                  checked={!esSeriada && !sinLimite}
                  disabled={(eraSeriada || eraSinLimite) && !puedeDesconvertir}
                  onChange={() => {
                    setEsSeriada(false);
                    setSinLimite(false);
                  }}
                />
                {t("obraForm.obraUnicaOpcion")}
              </label>
              <label>
                <input
                  type="radio"
                  name="modalidadObraEdicion"
                  checked={esSeriada}
                  disabled={eraSinLimite && !puedeDesconvertir}
                  onChange={() => {
                    setEsSeriada(true);
                    setSinLimite(false);
                  }}
                />
                {t("obraForm.obraSeriadaOpcion")}
              </label>
              <label>
                <input
                  type="radio"
                  name="modalidadObraEdicion"
                  checked={sinLimite && !esSeriada}
                  disabled={eraSeriada && !puedeASinSerie}
                  onChange={() => {
                    setEsSeriada(false);
                    setSinLimite(true);
                  }}
                />
                {t("obraForm.obraSinSerieOpcion")}
              </label>
              <HelpIcon fieldKey="es_seriada" />
            </div>
            {(mantieneSinLimite || mantieneUnica || aSinSerieConPruebas) && (
              <>
                <label className="cantidad-ediciones-compacta">
                  {t("obraForm.cantidadPruebaAutorLabel")} <HelpIcon fieldKey="pruebas_artista" />
                  <input
                    type="number"
                    min={0}
                    value={cantidadPruebaAutor}
                    onChange={(e) => setCantidadPruebaAutor(e.target.value)}
                  />
                </label>
                {reducePruebasAutor && (
                  <p
                    className={mensajeNoSePuedeReducirPruebas ? "error" : "field-note"}
                    role={mensajeNoSePuedeReducirPruebas ? "alert" : undefined}
                  >
                    {mensajeNoSePuedeReducirPruebas ??
                      t("obraDetail.reducirPruebasAutorAviso", {
                        desde: cantidadPruebaAutorNum + 1,
                        hasta: cantidadPruebasArtistaActual,
                      })}
                  </p>
                )}
              </>
            )}
            {!eraSeriada && esSeriada && (
              <label className="cantidad-ediciones-compacta">
                {t("obraForm.cantidadEdicionesLabel")} <Obligatorio /> <span className="cantidad-ediciones-ayuda"><HelpIcon fieldKey="pruebas_artista" /></span>
                <input
                  type="number"
                  min={1}
                  value={cantidadTotalEdiciones}
                  onChange={(e) => setCantidadTotalEdiciones(e.target.value)}
                />
              </label>
            )}
            {eraSeriada && esSeriada && (
              <label className="cantidad-ediciones-compacta">
                {t("obraForm.cantidadEdicionesLabel")} <Obligatorio /> <span className="cantidad-ediciones-ayuda"><HelpIcon fieldKey="pruebas_artista" /></span>
                <input
                  type="number"
                  min={1}
                  max={cantidadEdicionesActual}
                  value={cantidadTotalEdiciones}
                  onChange={(e) => setCantidadTotalEdiciones(e.target.value)}
                />
              </label>
            )}
          </div>
          {(eraSeriada || eraSinLimite) && !puedeDesconvertir && (
            <p className="field-note">{mensajeNoSePuedeDeshacer}</p>
          )}
          {eraSeriada && !puedeASinSerie && <p className="field-note">{mensajeNoSePuedeASinSerie}</p>}
          {eraSeriada && puedeASinSerie && sinLimite && !esSeriada && (
            <p className="field-note">{t("obraDetail.seriadaASinSerieNota")}</p>
          )}
          {!eraSeriada && esSeriada && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={hayPruebaAutor}
                  onChange={(e) => {
                    setHayPruebaAutor(e.target.checked);
                    if (e.target.checked && !(parseInt(cantidadPruebaAutor, 10) > 0)) setCantidadPruebaAutor("1");
                    setAdvertenciaPruebaAutorVista(false);
                  }}
                />
                {t("obraForm.hayPruebaAutorLabel")} <HelpIcon fieldKey="pruebas_artista" />
              </label>
              {hayPruebaAutor && (
                <label className="cantidad-ediciones-compacta">
                  {t("obraForm.cantidadPruebaAutorLabel")}
                  <input
                    type="number"
                    min={0}
                    value={cantidadPruebaAutor}
                    onChange={(e) => {
                      setCantidadPruebaAutor(e.target.value);
                      setAdvertenciaPruebaAutorVista(true);
                    }}
                    onBlur={() => setAdvertenciaPruebaAutorVista(true)}
                  />
                </label>
              )}
              {excedePruebaAutor && (
                <p className="warning" role="alert">
                  ⚠️ {t("obraForm.advertenciaPruebaAutor")}
                </p>
              )}
            </>
          )}
          {eraSeriada && esSeriada && (
            <>
              {reduceEdiciones && (
                <p className={mensajeNoSePuedeReducir ? "error" : "field-note"} role={mensajeNoSePuedeReducir ? "alert" : undefined}>
                  {mensajeNoSePuedeReducir ??
                    t("obraDetail.reducirSerieAviso", {
                      desde: nuevaCantidadEdicionesNum + 1,
                      hasta: cantidadEdicionesActual,
                    })}
                </p>
              )}
              <label className="cantidad-ediciones-compacta">
                {t("obraForm.cantidadPruebaAutorLabel")} <HelpIcon fieldKey="pruebas_artista" />
                <input
                  type="number"
                  min={0}
                  value={cantidadPruebaAutor}
                  onChange={(e) => setCantidadPruebaAutor(e.target.value)}
                />
              </label>
              {reducePruebasAutor && (
                <p
                  className={mensajeNoSePuedeReducirPruebas ? "error" : "field-note"}
                  role={mensajeNoSePuedeReducirPruebas ? "alert" : undefined}
                >
                  {mensajeNoSePuedeReducirPruebas ??
                    t("obraDetail.reducirPruebasAutorAviso", {
                      desde: cantidadPruebaAutorNum + 1,
                      hasta: cantidadPruebasArtistaActual,
                    })}
                </p>
              )}
            </>
          )}
        </>
      )}

      {/* Tamaño de referencia de la edicion: solo tiene sentido si es seriada (una obra unica ya
          tiene el tamaño de su unico ejemplar, mas abajo). En Fotografia se pregunta antes si la
          edicion es uniforme en tamaño. */}
      {(categoriaObra === "ObraGrafica" ? esSeriadaCalculada : esSeriada) && categoriaObra === "Fotografia" && (
        <label>
          {t("fields.fotografia.escalaPorTamanosLabel")} <HelpIcon fieldKey="escala_por_tamanos" />
          <select
            value={fotografia.escalaPorTamanos}
            onChange={(e) => setFotografia((prev) => ({ ...prev, escalaPorTamanos: e.target.value }))}
          >
            <option value="">—</option>
            <option value="Si">{t("common.yes")}</option>
            <option value="No">{t("common.no")}</option>
          </select>
        </label>
      )}
      {(categoriaObra === "ObraGrafica" ? esSeriadaCalculada : esSeriada) &&
        categoriaObra === "Fotografia" &&
        fotografia.escalaPorTamanos === "No" && !conjunto && (
          <label>
            {t("fields.fotografia.dimensiones")} <HelpIcon fieldKey="dimensiones_fotografia" />
            <input
              type="text"
              value={fotografia.dimensiones}
              onChange={(e) => setFotografia((prev) => ({ ...prev, dimensiones: e.target.value }))}
            />
          </label>
        )}
      {(categoriaObra === "ObraGrafica" ? esSeriadaCalculada : esSeriada) && categoriaObra !== "Fotografia" && !conjunto && (
        <label>
          {t("field.dimensiones")}
          <input
            type="text"
            value={obraDetalle.dimensiones}
            onChange={(e) => setObraDetalle((prev) => ({ ...prev, dimensiones: e.target.value }))}
          />
        </label>
      )}
      </SeccionPlegable>

      <SeccionPlegable
        titulo={t(esRegistroPersonal ? "seccion.textos" : "seccion.textosGaleria")}
        abierta={secciones.textos}
        onCambiar={(abierta) => alternarSeccion("textos", abierta)}
      >
      {camposCategoria("statement")}
      <label>
        {t("obraForm.statementEnLabel")} <HelpIcon fieldKey="statement_en" />
        <AreaDeTexto rows={3} value={statementEn} onChange={(e) => setStatementEn(e.target.value)} />
      </label>
      {!esRegistroPersonal && (
        <label>
          {t("obraForm.historialProcedenciaExhibicionesLabel")}{" "}
          <HelpIcon fieldKey="historial_procedencia_exhibiciones" />
          <AreaDeTexto
            rows={3}
            value={historialProcedenciaExhibiciones}
            onChange={(e) => setHistorialProcedenciaExhibiciones(e.target.value)}
          />
        </label>
      )}

      <label>
          {t("obraForm.notasLabel")}
        {" "}
        <HelpIcon fieldKey="notas_obra" />
        <AreaDeTexto rows={3} value={notas} onChange={(e) => setNotas(e.target.value)} />
      </label>

      <label>
        {t("obraForm.notasEnLabel")} <HelpIcon fieldKey="notas_obra_en" />
        <AreaDeTexto rows={3} value={notasEn} onChange={(e) => setNotasEn(e.target.value)} />
      </label>

      <div className="campo-con-ayuda">
        {t("obraForm.etiquetasLabel")} <HelpIcon fieldKey="etiquetas_obra" />
        <div data-sin-conteo>
          <TagPicker value={tags} onChange={setTags} />
        </div>
      </div>
      </SeccionPlegable>

      <div className="obra-form-barra">
      {confirmandoSalir ? (
        <>
          <p className="warning" role="alert">
            ⚠️ {t("obraDetail.confirmarSalirPregunta")}
          </p>
          <div className="obra-form-saved-actions">
            <button type="button" onClick={onCancel}>
              {t("obraDetail.confirmarSalirBoton")}
            </button>
            <button type="button" onClick={() => setConfirmandoSalir(false)}>
              {t("obraDetail.seguirEditando")}
            </button>
          </div>
        </>
      ) : (
        <div className="obra-form-saved-actions">
          <button type="button" onClick={handleSubmit} disabled={submitting}>
            {submitting ? t("common.saving") : t("obraDetail.guardarCambios")}
          </button>
          <button type="button" onClick={handleCancelClick} disabled={submitting}>
            {t("common.cancel")}
          </button>
        </div>
      )}

      {error && (
        <p className="error" role="alert">
          ⚠️ {t("obraForm.errorNoSePudoGuardar", { error })}
        </p>
      )}
      </div>
    </div>
  );
}

/** En qué está el cobro de una venta o reserva, en el renglón de la copia. */
function ResumenPagosVenta({ venta }: { venta: VentaRow }) {
  const { t } = useLanguage();
  const r = resumirPagos(
    venta.pagos,
    {
      valorVenta: venta.valor_venta,
      moneda: venta.moneda,
      modalidad: venta.modalidad_pago,
      recargoPorcentaje: venta.recargo_porcentaje,
    },
    todayISO(),
  );
  const partes = [
    t("pagos.resumenCobrado", { cobrado: formatImporte(venta.moneda, r.cobrado), total: formatImporte(venta.moneda, r.total) }),
  ];
  if (r.cuotas > 0) partes.push(t("pagos.resumenCuotas", { n: r.cuotasCobradas, total: r.cuotas }));
  if (r.saldo > 0) partes.push(`${t("pagos.saldo")}: ${formatImporte(venta.moneda, r.saldo)}`);
  if (r.proximoVencimiento && r.vencidos === 0) {
    partes.push(t("pagos.proximoVencimiento", { fecha: formatFechaDDMMYYYY(r.proximoVencimiento) }));
  }
  return (
    <span>
      {partes.join(" · ")}
      {r.vencidos > 0 && (
        <>
          {" · "}
          <span className="pago-aviso-vencido">{t("pagos.resumenVencidos", { n: r.vencidos })}</span>
        </>
      )}
    </span>
  );
}

function EjemplarRowView({
  conjuntoTexto,
  obraId,
  recorrido,
  ejemplar,
  categoria,
  esFotografiaDigital,
  esFotografiaDigitalOSintografia,
  venta,
  esGaleria,
  editing,
  onEdit,
  onCancelEdit,
  onSave,
  onVender,
  onEditarVenta,
  onAnularVenta,
  onConfirmarVenta,
  anulando,
  onAbrirInformes,
  onEliminar,
  onAbrirCertificado,
  abriendoCertificado,
}: {
  conjuntoTexto: string | null;
  obraId: number;
  /** Marca los botones de esta copia para el recorrido de ayuda de la ficha (solo la primera). */
  recorrido?: boolean;
  ejemplar: EjemplarRow;
  categoria: CategoriaObra;
  esFotografiaDigital: boolean;
  esFotografiaDigitalOSintografia: boolean;
  venta: VentaRow | undefined;
  esGaleria: boolean;
  editing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSave: (fields: {
    estado: string;
    fechaImpresion: string;
    tipoImpresion: string;
    soporteImpresion: string;
    tipoTintas: string;
    tallerImpresion: string;
    ubicacionActual: string;
    dimensiones: string;
    tipoEnmarcado: string;
    tamanoFinalEnmarcado: string;
    ubicacionFirma: string;
    selloSecoHolograma: string;
    fechaLimite: string;
    fechaSalida: string;
    notas: string;
    precioVenta: string;
    monedaVenta: string;
    coaNumero: string;
    coaEmisor: string;
    coaFecha: string;
    valorSeguro: string;
    monedaSeguro: string;
    vidrioProteccionFrontal: string;
    sistemaCuelgue: string;
    coaSistemaSeguridad: string;
    informeConservacion: string;
    dimensionesSoporteCompleto: string;
    peso: string;
    tipoFirma: string;
    clasificacionPruebaEspecial: string;
    instruccionesManipulacion: string;
    adhesivosMontaje: string;
    inscripcionesAnotaciones: string;
    costos: CostosCopia;
  }) => void;
  onVender: () => void;
  onEditarVenta: (venta: VentaRow) => void;
  onAnularVenta: (venta: VentaRow, nuevoEstado: string) => void;
  onConfirmarVenta: (venta: VentaRow) => void;
  anulando: boolean;
  onAbrirInformes: () => void;
  /** Obra sin serie: pide eliminar esta copia. Devuelve el motivo si no se puede (se muestra en la propia copia). */
  onEliminar?: () => string | null;
  /** Abre la pantalla del certificado de autenticidad (solo se ofrece si la copia tiene venta). */
  onAbrirCertificado: () => void;
  abriendoCertificado: boolean;
}) {
  const { t } = useLanguage();
  const [estado, setEstado] = useState(ejemplar.estado);
  const [estadoTrasAnular, setEstadoTrasAnular] = useState("en_stock");
  const [fechaImpresion, setFechaImpresion] = useState(ejemplar.fecha_impresion ?? "");
  const [tipoImpresion, setTipoImpresion] = useState(ejemplar.tipo_impresion ?? "");
  const [soporteImpresion, setSoporteImpresion] = useState(ejemplar.soporte_impresion ?? "");
  const [tipoTintas, setTipoTintas] = useState(ejemplar.tipo_tintas ?? "");
  const [tallerImpresion, setTallerImpresion] = useState(ejemplar.taller_impresion ?? "");
  const [ubicacionActual, setUbicacionActual] = useState(ejemplar.ubicacion_actual ?? "");
  const [dimensiones, setDimensiones] = useState(ejemplar.dimensiones ?? "");
  const [tipoEnmarcado, setTipoEnmarcado] = useState(ejemplar.tipo_enmarcado ?? "");
  const [tamanoFinalEnmarcado, setTamanoFinalEnmarcado] = useState(ejemplar.tamano_final_enmarcado ?? "");
  const [ubicacionFirma, setUbicacionFirma] = useState(ejemplar.ubicacion_firma ?? "");
  const [selloSecoHolograma, setSelloSecoHolograma] = useState(ejemplar.sello_seco_holograma ?? "");
  const [fechaLimite, setFechaLimite] = useState(ejemplar.fecha_limite ?? "");
  const [fechaSalida, setFechaSalida] = useState(ejemplar.fecha_salida ?? "");
  const [notas, setNotas] = useState(ejemplar.notas ?? "");
  const [precioVenta, setPrecioVenta] = useState(ejemplar.precio_venta != null ? String(ejemplar.precio_venta) : "");
  const [monedaVenta, setMonedaVenta] = useState(ejemplar.moneda_venta ?? "ARS");
  const [coaNumero, setCoaNumero] = useState(ejemplar.coa_numero ?? "");
  const [coaEmisor, setCoaEmisor] = useState(ejemplar.coa_emisor ?? "");
  const [coaFecha, setCoaFecha] = useState(ejemplar.coa_fecha ?? "");
  const [valorSeguro, setValorSeguro] = useState(ejemplar.valor_seguro != null ? String(ejemplar.valor_seguro) : "");
  const [monedaSeguro, setMonedaSeguro] = useState(ejemplar.moneda_seguro ?? "ARS");
  const [vidrioProteccionFrontal, setVidrioProteccionFrontal] = useState(
    ejemplar.vidrio_proteccion_frontal ?? "",
  );
  const [sistemaCuelgue, setSistemaCuelgue] = useState(ejemplar.sistema_cuelgue ?? "");
  const [coaSistemaSeguridad, setCoaSistemaSeguridad] = useState(ejemplar.coa_sistema_seguridad ?? "");
  const [informeConservacion, setInformeConservacion] = useState(ejemplar.informe_conservacion ?? "");
  const [dimensionesSoporteCompleto, setDimensionesSoporteCompleto] = useState(
    ejemplar.dimensiones_soporte_completo ?? "",
  );
  const [peso, setPeso] = useState(ejemplar.peso ?? "");
  const [tipoFirma, setTipoFirma] = useState(ejemplar.tipo_firma ?? "");
  const [clasificacionPruebaEspecial, setClasificacionPruebaEspecial] = useState(
    ejemplar.clasificacion_prueba_especial ?? "",
  );
  const [instruccionesManipulacion, setInstruccionesManipulacion] = useState(
    ejemplar.instrucciones_manipulacion ?? "",
  );
  const [adhesivosMontaje, setAdhesivosMontaje] = useState(ejemplar.adhesivos_montaje ?? "");
  const [inscripcionesAnotaciones, setInscripcionesAnotaciones] = useState(
    ejemplar.inscripciones_anotaciones ?? "",
  );
  const [costos, setCostos] = useState<CostosCopia>(costosCopiaDeFila(ejemplar));
  const esFotografia = categoria === "Fotografia";
  const esObraGrafica = categoria === "ObraGrafica";
  const esEscultura = categoria === "Escultura";
  const esDibujo = categoria === "Dibujo";
  const esTextilCeramica = categoria === "TextilCeramica";
  const permiteEnmarcado =
    categoria === "Fotografia" || categoria === "Pintura" || categoria === "ObraGrafica" || categoria === "Dibujo";
  const [ventaBloqueada, setVentaBloqueada] = useState<string | null>(null);
  useEscapeToDismiss(ventaBloqueada, setVentaBloqueada);
  const [confirmingAnular, setConfirmingAnular] = useState(false);
  useEscapeToDismiss(confirmingAnular, () => setConfirmingAnular(false));

  function handleVenderClick() {
    const faltantes: string[] = [];
    if (!ejemplar.fecha_impresion) faltantes.push(t("obraDetail.faltaFechaImpresion"));
    if (!ejemplar.soporte_impresion) faltantes.push(t("obraDetail.faltaSoporteImpresion"));
    if (faltantes.length > 0) {
      setVentaBloqueada(
        t("obraDetail.errorFaltanDatosImpresion", {
          numero: ejemplar.numero,
          faltantes: faltantes.join(t("common.y")),
        }),
      );
      return;
    }
    setVentaBloqueada(null);
    onVender();
  }

  if (editing) {
    return (
      <div className="ejemplar-row ejemplar-row-editing" onKeyDown={focusNextOnEnter}>
        <strong>
          {ejemplar.numero}
          
        </strong>
        <label>
          <span className="field-label">
            {t("obraDetail.estadoLabel")} <HelpIcon fieldKey="estado_ejemplar" />
          </span>
          <select
            value={estado}
            onChange={(e) => {
              const nuevo = e.target.value;
              setEstado(nuevo);
              // Al darla de baja ahora se propone la fecha de hoy; si ya estaba de baja sin fecha, no se inventa una.
              if (esTipoSalida(nuevo) && !esTipoSalida(estado) && !esTipoSalida(ejemplar.estado)) setFechaSalida(todayISO());
            }}
            disabled={!!venta}
          >
            <option value="disponible">{t("estado.disponible")}</option>
            <option value="en_stock">{t("estado.en_stock")}</option>
            <option value="reservada" disabled={!venta}>
              {t("estado.reservada")}
            </option>
            <option value="exhibicion">{t("estado.exhibicion")}</option>
            <option value="vendida" disabled={!venta}>
              {t("estado.vendida")}
            </option>
            <option value="donada" disabled={!venta}>
              {t("estado.donada")}
            </option>
            <option value="obsequiada" disabled={!venta}>
              {t("estado.obsequiada")}
            </option>
            <option value="consignacion">{t("estado.consignacion")}</option>
            <option value="en_produccion">{t("estado.en_produccion")}</option>
            <option value="coleccion_autor">{t("estado.coleccion_autor")}</option>
            <option value="descartada">{t("estado.descartada")}</option>
            <option value="destruida">{t("estado.destruida")}</option>
          </select>
        </label>
        {venta && <p className="field-note">{t("obraDetail.estadoBloqueadoPorVenta")}</p>}
        {!venta && <p className="field-note">{t("obraDetail.estadoVendidaReservadaRequiereVenta")}</p>}
        {(estado === "exhibicion" || estado === "consignacion") && (
          <label>
            <span className="field-label">
              {t("obraDetail.fechaLimiteLabel")} <HelpIcon fieldKey="fecha_limite_ejemplar" />{" "}
              <BotonCalendario valorIso={fechaLimite} onChangeIso={setFechaLimite} />
            </span>
            <CampoFecha valorIso={fechaLimite} onChangeIso={setFechaLimite} />
          </label>
        )}
        {!venta && esTipoSalida(estado) && (
          <label>
            <span className="field-label">
              {t("obraDetail.fechaSalidaLabel")} <HelpIcon fieldKey="fecha_salida_ejemplar" />{" "}
              <BotonCalendario valorIso={fechaSalida} onChangeIso={setFechaSalida} />
            </span>
            <CampoFecha valorIso={fechaSalida} onChangeIso={setFechaSalida} />
          </label>
        )}
        <label>
          <span className="field-label">
            {t("obraDetail.fechaImpresion")} <BotonCalendario valorIso={fechaImpresion} onChangeIso={setFechaImpresion} />
          </span>
          <CampoFecha valorIso={fechaImpresion} onChangeIso={setFechaImpresion} />
        </label>
        {(esFotografiaDigital || esObraGrafica) && (
          <label>
            <span className="field-label">{t("obraDetail.tipoImpresionLabel")}</span>
            <input type="text" value={tipoImpresion} onChange={(e) => setTipoImpresion(e.target.value)} />
          </label>
        )}
        <label>
          <span className="field-label">{t("obraDetail.soporteImpresion")}</span>
          <input type="text" value={soporteImpresion} onChange={(e) => setSoporteImpresion(e.target.value)} />
        </label>
        {(esFotografiaDigitalOSintografia || esObraGrafica) && (
          <label>
            <span className="field-label">
              {t("obraDetail.tipoTintasLabel")} <HelpIcon fieldKey="tipo_tintas" />
            </span>
            <input type="text" value={tipoTintas} onChange={(e) => setTipoTintas(e.target.value)} />
          </label>
        )}
        {leerConjunto(conjuntoTexto) ? (
          <MedidasDeCopia conjunto={leerConjunto(conjuntoTexto)!} value={dimensiones} onChange={setDimensiones} />
        ) : (
          <label>
            <span className="field-label">{t("obraDetail.tamanoEjemplarLabel")}</span>
            <input type="text" value={dimensiones} onChange={(e) => setDimensiones(e.target.value)} />
          </label>
        )}
        {(esFotografia || esObraGrafica || esEscultura || esDibujo) && (
          <>
            <label>
              <span className="field-label">
                {t("obraDetail.dimensionesSoporteCompletoLabel")}{" "}
                <HelpIcon fieldKey="dimensiones_soporte_completo" />
              </span>
              <input
                type="text"
                value={dimensionesSoporteCompleto}
                onChange={(e) => setDimensionesSoporteCompleto(e.target.value)}
              />
            </label>
            <label>
              <span className="field-label">
                {t("obraDetail.pesoLabel")} <HelpIcon fieldKey="peso_ejemplar" />
              </span>
              <input type="text" value={peso} onChange={(e) => setPeso(e.target.value)} />
            </label>
          </>
        )}
        {(esFotografiaDigital || esObraGrafica || esEscultura) && (
          <label>
            <span className="field-label">
              {t("obraDetail.tallerImpresionLabel")} <HelpIcon fieldKey="taller_impresion" />
            </span>
            <input type="text" value={tallerImpresion} onChange={(e) => setTallerImpresion(e.target.value)} />
          </label>
        )}
        {permiteEnmarcado && (
          <>
            <UsarEnmarcado
              tipoActual={tipoEnmarcado}
              obraId={obraId}
              dimensiones={dimensiones}
              onUsar={(tipo, tamano) => {
                setTipoEnmarcado(tipo);
                setTamanoFinalEnmarcado(tamano);
              }}
            />
            <label>
              <span className="field-label">
                {t("obraDetail.tipoEnmarcadoLabel")} <HelpIcon fieldKey="tipo_enmarcado" />
              </span>
              <AreaDeTexto rows={2} value={tipoEnmarcado} onChange={(e) => setTipoEnmarcado(e.target.value)} />
            </label>
            <label>
              <span className="field-label">{t("obraDetail.tamanoFinalEnmarcadoLabel")}</span>
              <input
                type="text"
                value={tamanoFinalEnmarcado}
                onChange={(e) => setTamanoFinalEnmarcado(e.target.value)}
              />
            </label>
            <label>
              <span className="field-label">
                {t("obraDetail.vidrioProteccionFrontalLabel")} <HelpIcon fieldKey="vidrio_proteccion_frontal" />
              </span>
              <input
                type="text"
                value={vidrioProteccionFrontal}
                onChange={(e) => setVidrioProteccionFrontal(e.target.value)}
              />
            </label>
            <label>
              <span className="field-label">
                {t("obraDetail.sistemaCuelgueLabel")} <HelpIcon fieldKey="sistema_cuelgue" />
              </span>
              <input type="text" value={sistemaCuelgue} onChange={(e) => setSistemaCuelgue(e.target.value)} />
            </label>
            {esDibujo && (
              <label>
                <span className="field-label">
                  {t("fields.dibujo.adhesivosMontajeLabel")} <HelpIcon fieldKey="adhesivos_montaje" />
                </span>
                <input
                  type="text"
                  value={adhesivosMontaje}
                  onChange={(e) => setAdhesivosMontaje(e.target.value)}
                />
              </label>
            )}
          </>
        )}
        {(esFotografia || esObraGrafica || esEscultura || esDibujo || esTextilCeramica) && (
          <label>
            <span className="field-label">
              {t("obraDetail.ubicacionFirmaLabel")} <HelpIcon fieldKey="ubicacion_firma" />
            </span>
            <input type="text" value={ubicacionFirma} onChange={(e) => setUbicacionFirma(e.target.value)} />
          </label>
        )}
        {esObraGrafica && (
          <label>
            <span className="field-label">
              {t("fields.obraGrafica.tipoFirmaLabel")} <HelpIcon fieldKey="tipo_firma" />
            </span>
            <select value={tipoFirma} onChange={(e) => setTipoFirma(e.target.value)}>
              <option value="">—</option>
              <option value="AManoLapiz">{t("fields.obraGrafica.tipoFirmaAManoLapiz")}</option>
              <option value="Monograma">{t("fields.obraGrafica.tipoFirmaMonograma")}</option>
              <option value="EnPlancha">{t("fields.obraGrafica.tipoFirmaEnPlancha")}</option>
              <option value="SelloTestamentarioTaller">
                {t("fields.obraGrafica.tipoFirmaSelloTestamentarioTaller")}
              </option>
            </select>
          </label>
        )}
        {(esFotografia || esObraGrafica) && (
          <label>
            <span className="field-label">
              {t("obraDetail.selloSecoHologramaLabel")} <HelpIcon fieldKey="sello_seco_holograma" />
            </span>
            <input type="text" value={selloSecoHolograma} onChange={(e) => setSelloSecoHolograma(e.target.value)} />
          </label>
        )}
        {(esObraGrafica || esEscultura) && ejemplar.tipo === "prueba_artista" && (
          <label>
            <span className="field-label">
              {t("fields.obraGrafica.clasificacionPruebaEspecialLabel")}{" "}
              <HelpIcon fieldKey="clasificacion_prueba_especial" />
            </span>
            <select
              value={clasificacionPruebaEspecial}
              onChange={(e) => setClasificacionPruebaEspecial(e.target.value)}
            >
              <option value="">{t("fields.obraGrafica.clasificacionPruebaEspecialNA")}</option>
              <option value="PE">{t("fields.obraGrafica.clasificacionPruebaEspecialPE")}</option>
              <option value="BAT">{t("fields.obraGrafica.clasificacionPruebaEspecialBAT")}</option>
              <option value="HC">{t("fields.obraGrafica.clasificacionPruebaEspecialHC")}</option>
              <option value="PI">{t("fields.obraGrafica.clasificacionPruebaEspecialPI")}</option>
              <option value="FC">{t("fields.obraGrafica.clasificacionPruebaEspecialFC")}</option>
            </select>
          </label>
        )}
        {(esEscultura || esTextilCeramica) && (
          <label>
            <span className="field-label">
              {t("fields.escultura.instruccionesManipulacionLabel")}{" "}
              <HelpIcon fieldKey="instrucciones_manipulacion" />
            </span>
            <AreaDeTexto
              rows={2}
              value={instruccionesManipulacion}
              onChange={(e) => setInstruccionesManipulacion(e.target.value)}
            />
          </label>
        )}
        {esDibujo && (
          <label>
            <span className="field-label">
              {t("fields.dibujo.inscripcionesAnotacionesLabel")}{" "}
              <HelpIcon fieldKey="inscripciones_anotaciones" />
            </span>
            <AreaDeTexto
              rows={2}
              value={inscripcionesAnotaciones}
              onChange={(e) => setInscripcionesAnotaciones(e.target.value)}
            />
          </label>
        )}
        <label>
          <span className="field-label">{t("obraDetail.ubicacionActualCopia")}</span>
          <input type="text" value={ubicacionActual} onChange={(e) => setUbicacionActual(e.target.value)} />
        </label>
        <label>
          <span className="field-label">{t("obraDetail.valorLabel")}</span>
          <div className="venta-form-valor-row">
            <select value={monedaVenta} onChange={(e) => setMonedaVenta(e.target.value)}>
              <option value="ARS">ARS</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>
            <input type="number" min={0} step="0.01" value={precioVenta} onChange={(e) => setPrecioVenta(e.target.value)} />
          </div>
        </label>
        {esGaleria && (
          <>
            <label>
              <span className="field-label">
                {t("obraDetail.coaNumeroLabel")} <HelpIcon fieldKey="coa_numero" />
              </span>
              <input type="text" value={coaNumero} onChange={(e) => setCoaNumero(e.target.value)} />
            </label>
            <label>
              <span className="field-label">
                {t("obraDetail.coaEmisorLabel")} <HelpIcon fieldKey="coa_emisor" />
              </span>
              <input type="text" value={coaEmisor} onChange={(e) => setCoaEmisor(e.target.value)} />
            </label>
            <label>
              <span className="field-label">
                {t("obraDetail.coaFechaLabel")} <HelpIcon fieldKey="coa_fecha" />{" "}
                <BotonCalendario valorIso={coaFecha} onChangeIso={setCoaFecha} />
              </span>
              <CampoFecha valorIso={coaFecha} onChangeIso={setCoaFecha} />
            </label>
            <label>
              <span className="field-label">
                {t("obraDetail.coaSistemaSeguridadLabel")} <HelpIcon fieldKey="coa_sistema_seguridad" />
              </span>
              <input
                type="text"
                value={coaSistemaSeguridad}
                onChange={(e) => setCoaSistemaSeguridad(e.target.value)}
              />
            </label>
            <label>
              <span className="field-label">
                {t("obraDetail.valorSeguroLabel")} <HelpIcon fieldKey="valor_seguro" />
              </span>
              <div className="venta-form-valor-row">
                <select value={monedaSeguro} onChange={(e) => setMonedaSeguro(e.target.value)}>
                  <option value="ARS">ARS</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={valorSeguro}
                  onChange={(e) => setValorSeguro(e.target.value)}
                />
              </div>
            </label>
            <label>
              <span className="field-label">
                {t("obraDetail.informeConservacionLabel")} <HelpIcon fieldKey="informe_conservacion" />
              </span>
              <AreaDeTexto
                rows={2}
                value={informeConservacion}
                onChange={(e) => setInformeConservacion(e.target.value)}
              />
            </label>
          </>
        )}
        <CamposCostosCopia value={costos} onChange={setCostos} />
        <label>
          <span className="field-label">
              {t("obraDetail.notasEjemplarLabel")}
          </span>
          <AreaDeTexto rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} />
        </label>
        <div className="obra-form-saved-actions">
          <button
            type="button"
            onClick={() =>
              onSave({
                estado,
                fechaImpresion,
                tipoImpresion,
                soporteImpresion,
                tipoTintas,
                tallerImpresion,
                ubicacionActual,
                dimensiones,
                tipoEnmarcado,
                tamanoFinalEnmarcado,
                ubicacionFirma,
                selloSecoHolograma,
                fechaLimite,
                fechaSalida,
                notas,
                precioVenta,
                monedaVenta,
                coaNumero,
                coaEmisor,
                coaFecha,
                valorSeguro,
                monedaSeguro,
                vidrioProteccionFrontal,
                sistemaCuelgue,
                coaSistemaSeguridad,
                informeConservacion,
                dimensionesSoporteCompleto,
                peso,
                tipoFirma,
                clasificacionPruebaEspecial,
                instruccionesManipulacion,
                adhesivosMontaje,
                inscripcionesAnotaciones,
                costos,
              })
            }
          >
            {t("common.save")}
          </button>
          <button type="button" onClick={onCancelEdit}>
            {t("common.cancel")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ejemplar-row">
      <strong>
        {ejemplar.numero}
        
      </strong>
      <span className={`obra-card-estado obra-card-estado-${ejemplar.estado}`}>
        {t(`estado.${ejemplar.estado}` as TranslationKey)}
      </span>
      {(ejemplar.estado === "exhibicion" || ejemplar.estado === "consignacion") && ejemplar.fecha_limite && (
        <span>{t("obraDetail.fechaLimite", { valor: formatFechaDDMMYYYY(ejemplar.fecha_limite) })}</span>
      )}
      {!venta && esTipoSalida(ejemplar.estado) && ejemplar.fecha_salida && (
        <span>{t("obraDetail.fechaSalida", { valor: formatFechaDDMMYYYY(ejemplar.fecha_salida) })}</span>
      )}
      <span>
        {ejemplar.fecha_impresion
          ? t("common.impreso", { fecha: formatFechaDDMMYYYY(ejemplar.fecha_impresion) })
          : t("common.sinFechaImpresion")}
        {venta?.numero_certificado ? t("common.certificadoNum", { numero: venta.numero_certificado }) : ""}
      </span>
      {ejemplar.tipo_impresion && <span>{t("obraDetail.tipoImpresion", { valor: ejemplar.tipo_impresion })}</span>}
      {ejemplar.soporte_impresion && <span>{t("common.soporte", { soporte: ejemplar.soporte_impresion })}</span>}
      {ejemplar.tipo_tintas && <span>{t("obraDetail.tipoTintas", { valor: ejemplar.tipo_tintas })}</span>}
      {ejemplar.dimensiones && <span>{t("obraDetail.tamanoEjemplar", { valor: ejemplar.dimensiones })}</span>}
      {ejemplar.dimensiones_soporte_completo && (
        <span>
          {t("obraDetail.dimensionesSoporteCompletoResumen", { valor: ejemplar.dimensiones_soporte_completo })}
        </span>
      )}
      {ejemplar.peso && <span>{t("obraDetail.pesoResumen", { valor: ejemplar.peso })}</span>}
      {ejemplar.taller_impresion && (
        <span>{t("obraDetail.tallerImpresion", { valor: ejemplar.taller_impresion })}</span>
      )}
      {ejemplar.tipo_enmarcado && <span>{t("obraDetail.tipoEnmarcado", { valor: ejemplar.tipo_enmarcado })}</span>}
      {ejemplar.tamano_final_enmarcado && (
        <span>{t("obraDetail.tamanoFinalEnmarcado", { valor: ejemplar.tamano_final_enmarcado })}</span>
      )}
      {ejemplar.vidrio_proteccion_frontal && (
        <span>{t("obraDetail.vidrioProteccionFrontal", { valor: ejemplar.vidrio_proteccion_frontal })}</span>
      )}
      {ejemplar.sistema_cuelgue && (
        <span>{t("obraDetail.sistemaCuelgue", { valor: ejemplar.sistema_cuelgue })}</span>
      )}
      {ejemplar.ubicacion_firma && (
        <span>{t("obraDetail.ubicacionFirma", { valor: ejemplar.ubicacion_firma })}</span>
      )}
      {ejemplar.sello_seco_holograma && (
        <span>{t("obraDetail.selloSecoHolograma", { valor: ejemplar.sello_seco_holograma })}</span>
      )}
      {ejemplar.tipo_firma && (
        <span>
          {t("obraDetail.tipoFirmaResumen", {
            valor: t(`fields.obraGrafica.tipoFirma${ejemplar.tipo_firma}` as TranslationKey),
          })}
        </span>
      )}
      {ejemplar.clasificacion_prueba_especial && (
        <span>
          {t("obraDetail.clasificacionPruebaEspecialResumen", {
            valor: t(`fields.obraGrafica.clasificacionPruebaEspecial${ejemplar.clasificacion_prueba_especial}` as TranslationKey),
          })}
        </span>
      )}
      <span>{t("common.ubicacion", { ubicacion: ejemplar.ubicacion_actual || "—" })}</span>
      {ejemplar.precio_venta != null && (
        <span>
          {t("obraDetail.valorSerie", { moneda: ejemplar.moneda_venta ?? "ARS", valor: ejemplar.precio_venta })}
        </span>
      )}
      {ejemplar.coa_numero && <span>{t("obraDetail.coaResumen", { valor: ejemplar.coa_numero })}</span>}
      {ejemplar.valor_seguro != null && (
        <span>
          {t("obraDetail.valorSeguroResumen", {
            moneda: ejemplar.moneda_seguro ?? "ARS",
            valor: ejemplar.valor_seguro,
          })}
        </span>
      )}
      {ejemplar.informe_conservacion && (
        <span>{t("obraDetail.informeConservacionResumen", { valor: ejemplar.informe_conservacion })}</span>
      )}
      {ejemplar.instrucciones_manipulacion && (
        <span>
          {t("fields.escultura.instruccionesManipulacionLabel")}: {ejemplar.instrucciones_manipulacion}
        </span>
      )}
      {ejemplar.adhesivos_montaje && (
        <span>
          {t("fields.dibujo.adhesivosMontajeLabel")}: {ejemplar.adhesivos_montaje}
        </span>
      )}
      {ejemplar.inscripciones_anotaciones && (
        <span>
          {t("fields.dibujo.inscripcionesAnotacionesLabel")}: {ejemplar.inscripciones_anotaciones}
        </span>
      )}

      {venta && (
        <span>
          {esSinValorComercial(venta.tipo)
            ? t(venta.tipo === "obsequio" ? "common.obsequioResumenLinea" : "common.donacionResumenLinea", {
                comprador: venta.comprador_nombre,
                fecha: formatFechaDDMMYYYY(venta.fecha_venta),
              })
            : t("common.ventaResumenLinea", {
                accion: t(venta.tipo === "venta" ? "common.vendida" : "common.reservada"),
                comprador: venta.comprador_nombre,
                fecha: formatFechaDDMMYYYY(venta.fecha_venta),
                moneda: venta.moneda,
                valor: venta.valor_venta,
              })}
          {venta.comprador_email && (
            <>
              {" — "}
              <a href={`mailto:${venta.comprador_email}`}>{venta.comprador_email}</a>
            </>
          )}
          {venta.comprador_telefono && (
            <>
              {" — "}
              <a href={`tel:${venta.comprador_telefono}`}>{venta.comprador_telefono}</a>
            </>
          )}
        </span>
      )}
      {venta && venta.pagos.length > 0 && <ResumenPagosVenta venta={venta} />}

      {!venta && ejemplar.estado === "coleccion_autor" && (
        <p className="field-note">{t("obraDetail.coleccionAutorNoDisponibleVenta")}</p>
      )}

      <div className="obra-form-saved-actions">
        <button
          type="button"
          data-recorrido={recorrido ? "obra-ej-editar" : undefined}
          onClick={() => {
            setVentaBloqueada(null);
            onEdit();
          }}
        >
          {t("common.edit")}
        </button>
        {onEliminar && !venta && (
          <button
            type="button"
            onClick={() => {
              setVentaBloqueada(onEliminar());
            }}
          >
            {t("common.delete")}
          </button>
        )}
        {!venta &&
          ejemplar.estado !== "descartada" &&
          ejemplar.estado !== "destruida" &&
          ejemplar.estado !== "coleccion_autor" && (
            <button type="button" data-recorrido={recorrido ? "obra-ej-vender" : undefined} onClick={handleVenderClick}>
              {t(ejemplar.tipo === "prueba_artista" ? "obraDetail.ventaReservaDonacion" : "obraDetail.ventaReserva")}
            </button>
          )}
        {venta && (
          <button type="button" onClick={() => onEditarVenta(venta)}>
            {t(
              venta.tipo === "venta"
                ? "common.editarVenta"
                : venta.tipo === "donacion"
                  ? "common.editarDonacion"
                  : venta.tipo === "obsequio"
                    ? "common.editarObsequio"
                    : "common.editarReserva",
            )}
          </button>
        )}
        {venta && venta.tipo === "reserva" && (
          <button type="button" onClick={() => onConfirmarVenta(venta)} disabled={anulando}>
            {t("common.confirmarVenta")}
          </button>
        )}
        {venta && (
          <button type="button" onClick={() => setConfirmingAnular(true)}>
            {t(
              venta.tipo === "venta"
                ? "common.anularVenta"
                : venta.tipo === "donacion"
                  ? "common.anularDonacion"
                  : venta.tipo === "obsequio"
                    ? "common.anularObsequio"
                    : "common.anularReserva",
            )}
          </button>
        )}
        {(!["descartada", "coleccion_autor", "destruida"].includes(ejemplar.estado) || venta) && (
          <button type="button" data-recorrido={recorrido ? "obra-ej-informes" : undefined} onClick={onAbrirInformes}>
            {t("ventaForm.informesButton")}
          </button>
        )}
        {(!["descartada", "destruida"].includes(ejemplar.estado) || venta) && (
          <button type="button" data-recorrido={recorrido ? "obra-ej-certificado" : undefined} onClick={onAbrirCertificado} disabled={abriendoCertificado} title={t("certificado.botonAyuda")}>
            {abriendoCertificado ? t("common.loading") : t("certificado.boton")}
          </button>
        )}
      </div>

      {venta && confirmingAnular && (
        <div className="confirm-box">
          <p>
            {t(
              venta.tipo === "venta"
                ? "common.confirmarAnularVenta"
                : venta.tipo === "donacion"
                  ? "common.confirmarAnularDonacion"
                  : venta.tipo === "obsequio"
                    ? "common.confirmarAnularObsequio"
                    : "common.confirmarAnularReserva",
            )}
          </p>
          <p>{t("obraDetail.estadoTrasAnularPregunta")}</p>
          <div className="obra-form-saved-actions">
            {(["disponible", "en_stock", "exhibicion", "consignacion"] as const).map((opcion) => (
              <label key={opcion} className="estado-tras-anular-opcion">
                <input
                  type="radio"
                  name="estadoTrasAnular"
                  value={opcion}
                  checked={estadoTrasAnular === opcion}
                  onChange={() => setEstadoTrasAnular(opcion)}
                />
                {t(`estado.${opcion}` as TranslationKey)}
              </label>
            ))}
          </div>
          <div className="obra-form-saved-actions">
            <button
              type="button"
              onClick={() => {
                onAnularVenta(venta, estadoTrasAnular);
                setConfirmingAnular(false);
              }}
              disabled={anulando}
            >
              {anulando ? t("common.anulando") : t("common.siAnular")}
            </button>
            <button type="button" onClick={() => setConfirmingAnular(false)} disabled={anulando}>
              {t("common.no")}
            </button>
          </div>
        </div>
      )}

      {ventaBloqueada && (
        <p className="error" role="alert">
          ⚠️ {ventaBloqueada}
        </p>
      )}
    </div>
  );
}
