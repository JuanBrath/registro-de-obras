import { NotaObligatorios, Obligatorio } from "../components/Obligatorio.js";
import { ImagenObra } from "../conjunto/ImagenObra.js";
import { ConjuntoFields } from "../conjunto/ConjuntoFields.js";
import { guardarConjunto, type Conjunto } from "../conjunto/conjunto.js";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  derivarEsSeriadaObraGrafica,
  formatearNumeroEjemplar,
  formatearNumeroPruebaArtista,
  type CategoriaObra,
  type SubtipoObraGrafica,
} from "@registro/core";
import { useWorkspace } from "../state/WorkspaceContext.js";
import {
  ObraDetalleFields,
  initialObraDetalleFieldsState,
  type ObraDetalleFieldsState,
} from "./fields/ObraDetalleFields.js";
import { FotografiaFields, initialFotografiaFieldsState, type FotografiaFieldsState } from "./fields/FotografiaFields.js";
import {
  EdicionDetalleRow,
  initialEdicionDetalleState,
  type EdicionDetalleState,
} from "./fields/EdicionDetalleFields.js";
import { HelpIcon } from "../components/HelpIcon.js";
import { AyudaSeccion, pasoAyuda } from "../components/AyudaSeccion.js";
import { ArtistaSelector } from "../components/ArtistaSelector.js";
import { TagPicker } from "../components/TagPicker.js";
import { ImageFileField } from "../components/ImageFileField.js";
import { crearObra } from "../obra/crearObra.js";
import { useLanguage } from "../i18n/LanguageContext.js";
import { useEscapeToDismiss } from "../utils/useEscapeToDismiss.js";
import { focusNextOnEnter } from "../utils/focusNextOnEnter.js";
import type { ArchivoMetadata } from "../utils/readImageMetadata.js";
import type { RecibidoDeLightroom } from "../lightroom/lightroom.js";
import type { EnLightroom } from "../utils/rutaEnLightroom.js";
import { AreaDeTexto } from "../components/AreaDeTexto.js";

export function ObraForm({
  onEditProfile,
  onCancel,
  onViewObra,
  onVerObras,
  precarga,
}: {
  onEditProfile?: () => void;
  onCancel: () => void;
  onViewObra: (obraId: number) => void;
  onVerObras: () => void;
  /** Una obra que llego desde Lightroom Classic: el formulario arranca con esos datos. */
  precarga?: RecibidoDeLightroom;
}) {
  const { context, personalArtista } = useWorkspace();
  const { t } = useLanguage();
  const esRegistroPersonal = context?.workspace === "personal";

  const [titulo, setTitulo] = useState("");
  const [subtitulo, setSubtitulo] = useState("");
  const [codigoInventario, setCodigoInventario] = useState("");
  const [anioPeriodo, setAnioPeriodo] = useState("");
  const [regimenIngreso, setRegimenIngreso] = useState("");
  const [historialProcedenciaExhibiciones, setHistorialProcedenciaExhibiciones] = useState("");
  const [notas, setNotas] = useState("");
  const [statement, setStatement] = useState("");
  const [selectedArtistaId, setSelectedArtistaId] = useState<number | null>(null);
  const [ubicacion, setUbicacion] = useState("");
  const [enLightroom, setEnLightroom] = useState<EnLightroom>("");
  const [conjunto, setConjunto] = useState<Conjunto | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  // Sin categoria por defecto: asi el bloque de "informacion de la obra" solo
  // se despliega cuando el usuario efectivamente elige una, en vez de mostrar
  // ya los campos de Fotografia sin que nadie haya elegido nada.
  const [categoria, setCategoria] = useState<CategoriaObra | null>(null);

  const [fotografia, setFotografia] = useState<FotografiaFieldsState>(initialFotografiaFieldsState);
  const [obraDetalle, setObraDetalle] = useState<ObraDetalleFieldsState>(initialObraDetalleFieldsState);
  // Calificacion en estrellas leida del archivo elegido en "Ubicacion del
  // archivo" (ver aplicarMetadataFotografia): null significa que el archivo
  // no traia ninguna, y la obra se crea sin calificar (0), igual que siempre.
  const [calificacionDesdeArchivo, setCalificacionDesdeArchivo] = useState<number | null>(null);

  const [cantidadTotalEdiciones, setCantidadTotalEdiciones] = useState("1");
  const [hayPruebaAutor, setHayPruebaAutor] = useState(false);
  // Obra sin serie (venta sin límite): esSeriada queda en false y esto marca la tercera modalidad.
  const [sinLimite, setSinLimite] = useState(false);
  const [cantidadPruebaAutor, setCantidadPruebaAutor] = useState("1");
  // La advertencia de "excede el 10%" es solo informativa: una vez que el
  // usuario cargo la cantidad (no bien toca el campo), se deja de mostrar en
  // vez de quedar fija en pantalla.
  const [advertenciaPruebaAutorVista, setAdvertenciaPruebaAutorVista] = useState(false);
  const [detallesEdiciones, setDetallesEdiciones] = useState<{
    edicion: EdicionDetalleState[];
    prueba_artista: EdicionDetalleState[];
  }>({ edicion: [], prueba_artista: [] });
  const [expandedEdicionKey, setExpandedEdicionKey] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const imagePreviewUrlRef = useRef<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ message: string; obraId: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEscapeToDismiss(error, setError);
  const tituloInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (imagePreviewUrlRef.current) URL.revokeObjectURL(imagePreviewUrlRef.current);
    };
  }, []);

  // Foco inicial en Titulo para que el usuario vea de entrada donde esta
  // parado (el cursor titilando), en vez de un formulario sin nada enfocado.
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
    if (metadata.calificacion !== null) {
      setCalificacionDesdeArchivo(metadata.calificacion);
    }
  }

  function handleImageChange(file: File | null) {
    setImageFile(file);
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

  // Obra que llego desde Lightroom Classic (ver lightroom/lightroom.ts): se carga una sola vez, al abrir el formulario.
  useEffect(() => {
    if (!precarga) return;
    const { envio, imagen } = precarga;
    if (envio.titulo) setTitulo(envio.titulo);
    if (envio.fechaCaptura) setAnioPeriodo(envio.fechaCaptura.slice(0, 4));
    setCategoria("Fotografia");
    setFotografia((prev) => ({
      ...prev,
      fechaCaptura: envio.fechaCaptura || prev.fechaCaptura,
      softwareEdicion: "Adobe Lightroom Classic",
      camara: envio.camara || prev.camara,
      iso: envio.iso || prev.iso,
      velocidadObturador: envio.velocidadObturador || prev.velocidadObturador,
      diafragma: envio.diafragma || prev.diafragma,
      distanciaFocal: envio.distanciaFocal || prev.distanciaFocal,
    }));
    if (envio.rutaOriginal) setUbicacion(envio.rutaOriginal);
    setEnLightroom("si");
    if (envio.palabrasClave.length > 0) setTags(envio.palabrasClave);
    if (envio.calificacion !== null) setCalificacionDesdeArchivo(envio.calificacion);
    if (imagen) handleImageChange(imagen);
    // Solo al abrir: el formulario se vuelve a montar con otra "key" cuando llega una obra nueva.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function resetForm() {
    setSinLimite(false);
    setTitulo("");
    setSubtitulo("");
    setCodigoInventario("");
    setAnioPeriodo("");
    setRegimenIngreso("");
    setHistorialProcedenciaExhibiciones("");
    setNotas("");
    setStatement("");
    setSelectedArtistaId(null);
    setUbicacion("");
    setEnLightroom("");
    setConjunto(null);
    setTags([]);
    setCategoria(null);
    setFotografia(initialFotografiaFieldsState);
    setObraDetalle(initialObraDetalleFieldsState);
    setCantidadTotalEdiciones("1");
    setHayPruebaAutor(false);
    setCantidadPruebaAutor("1");
    setAdvertenciaPruebaAutorVista(false);
    setDetallesEdiciones({ edicion: [], prueba_artista: [] });
    setExpandedEdicionKey(null);
    handleImageChange(null);
  }

  function handleContinue() {
    setResult(null);
    resetForm();
  }

  function setEsSeriadaChoice(value: boolean) {
    setSinLimite(false);
    if (categoria === "Fotografia") setFotografia((prev) => ({ ...prev, esSeriada: value }));
    else setObraDetalle((prev) => ({ ...prev, esSeriada: value }));
  }

  const esSeriada: boolean | null =
    categoria === "Fotografia"
      ? fotografia.esSeriada
      : categoria === "ObraGrafica"
        ? obraDetalle.subtipo
          ? derivarEsSeriadaObraGrafica(obraDetalle.subtipo as SubtipoObraGrafica)
          : false
        : categoria
          ? obraDetalle.esSeriada
          : false;

  const cantidadEdicionesNum = Math.max(1, parseInt(cantidadTotalEdiciones, 10) || 1);
  const cantidadPruebaAutorNum = hayPruebaAutor ? Math.max(0, parseInt(cantidadPruebaAutor, 10) || 0) : 0;
  const excedePruebaAutor =
    hayPruebaAutor &&
    !sinLimite &&
    cantidadPruebaAutorNum > cantidadEdicionesNum * 0.1 &&
    !advertenciaPruebaAutorVista;
  useEscapeToDismiss(excedePruebaAutor, () => setAdvertenciaPruebaAutorVista(true));

  // Mantiene un bloque de detalle por cada edicion y prueba de autor,
  // sincronizado con la cantidad tipeada: asi se puede completar info de
  // cada copia (si ya se tiene) en el momento de cargar la obra, en vez de
  // recien poder hacerlo despues editando cada ejemplar en ObraDetail.
  // Para obra unica (esSeriada === false) tambien arma un bloque, de un solo
  // ejemplar, para poder cargar sus datos en el momento igual que una edicion.
  // La prueba de autor puede habilitarse tanto en obra seriada como en unica.
  useEffect(() => {
    function resize(arr: EdicionDetalleState[], size: number): EdicionDetalleState[] {
      if (arr.length === size) return arr;
      const next = arr.slice(0, size);
      while (next.length < size) next.push({ ...initialEdicionDetalleState });
      return next;
    }
    const edicionSize = esSeriada === true ? cantidadEdicionesNum : esSeriada === false ? 1 : 0;
    const pruebaSize = esSeriada !== null ? cantidadPruebaAutorNum : 0;
    setDetallesEdiciones((prev) => {
      const edicion = resize(prev.edicion, edicionSize);
      const prueba_artista = resize(prev.prueba_artista, pruebaSize);
      if (edicion === prev.edicion && prueba_artista === prev.prueba_artista) return prev;
      return { edicion, prueba_artista };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [esSeriada, cantidadEdicionesNum, cantidadPruebaAutorNum]);

  if (!context) return null;

  // Recorrido de ayuda de la sección (botón "?" del encabezado).
  const pasosAyuda = [
    pasoAyuda(t, "form-artista", "ayudaObraForm.artista", t("obraForm.artistaLabel")),
    pasoAyuda(t, "form-imagen", "ayudaObraForm.imagen", t("obraForm.imagenLabel")),
    pasoAyuda(t, "form-titulo", "ayudaObraForm.titulo", t("obraForm.tituloLabel")),
    pasoAyuda(t, "form-codigo", "ayudaObraForm.codigo", t("obraForm.codigoInventarioLabel")),
    pasoAyuda(t, "form-categoria", "ayudaObraForm.categoria", t("obraForm.categoriaLabel")),
    pasoAyuda(t, "form-etiquetas", "ayudaObraForm.etiquetas", t("obraForm.etiquetasLabel")),
    pasoAyuda(t, "form-guardar", "ayudaObraForm.guardar", t("obraForm.guardarObra")),
  ];

  const esFotografia = categoria === "Fotografia";
  const esFotografiaDigital = esFotografia && fotografia.subtipoFotografia === "DigitalFineArt";
  const esFotografiaDigitalOSintografia =
    esFotografia &&
    (fotografia.subtipoFotografia === "DigitalFineArt" || fotografia.subtipoFotografia === "Sintografia");
  const permiteEnmarcado =
    categoria === "Fotografia" || categoria === "Pintura" || categoria === "ObraGrafica" || categoria === "Dibujo";
  const esObraGrafica = categoria === "ObraGrafica";
  const esEscultura = categoria === "Escultura";
  const esDibujo = categoria === "Dibujo";
  const esTextilCeramica = categoria === "TextilCeramica";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const { db, fs } = context!;

      if (!esRegistroPersonal && !selectedArtistaId) {
        throw new Error(t("obraForm.errorElegirArtista"));
      }
      if (!categoria) {
        throw new Error(t("obraForm.errorElegirCategoria"));
      }
      if (categoria !== "ObraGrafica" && esSeriada === null) {
        throw new Error(t("obraForm.errorElegirSeriada"));
      }
      const artistaId = esRegistroPersonal ? personalArtista!.id : selectedArtistaId!;
      const cantidad = Math.max(1, parseInt(cantidadTotalEdiciones, 10) || 1);

      const obraId = await crearObra(db, fs, {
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
      });

      setResult({
        message:
          t("obraForm.resultSaved", { titulo, id: obraId }) +
          (esSeriada ? t("obraForm.edicionesGeneradas", { cantidad }) : "") +
          ".",
        obraId,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="obra-form-saved">
        <p className="success" role="status">
          ✅ {result.message}
        </p>
        <div className="obra-form-saved-actions">
          <button type="button" onClick={handleContinue}>
            {t("obraForm.cargarOtra")}
          </button>
          <button type="button" onClick={() => onViewObra(result.obraId)}>
            {t("obraForm.verEstaObra")}
          </button>
          <button type="button" onClick={onVerObras}>
            {t("obraForm.volverAObras")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="obra-form" onSubmit={handleSubmit} onKeyDown={focusNextOnEnter}>
      <div className="obra-form-header">
        <h2>{t("obraForm.tituloNueva")}</h2>
        <div className="header-actions">
          <AyudaSeccion pasos={pasosAyuda} />
          <button
            type="button"
            className="header-close-button"
            onClick={onCancel}
            aria-label={t("obraForm.cancelarVolver")}
            title={t("obraForm.cancelarVolver")}
          >
            ✕
          </button>
        </div>
      </div>

      <NotaObligatorios />
      {precarga && <p className="field-note">{t("obraForm.desdeLightroom")}</p>}

      {esRegistroPersonal && personalArtista && (
        <p className="field-note">
          {t("obraForm.artista")} <strong>{personalArtista.nombreCompleto}</strong>{" "}
          {onEditProfile && (
            <button type="button" onClick={onEditProfile}>
              {t("obraForm.editarMisDatos")}
            </button>
          )}
        </p>
      )}

      {!esRegistroPersonal && (
        <label data-recorrido="form-artista">
          {t("obraForm.artistaLabel")} <Obligatorio />
          <ArtistaSelector value={selectedArtistaId} onChange={setSelectedArtistaId} />
        </label>
      )}

      <label data-recorrido="form-imagen">
        {imagePreviewUrl && <ImagenObra conjunto={guardarConjunto(conjunto)} src={imagePreviewUrl} alt="" className="obra-edit-imagen-actual" />}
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
          />
        </div>
      </label>

      <ConjuntoFields enLightroom={enLightroom} value={conjunto} onChange={setConjunto} onImagen={handleImageChange} />

      <label data-recorrido="form-titulo">
        {t("obraForm.tituloLabel")} <Obligatorio />
        <input
          ref={tituloInputRef}
          type="text"
          required
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
        />
      </label>

      <label>
        {t("obraForm.subtituloLabel")} <HelpIcon fieldKey="subtitulo" />
        <input type="text" value={subtitulo} onChange={(e) => setSubtitulo(e.target.value)} />
      </label>

      <label data-recorrido="form-codigo">
        {t("obraForm.codigoInventarioLabel")} <HelpIcon fieldKey="codigo_inventario" />
        <input type="text" value={codigoInventario} onChange={(e) => setCodigoInventario(e.target.value)} />
      </label>

      <label>
        {t("obraForm.anioPeriodoLabel")} <HelpIcon fieldKey="anio_periodo" />
        <input type="text" value={anioPeriodo} onChange={(e) => setAnioPeriodo(e.target.value)} />
      </label>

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

      <label data-recorrido="form-categoria">
        {t("obraForm.categoriaLabel")} <Obligatorio /> <HelpIcon fieldKey="categoria_obra" />
        <select
          required
          value={categoria ?? ""}
          onChange={(e) => setCategoria((e.target.value || null) as CategoriaObra | null)}
        >
          <option value="" disabled>
            {t("obraForm.elegirCategoria")}
          </option>
          <option value="Fotografia">{t("fields.fotografia.legend")}</option>
          <option value="Pintura">{t("fields.pintura.legend")}</option>
          <option value="ObraGrafica">{t("fields.obraGrafica.legend")}</option>
          <option value="Escultura">{t("fields.escultura.legend")}</option>
          <option value="Dibujo">{t("fields.dibujo.legend")}</option>
          <option value="TextilCeramica">{t("fields.textilCeramica.legend")}</option>
          <option value="NuevosMedios">{t("fields.nuevosMedios.legend")}</option>
        </select>
      </label>

      {/* A partir de aca, informacion de la obra: depende de la categoria elegida arriba. */}
      {categoria && (
        <>
          {categoria === "Fotografia" && (
            <FotografiaFields
              ubicacionPorPieza={conjunto?.imagen === "separadas"}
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
          )}
          {categoria && categoria !== "Fotografia" && (
            <ObraDetalleFields
              categoria={categoria}
              value={obraDetalle}
              onChange={setObraDetalle}
              mostrarEsSeriada={false}
              statement={statement}
              onStatementChange={setStatement}
            />
          )}

          <div className="campo-con-ayuda" data-recorrido="form-etiquetas">
            {t("obraForm.etiquetasLabel")} <HelpIcon fieldKey="etiquetas_obra" />
            <TagPicker value={tags} onChange={setTags} />
          </div>

          {categoria === "ObraGrafica" && obraDetalle.subtipo && (
            <p className="field-note">
              {t("fields.pintura.esSeriadaPrefix")} <strong>{esSeriada ? t("common.yes") : t("common.no")}</strong>{" "}
              {t("fields.pintura.esSeriadaSuffix")} <HelpIcon fieldKey="es_seriada" />
            </p>
          )}
          {categoria && categoria !== "ObraGrafica" && (
            <div className="modalidad-obra">
              <div className="radio-row">
                <span>
                  {t("obraForm.modalidadLabel")} <Obligatorio />
                </span>
                <label>
                  <input
                    type="radio"
                    name="esSeriadaChoice"
                    checked={esSeriada === false && !sinLimite}
                    onChange={() => setEsSeriadaChoice(false)}
                  />
                  {t("obraForm.obraUnicaOpcion")}
                </label>
                <label>
                  <input
                    type="radio"
                    name="esSeriadaChoice"
                    checked={esSeriada === true}
                    onChange={() => setEsSeriadaChoice(true)}
                  />
                  {t("obraForm.obraSeriadaOpcion")}
                </label>
                <label>
                  <input
                    type="radio"
                    name="esSeriadaChoice"
                    checked={sinLimite}
                    onChange={() => {
                      setEsSeriadaChoice(false);
                      setSinLimite(true);
                      setHayPruebaAutor(false);
                    }}
                  />
                  {t("obraForm.obraSinSerieOpcion")}
                </label>
                <HelpIcon fieldKey="es_seriada" />
              </div>
              {sinLimite && <p className="field-note">{t("obraForm.obraSinSerieNota")}</p>}
            </div>
          )}

          {esSeriada === true && (
            <label>
              {t("obraForm.cantidadEdicionesLabel")} <Obligatorio />
              <input
                type="number"
                min={1}
                required
                value={cantidadTotalEdiciones}
                onChange={(e) => setCantidadTotalEdiciones(e.target.value)}
              />
            </label>
          )}

          {/* Tamaño de referencia de la edicion: solo tiene sentido si es seriada (una obra unica ya
              tiene el tamaño de su unico ejemplar, mas abajo). En Fotografia se pregunta antes si la
              edicion es uniforme en tamaño. */}
          {esSeriada === true && categoria === "Fotografia" && (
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
          {esSeriada === true && categoria === "Fotografia" && fotografia.escalaPorTamanos === "No" && !conjunto && (
            <label>
              {t("fields.fotografia.dimensiones")} <HelpIcon fieldKey="dimensiones_fotografia" />
              <input
                type="text"
                value={fotografia.dimensiones}
                onChange={(e) => setFotografia((prev) => ({ ...prev, dimensiones: e.target.value }))}
              />
            </label>
          )}
          {esSeriada === true && categoria && categoria !== "Fotografia" && !conjunto && (
            <label>
              {t("field.dimensiones")}
              <input
                type="text"
                value={obraDetalle.dimensiones}
                onChange={(e) => setObraDetalle((prev) => ({ ...prev, dimensiones: e.target.value }))}
              />
            </label>
          )}

          {esSeriada !== null && (
            <label>
              <input
                type="checkbox"
                checked={hayPruebaAutor}
                onChange={(e) => {
                  setHayPruebaAutor(e.target.checked);
                  setAdvertenciaPruebaAutorVista(false);
                }}
              />
              {t("obraForm.hayPruebaAutorLabel")} <HelpIcon fieldKey="pruebas_artista" />
            </label>
          )}

          {esSeriada !== null && hayPruebaAutor && (
            <label>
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

          {esSeriada !== null && excedePruebaAutor && (
            <p className="warning" role="alert">
              ⚠️ {t("obraForm.advertenciaPruebaAutor")}
            </p>
          )}

          {esSeriada !== null &&
            (detallesEdiciones.edicion.length > 0 || detallesEdiciones.prueba_artista.length > 0) && (
            <div className="obra-form-detalles-ediciones">
              <p className="field-note">{t("obraForm.detalleEdicionesNota")}</p>
              {detallesEdiciones.edicion.map((detalle, i) => {
                const key = `edicion-${i}`;
                return (
                  <EdicionDetalleRow
                    conjunto={conjunto}
                    key={key}
                    numero={formatearNumeroEjemplar(i + 1, detallesEdiciones.edicion.length)}
                    value={detalle}
                    onChange={(next) =>
                      setDetallesEdiciones((prev) => ({
                        ...prev,
                        edicion: prev.edicion.map((d, idx) => (idx === i ? next : d)),
                      }))
                    }
                    editing={expandedEdicionKey === key}
                    onStartEdit={() => setExpandedEdicionKey(key)}
                    onStopEdit={() => setExpandedEdicionKey(null)}
                    esFotografia={esFotografia}
                    esFotografiaDigital={esFotografiaDigital}
                    esFotografiaDigitalOSintografia={esFotografiaDigitalOSintografia}
                    permiteEnmarcado={permiteEnmarcado}
                    esPruebaArtista={false}
                    esGaleria={!esRegistroPersonal}
                    esObraGrafica={esObraGrafica}
                    esEscultura={esEscultura}
                    esDibujo={esDibujo}
                    esTextilCeramica={esTextilCeramica}
                  />
                );
              })}
              {detallesEdiciones.prueba_artista.map((detalle, i) => {
                const key = `prueba_artista-${i}`;
                return (
                  <EdicionDetalleRow
                    conjunto={conjunto}
                    key={key}
                    numero={formatearNumeroPruebaArtista(i + 1, detallesEdiciones.prueba_artista.length)}
                    value={detalle}
                    onChange={(next) =>
                      setDetallesEdiciones((prev) => ({
                        ...prev,
                        prueba_artista: prev.prueba_artista.map((d, idx) => (idx === i ? next : d)),
                      }))
                    }
                    editing={expandedEdicionKey === key}
                    onStartEdit={() => setExpandedEdicionKey(key)}
                    onStopEdit={() => setExpandedEdicionKey(null)}
                    esFotografia={esFotografia}
                    esFotografiaDigital={esFotografiaDigital}
                    esFotografiaDigitalOSintografia={esFotografiaDigitalOSintografia}
                    permiteEnmarcado={permiteEnmarcado}
                    esPruebaArtista={true}
                    esGaleria={!esRegistroPersonal}
                    esObraGrafica={esObraGrafica}
                    esEscultura={esEscultura}
                    esDibujo={esDibujo}
                    esTextilCeramica={esTextilCeramica}
                  />
                );
              })}
            </div>
          )}
        </>
      )}

      <div className="obra-form-saved-actions">
        <button type="submit" data-recorrido="form-guardar" disabled={submitting}>
          {submitting ? t("common.saving") : t("obraForm.guardarObra")}
        </button>
        <button type="button" onClick={onCancel} disabled={submitting}>
          {t("obraForm.cancelarVolver")}
        </button>
      </div>

      {error && (
        <p className="error" role="alert">
          ⚠️ {t("obraForm.errorNoSePudoGuardar", { error })}
        </p>
      )}
    </form>
  );
}
