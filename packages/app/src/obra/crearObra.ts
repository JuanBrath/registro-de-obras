import {
  derivarAnioDesdeFecha,
  formatTags,
  generarEjemplarUnico,
  generarEjemplares,
  obraMiniaturaPath,
  obraOriginalPath,
  type CategoriaObra,
} from "@registro/core";
import { guardarConjunto, type Conjunto } from "../conjunto/conjunto.js";
import { costosCopiaParaGuardar, costosCopiaVacios } from "../components/CamposCostosCopia.js";
import type { ObraDetalleFieldsState } from "../screens/fields/ObraDetalleFields.js";
import type { FotografiaFieldsState } from "../screens/fields/FotografiaFields.js";
import type { EdicionDetalleState } from "../screens/fields/EdicionDetalleFields.js";
import type { useWorkspace } from "../state/WorkspaceContext.js";
import { generarMiniatura } from "../utils/generarMiniatura.js";
import { guardarMiniaturaGrande } from "../utils/miniaturaGrande.js";
import type { EnLightroom } from "../utils/rutaEnLightroom.js";

type Contexto = NonNullable<ReturnType<typeof useWorkspace>["context"]>;

export interface DatosObraNueva {
  titulo: string;
  categoria: CategoriaObra;
  artistaId: number;
  ubicacion: string;
  esSeriada: boolean | null;
  sinLimite: boolean;
  tags: string[];
  subtitulo: string;
  codigoInventario: string;
  anioPeriodo: string;
  regimenIngreso: string;
  historialProcedenciaExhibiciones: string;
  notas: string;
  statement: string;
  calificacionDesdeArchivo: number | null;
  enLightroom: EnLightroom;
  conjunto: Conjunto | null;
  fotografia: FotografiaFieldsState;
  obraDetalle: ObraDetalleFieldsState;
  detallesEdiciones: { edicion: EdicionDetalleState[]; prueba_artista: EdicionDetalleState[] };
  cantidad: number;
  hayPruebaAutor: boolean;
  cantidadPruebaAutorNum: number;
  imageFile: File | null;
}

/** Guarda una obra nueva con sus copias y su imagen; devuelve su id. La usan "Nueva obra" y la carga en tanda. */
export function crearObra(db: Contexto["db"], fs: Contexto["fs"], datos: DatosObraNueva): Promise<number> {
  const {
    titulo,
    categoria,
    artistaId,
    ubicacion,
    esSeriada,
    sinLimite,
    tags,
    subtitulo,
    codigoInventario,
    anioPeriodo,
    regimenIngreso,
    historialProcedenciaExhibiciones,
    notas,
    statement,
    calificacionDesdeArchivo,
    enLightroom,
    conjunto,
    fotografia,
    obraDetalle,
    detallesEdiciones,
    cantidad,
    hayPruebaAutor,
    cantidadPruebaAutorNum,
    imageFile,
  } = datos;
  return db.transaction(async (tx) => {
    const insertObra = await tx.execute(
      `INSERT INTO obra (
         titulo, categoria_obra, artista_id, estado, ubicacion_fisica_actual, es_seriada, sin_limite, tags,
         subtitulo, codigo_inventario, anio_periodo, regimen_ingreso, historial_procedencia_exhibiciones, notas, statement,
         calificacion, en_lightroom, conjunto
       )
       VALUES (?, ?, ?, 'disponible', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        titulo,
        categoria,
        artistaId,
        ubicacion || null,
        esSeriada ? 1 : 0,
        sinLimite && !esSeriada && categoria !== "ObraGrafica" ? 1 : 0,
        formatTags(tags) || null,
        subtitulo || null,
        codigoInventario || null,
        anioPeriodo || null,
        regimenIngreso || null,
        historialProcedenciaExhibiciones || null,
        notas || null,
        statement || null,
        calificacionDesdeArchivo ?? 0,
        enLightroom || null,
        guardarConjunto(conjunto),
      ],
    );
    const id = insertObra.lastInsertId;
    if (!id) throw new Error("No se pudo crear la obra");

    for (const tag of tags) {
      await tx.execute("INSERT OR IGNORE INTO etiqueta (nombre) VALUES (?)", [tag]);
    }

    if (categoria === "Fotografia") {
      await tx.execute(
        `INSERT INTO obra_fotografia (
           obra_id, subtipo_fotografia, fecha_captura, anio_toma, anio_edicion, software_edicion,
           tecnica, dimensiones, escala_por_tamanos, serie_proyecto, clasificacion_positivado, proceso_quimico_analogica,
           viraje_conservacion, formato_negativo, estado_negativo, formato_archivo_maestro, espacio_color,
           condiciones_custodia_archivo, proceso_quimico_historicos, preparacion_soporte, metales_sales,
           pieza_unica_o_matriz, estructura_objeto, contenedor_estuche, incluye_copia_coleccionista,
           detalle_copia_coleccionista, creditos_editoriales, isbn, colofon, camara, iso, velocidad_obturador,
           diafragma, distancia_focal, motor_ia, prompt_parametros,
           flujo_generativo, intervencion_postproduccion, soporte_salida, declaracion_derechos_ia
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          fotografia.subtipoFotografia,
          fotografia.fechaCaptura || null,
          derivarAnioDesdeFecha(fotografia.fechaCaptura),
          fotografia.anioEdicion || null,
          fotografia.softwareEdicion || null,
          fotografia.tecnica || null,
          fotografia.dimensiones || null,
          fotografia.escalaPorTamanos || null,
          fotografia.serieProyecto || null,
          fotografia.clasificacionPositivado || null,
          fotografia.procesoQuimicoAnalogica || null,
          fotografia.virajeConservacion || null,
          fotografia.formatoNegativo || null,
          fotografia.estadoNegativo || null,
          fotografia.formatoArchivoMaestro || null,
          fotografia.espacioColor || null,
          fotografia.condicionesCustodiaArchivo || null,
          fotografia.procesoQuimicoHistoricos || null,
          fotografia.preparacionSoporte || null,
          fotografia.metalesSales || null,
          fotografia.piezaUnicaOMatriz || null,
          fotografia.estructuraObjeto || null,
          fotografia.contenedorEstuche || null,
          fotografia.incluyeCopiaColeccionista ? 1 : 0,
          fotografia.detalleCopiaColeccionista || null,
          fotografia.creditosEditoriales || null,
          fotografia.isbn || null,
          fotografia.colofon || null,
          fotografia.camara || null,
          fotografia.iso || null,
          fotografia.velocidadObturador || null,
          fotografia.diafragma || null,
          fotografia.distanciaFocal || null,
          fotografia.motorIa || null,
          fotografia.promptParametros || null,
          fotografia.flujoGenerativo || null,
          fotografia.intervencionPostproduccion || null,
          fotografia.soporteSalida || null,
          fotografia.declaracionDerechosIa || null,
        ],
      );
      await tx.execute(`UPDATE obra_fotografia SET lugar_captura = ? WHERE obra_id = ?`, [
        fotografia.lugarCaptura || null,
        id,
      ]);
    } else {
      await tx.execute(
        `INSERT INTO obra_detalle (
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
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          obraDetalle.subtipo || null,
          obraDetalle.tecnicaMaterial || null,
          obraDetalle.soporte || null,
          obraDetalle.tecnica || null,
          obraDetalle.dimensiones || null,
          obraDetalle.peso || null,
          obraDetalle.fechaCreacion || null,
          obraDetalle.materialesMixtura || null,
          obraDetalle.tipoBastidor || null,
          obraDetalle.imprimacionBase || null,
          obraDetalle.profundidadRelieve || null,
          obraDetalle.configuracionPanel || null,
          obraDetalle.estabilidadCapas || null,
          obraDetalle.barnizProteccion || null,
          obraDetalle.sensibilidadAmbiental || null,
          obraDetalle.estadoCantos || null,
          obraDetalle.matrizMaterial || null,
          obraDetalle.matrizEstado || null,
          obraDetalle.papelMarca || null,
          obraDetalle.papelGramaje || null,
          obraDetalle.papelCaracteristicas || null,
          obraDetalle.editorPublicador || null,
          obraDetalle.materialesPrincipales || null,
          obraDetalle.acabadoPatina || null,
          obraDetalle.elementosComplementarios || null,
          obraDetalle.aptaExterior || null,
          obraDetalle.requisitosInstalacion || null,
          obraDetalle.fijacionAcabado || null,
          obraDetalle.elementosAdicionales || null,
          obraDetalle.composicionFibras || null,
          obraDetalle.tintesColoracion || null,
          obraDetalle.estructuraTejido || null,
          obraDetalle.tipoArcilla || null,
          obraDetalle.metodoConformado || null,
          obraDetalle.tratamientoSuperficie || null,
          obraDetalle.tipoCoccion || null,
          obraDetalle.naturalezaObra || null,
          obraDetalle.componentesEntregados || null,
          obraDetalle.planPreservacionDigital || null,
          obraDetalle.instruccionesReinstalacion || null,
          obraDetalle.derechosExhibicion || null,
          obraDetalle.duracionLoop || null,
          obraDetalle.especificacionesVideo || null,
          obraDetalle.audioCanales || null,
          obraDetalle.entornoLenguaje || null,
          obraDetalle.hardwareRequerido || null,
          obraDetalle.conectividad || null,
          obraDetalle.dimensionesEspaciales || null,
          obraDetalle.condicionesIluminacion || null,
          obraDetalle.acondicionamientoAcustico || null,
          obraDetalle.equipamientoExhibicion || null,
        ],
      );
    }

    // Obra sin serie: una sola copia para empezar, numerada "1" (sin total); al venderla se genera la siguiente.
    const ejemplares = sinLimite
      ? [
          { ...generarEjemplarUnico(), numero: "1" },
          ...Array.from({ length: hayPruebaAutor ? cantidadPruebaAutorNum : 0 }, (_, i) => ({
            tipo: "prueba_artista" as const,
            indice: i + 1,
            totalEdiciones: cantidadPruebaAutorNum,
            numero: `PA ${i + 1}`,
          })),
        ]
      : esSeriada
      ? generarEjemplares(cantidad, cantidadPruebaAutorNum)
      : hayPruebaAutor
        ? generarEjemplares(1, cantidadPruebaAutorNum)
        : [generarEjemplarUnico()];
    for (const ejemplar of ejemplares) {
      const detalle = detallesEdiciones[ejemplar.tipo]?.[ejemplar.indice - 1];
      await tx.execute(
        `INSERT INTO ejemplar (
           obra_id, tipo, indice, total_ediciones, numero, estado, fecha_impresion, tipo_impresion,
           soporte_impresion, tipo_tintas, taller_impresion, ubicacion_actual, dimensiones, tipo_enmarcado,
           tamano_final_enmarcado, ubicacion_firma, sello_seco_holograma, notas, coa_numero, coa_emisor,
           coa_fecha, valor_seguro, moneda_seguro, vidrio_proteccion_frontal, sistema_cuelgue,
           coa_sistema_seguridad, informe_conservacion, dimensiones_soporte_completo, peso, tipo_firma,
           clasificacion_prueba_especial, instrucciones_manipulacion, adhesivos_montaje, inscripciones_anotaciones,
           moneda_costos, costo_impresion, costo_enmarcado, costo_peana, costo_embalaje, costo_transporte, costo_seguro
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          ejemplar.tipo,
          ejemplar.indice,
          ejemplar.totalEdiciones,
          ejemplar.numero,
          detalle?.estado || "disponible",
          detalle?.fechaImpresion || null,
          detalle?.tipoImpresion || null,
          detalle?.soporteImpresion || null,
          detalle?.tipoTintas || null,
          detalle?.tallerImpresion || null,
          detalle?.ubicacionActual || null,
          detalle?.dimensiones || null,
          detalle?.tipoEnmarcado || null,
          detalle?.tamanoFinalEnmarcado || null,
          detalle?.ubicacionFirma || null,
          detalle?.selloSecoHolograma || null,
          detalle?.notas || null,
          detalle?.coaNumero || null,
          detalle?.coaEmisor || null,
          detalle?.coaFecha || null,
          detalle?.valorSeguro ? parseFloat(detalle.valorSeguro) : null,
          detalle?.valorSeguro ? detalle.monedaSeguro : null,
          detalle?.vidrioProteccionFrontal || null,
          detalle?.sistemaCuelgue || null,
          detalle?.coaSistemaSeguridad || null,
          detalle?.informeConservacion || null,
          detalle?.dimensionesSoporteCompleto || null,
          detalle?.peso || null,
          detalle?.tipoFirma || null,
          detalle?.clasificacionPruebaEspecial || null,
          detalle?.instruccionesManipulacion || null,
          detalle?.adhesivosMontaje || null,
          detalle?.inscripcionesAnotaciones || null,
          ...costosCopiaParaGuardar(detalle ?? costosCopiaVacios),
        ],
      );
    }

    await tx.execute(`INSERT INTO historial_evento (obra_id, tipo, descripcion) VALUES (?, 'creacion', ?)`, [
      id,
      `Obra "${titulo}" creada`,
    ]);

    if (imageFile) {
      const ext = imageFile.name.split(".").pop() || "jpg";
      const bytes = new Uint8Array(await imageFile.arrayBuffer());
      const originalPath = obraOriginalPath(id, ext);
      const miniaturaPath = obraMiniaturaPath(id);
      const miniaturaBytes = await generarMiniatura(imageFile, bytes);

      await fs.writeFile(originalPath, bytes);
      await fs.writeFile(miniaturaPath, miniaturaBytes);
      await guardarMiniaturaGrande(fs, id, imageFile, bytes);

      await tx.execute(`UPDATE obra SET imagen_alta_resolucion_path = ?, miniatura_path = ? WHERE id = ?`, [
        originalPath,
        miniaturaPath,
        id,
      ]);
    }

    return id;
  });
}
