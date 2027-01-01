import { edicionIncluyeGaleria, edicionIncluyePersonal } from "@registro/core";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ask } from "@tauri-apps/plugin-dialog";
import "./App.css";
import { useWorkspace, WorkspaceProvider } from "./state/WorkspaceContext.js";
import { EdicionProvider, useEdicion } from "./state/EdicionContext.js";
import { ThemeProvider } from "./state/ThemeContext.js";
import { FontSizeProvider } from "./state/FontSizeContext.js";
import { MiniaturasModoProvider } from "./state/MiniaturasModoContext.js";
import { LanguageProvider, useLanguage, type TranslationKey } from "./i18n/LanguageContext.js";
import { useForceReflowOnResize } from "./utils/useForceReflowOnResize.js";
import { forzarReflowDelRoot } from "./utils/forzarReflowDelRoot.js";
import { useAutoScrollToAlerts } from "./utils/useAutoScrollToAlerts.js";
import { EVENTO_CERRAR_MANUAL, MenuPrincipal, type ItemMenu } from "./components/MenuPrincipal.js";
import { BrandHeader } from "./components/BrandHeader.js";
import { AvisoLicencia } from "./components/AvisoLicencia.js";
import { ActivarLicencia } from "./screens/ActivarLicencia.js";
import { WorkspacePicker } from "./screens/WorkspacePicker.js";
import { WorkspaceHome } from "./screens/WorkspaceHome.js";
import { ObraForm } from "./screens/ObraForm.js";
import { CargaEnTanda } from "./screens/CargaEnTanda.js";
import { ObrasList } from "./screens/ObrasList.js";
import { ObraDetail } from "./screens/ObraDetail.js";
import { PersonalProfileForm } from "./screens/PersonalProfileForm.js";
import { SeleccionesScreen } from "./screens/SeleccionesScreen.js";
import { ArtistasScreen } from "./screens/ArtistasScreen.js";
import { listen } from "@tauri-apps/api/event";
import { SettingsModal } from "./screens/SettingsModal.js";
import { VentasReport } from "./screens/VentasReport.js";
import { GaleriaProfileForm } from "./screens/GaleriaProfileForm.js";
import { ClientesScreen } from "./screens/ClientesScreen.js";
import { BienvenidaRecer, bienvenidaYaVista } from "./components/BienvenidaRecer.js";
import { ManualScreen } from "./manual/ManualScreen.js";
import { EVENTO_ABRIR_MANUAL } from "./components/AyudaSeccion.js";
import { isTauri } from "./adapters/detectPlatform.js";
import { borrarEnvioLightroom, leerEnvioLightroom, type RecibidoDeLightroom } from "./lightroom/lightroom.js";

type Screen =
  | { name: "home" }
  | { name: "profile" }
  | { name: "nueva-obra" }
  // Varias fotos llegadas juntas desde Lightroom Classic.
  | { name: "tanda"; fotos: RecibidoDeLightroom[] }
  | { name: "obras"; seleccionId?: number }
  // `volverA`: a que pantalla vuelve el boton "Volver" (por defecto, "obras") — permite abrir la ficha
  // desde Galeria de obras y que el boton de volver regrese ahi, a la misma foto, en vez de a Obras.
  | { name: "obra-detail"; obraId: number; volverA?: Screen; irAEjemplares?: boolean }
  | { name: "artistas" }
  | { name: "ventas" }
  | { name: "galeria-perfil" }
  | { name: "clientes" }
  // `seleccionId`: selección que estaba abierta, para volver exactamente ahí (ej. desde la ficha de una obra).
  | { name: "selecciones"; seleccionId?: number };

function WorkspaceScreens({ onManual, manualAbierto }: { onManual: () => void; manualAbierto: boolean }) {
  const { context, personalArtista, close, open } = useWorkspace();
  const { t } = useLanguage();
  const { soloLectura, edicion } = useEdicion();
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  // Obra que llego desde Lightroom Classic y todavia no se guardo (ver lightroom/lightroom.ts).
  const [precarga, setPrecarga] = useState<RecibidoDeLightroom | null>(null);
  const pantallaActual = useRef(screen.name);
  pantallaActual.current = screen.name;
  const revisandoLightroom = useRef(false);
  // Cambia cuando Lightroom manda una obra ya cargada, para que su ficha se vuelva a leer aunque esté abierta.
  const [enviosVinculados, setEnviosVinculados] = useState(0);
  const [vuelta, setVuelta] = useState(0);

  // Al salir de "Nueva obra" se olvida la precarga, para que no se vuelva a cargar al abrirla de nuevo a mano.
  useEffect(() => {
    if (screen.name !== "nueva-obra") setPrecarga(null);
  }, [screen.name]);

  // Vinculacion opcional con Lightroom Classic: al abrir el registro y cada vez que la ventana vuelve a primer
  // plano (el complemento abre Recer Studio justo despues de dejar la foto), se revisa si llego una obra.
  // Si todavia falta el perfil, se espera: la obra queda en la carpeta hasta que se pueda cargar.
  const faltaPerfil = context?.workspace === "personal" && !personalArtista;
  useEffect(() => {
    if (!isTauri() || !context || faltaPerfil) return;
    async function revisarLightroom() {
      if (revisandoLightroom.current || pantallaActual.current === "tanda") return;
      revisandoLightroom.current = true;
      try {
        const recibido = await leerEnvioLightroom();
        if (!recibido) return;
        // Si es para el otro registro (Recer Studio o Recer Space), lo abre ese: se la deja esperando.
        const primero = recibido[0];
        const varias = recibido.length > 1;
        const destino = primero.envio.destino;
        if (destino && destino !== context!.workspace) {
          const habilitado = edicion !== null && (destino === "personal" ? edicionIncluyePersonal(edicion) : edicionIncluyeGaleria(edicion));
          if (!habilitado) {
            await borrarEnvioLightroom();
            return;
          }
          if (await ask(t(
              destino === "galeria"
                ? varias ? "lightroom.irASpaceVarias" : "lightroom.irASpace"
                : varias ? "lightroom.irAStudioVarias" : "lightroom.irAStudio",
            ), { title: "Lightroom Classic", kind: "warning" })) {
            await open(destino);
          }
          return;
        }
        const abiertaConCambios = pantallaActual.current === "nueva-obra" || pantallaActual.current === "obra-detail";
        if (
          abiertaConCambios &&
          !(await ask(t(varias ? "lightroom.confirmarVarias" : "lightroom.confirmar"), {
            title: "Lightroom Classic",
            kind: "warning",
            okLabel: t("lightroom.cargarLaObra"),
            cancelLabel: t("common.cancel"),
          }))
        ) {
          await borrarEnvioLightroom();
          return;
        }
        await borrarEnvioLightroom();

        if (varias) {
          setScreen({ name: "tanda", fotos: recibido });
          return;
        }

        // Si el archivo original ya se habia cargado antes (misma ruta guardada en otra obra),
        // se abre esa ficha en vez de armar una obra nueva y duplicada.
        const ruta = primero.envio.rutaOriginal;
        if (ruta) {
          const existentes = await context!.db.query<{ id: number }>(
            `SELECT id FROM obra WHERE ubicacion_fisica_actual = ? LIMIT 1`,
            [ruta],
          );
          if (existentes.length > 0) {
            // La mandó Lightroom: se completa "Incluido en Lightroom Classic", que habilita el acceso "LrC".
            await context!.db.execute("UPDATE obra SET en_lightroom = 'si' WHERE ubicacion_fisica_actual = ?", [ruta]);
            setEnviosVinculados((n) => n + 1);
            setScreen({ name: "obra-detail", obraId: existentes[0].id });
            return;
          }
        }

        setPrecarga(primero);
        setScreen({ name: "nueva-obra" });
      } catch {
        // Si no se pudo leer lo que mando Lightroom, no pasa nada: se puede volver a mandar.
      } finally {
        revisandoLightroom.current = false;
      }
    }
    void revisarLightroom();
    window.addEventListener("focus", revisarLightroom);
    return () => window.removeEventListener("focus", revisarLightroom);
  }, [context, faltaPerfil, t, edicion]);

  // Sin esto, cambiar de pantalla arrastra el scroll de la pantalla
  // anterior a la nueva: entre dos pantallas largas como Obras y Galeria de
  // obras, si la anterior estaba scrolleada hacia abajo, por una fraccion
  // de segundo se sigue viendo su contenido en esa posicion antes de que la
  // pantalla nueva la corrija — un destello que parece que "la pantalla
  // anterior se reabre" antes de mostrar la de destino.
  //
  // Usa useLayoutEffect (no useEffect) a proposito: corre de forma
  // sincronica justo despues de que React cambia el DOM pero ANTES de que
  // el navegador pinte esa pantalla — si fuera useEffect (que corre
  // despues del primer pintado), el destello ya se habria visto una vez
  // antes de corregirse. forzarReflowDelRoot ataca la otra mitad del mismo
  // sintoma: el webview a veces sigue mostrando un pintado viejo de la
  // pantalla anterior superpuesto un instante hasta que algo lo obliga a
  // recalcular — el mismo problema que ya se resolvia al cambiar el tamano
  // de la ventana (ver useForceReflowOnResize), ahora tambien al cambiar
  // de pantalla.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    forzarReflowDelRoot();
  }, [screen.name]);

  if (!context) return null;

  // Si ya estamos en "home", no dispara un cambio de estado: evita un
  // re-render innecesario cuando algun "Volver" lo llama estando ya ahi.
  const goHome = () => setScreen((prev) => (prev.name === "home" ? prev : { name: "home" }));
  const needsPersonalProfile = context.workspace === "personal" && !personalArtista;
  // En solo lectura (abono vencido) no se abre "Nueva obra": se vuelve a la lista (el cartel de arriba explica por qué).
  const activeScreen: Screen = needsPersonalProfile ? { name: "profile" } : soloLectura && (screen.name === "nueva-obra" || screen.name === "tanda") ? { name: "obras" } : screen;

  let content: ReactNode;
  switch (activeScreen.name) {
    case "profile":
      // Sin perfil todavia no hay "home" al que volver dentro del workspace
      // (needsPersonalProfile fuerza esta pantalla): la unica salida real es
      // cerrar el workspace y volver al selector Personal/Galeria.
      content = <PersonalProfileForm onExit={needsPersonalProfile ? close : goHome} />;
      break;
    case "nueva-obra":
      content = (
        <ObraForm
          key={precarga?.envio.id || "nueva"}
          precarga={precarga ?? undefined}
          onCancel={() => setScreen({ name: "obras" })}
          onViewObra={(obraId) => setScreen({ name: "obra-detail", obraId })}
          onVerObras={() => setScreen({ name: "obras" })}
          onEditProfile={context.workspace === "personal" ? () => setScreen({ name: "profile" }) : undefined}
        />
      );
      break;
    case "tanda":
      content = (
        <CargaEnTanda
          key={activeScreen.fotos[0].envio.id}
          fotos={activeScreen.fotos}
          onVerObras={() => setScreen({ name: "obras" })}
        />
      );
      break;
    case "obras":
      content = (
        <ObrasList
          onBack={goHome}
          onOpenObra={(obraId, irAEjemplares) => setScreen({ name: "obra-detail", obraId, irAEjemplares })}
          onNuevaObra={() => setScreen({ name: "nueva-obra" })}
          onVerSelecciones={() => setScreen({ name: "selecciones" })}
          seleccionInicialId={activeScreen.seleccionId}
        />
      );
      break;
    case "selecciones":
      content = (
        <SeleccionesScreen
          onBack={() => setScreen({ name: "obras" })}
          seleccionInicialId={activeScreen.seleccionId}
          onOpenObra={(obraId, seleccionId, irAEjemplares) =>
            setScreen({ name: "obra-detail", obraId, irAEjemplares, volverA: { name: "selecciones", seleccionId: seleccionId ?? undefined } })
          }
        />
      );
      break;
    case "obra-detail":
      content = (
        <ObraDetail
          key={enviosVinculados}
          obraId={activeScreen.obraId}
          irAEjemplares={activeScreen.irAEjemplares}
          onBack={() => setScreen(activeScreen.volverA ?? { name: "obras" })}
          volverALabel={
            activeScreen.volverA?.name === "selecciones" ? t("obraDetail.volverASeleccion") : undefined
          }
        />
      );
      break;
    case "artistas":
      content = <ArtistasScreen onBack={goHome} />;
      break;
    case "ventas":
      content = <VentasReport onBack={goHome} />;
      break;
    case "galeria-perfil":
      content = <GaleriaProfileForm onBack={goHome} />;
      break;
    case "clientes":
      content = <ClientesScreen onBack={goHome} />;
      break;
    case "home":
    default:
      content = (
        <WorkspaceHome
          onEditProfile={() => setScreen({ name: "profile" })}
          onVerObras={() => setScreen({ name: "obras" })}
          onArtistas={() => setScreen({ name: "artistas" })}
          onVentas={() => setScreen({ name: "ventas" })}
          onGaleriaPerfil={() => setScreen({ name: "galeria-perfil" })}
          onClientes={() => setScreen({ name: "clientes" })}
          onManual={onManual}
        />
      );
  }

  const item = (clave: string, texto: TranslationKey, pantallas: Screen["name"][], ir: () => void): ItemMenu => ({
    clave,
    texto,
    activo: !manualAbierto && pantallas.includes(activeScreen.name),
    ir: () => {
      setVuelta((v) => v + 1);
      ir();
    },
  });
  // Sin perfil todavía no hay a dónde ir: el menú no se muestra.
  const items: ItemMenu[] = needsPersonalProfile
    ? []
    : [
        item("inicio", "menu.inicio", ["home"], goHome),
        ...(context.workspace === "galeria" ? [item("artistas", "workspaceHome.artistas", ["artistas"], () => setScreen({ name: "artistas" }))] : []),
        item("obras", "workspaceHome.obras", ["obras", "obra-detail", "nueva-obra", "tanda", "selecciones"], () => setScreen({ name: "obras" })),
        item("clientes", "workspaceHome.clientes", ["clientes"], () => setScreen({ name: "clientes" })),
        item("ventas", "workspaceHome.ventas", ["ventas"], () => setScreen({ name: "ventas" })),
        { clave: "manual", texto: "workspaceHome.manual", activo: manualAbierto, ir: onManual },
      ];

  // La "key" hace que, al tocar en el menú la sección en la que ya se está, vuelva a su comienzo.
  return (
    <MenuPrincipal items={items} onInicio={goHome}>
      <div key={vuelta} style={{ display: "contents" }}>{content}</div>
    </MenuPrincipal>
  );
}

function AppShell() {
  const { context, close } = useWorkspace();
  const { edicion, estadoLicencia } = useEdicion();
  const { t } = useLanguage();
  const [showSettings, setShowSettings] = useState(false);
  // El manual se lee tanto desde la pantalla de presentacion como desde el
  // inicio de un registro abierto: al cerrarlo se vuelve a donde se estaba.
  const [showManual, setShowManual] = useState(false);
  // Pantalla inicial "¿Por qué Recer?": solo la primera vez (se recuerda en este equipo).
  const [bienvenidaVista, setBienvenidaVista] = useState(bienvenidaYaVista);
  useForceReflowOnResize();
  useAutoScrollToAlerts();

  // "Configuración > Abrir configuración…" en el menú superior de la computadora (ver menu.rs).
  useEffect(() => {
    if (!isTauri()) return;
    const unlisten = listen("open-settings", () => setShowSettings(true));
    return () => {
      unlisten.then((f) => f());
    };
  }, []);

  useEffect(() => {
    const cerrar = () => setShowManual(false);
    window.addEventListener(EVENTO_CERRAR_MANUAL, cerrar);
    return () => window.removeEventListener(EVENTO_CERRAR_MANUAL, cerrar);
  }, []);

  // El botón "?" de cada sección puede pedir abrir el manual (ver AyudaSeccion).
  useEffect(() => {
    const abrir = () => setShowManual(true);
    window.addEventListener(EVENTO_ABRIR_MANUAL, abrir);
    return () => window.removeEventListener(EVENTO_ABRIR_MANUAL, abrir);
  }, []);

  // La edicion depende de la licencia activa (ver EdicionContext.tsx): si
  // cambia mientras hay un workspace abierto (por ejemplo, se cargo una
  // licencia distinta desde Configuracion al renovar o cambiar de plan),
  // conviene volver a la pantalla de seleccion en vez de dejar abierto un
  // workspace que la nueva licencia podria ya no habilitar.
  useEffect(() => {
    if (context) close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edicion]);

  return (
    <>
      <div className="app-topbar">
        <BrandHeader size="navbar" />
        <nav id="menu-principal" className="menu-principal" />
        <button
          type="button"
          className="settings-gear-button"
          onClick={() => setShowSettings(true)}
          aria-label={t("common.settings")}
        >
          ⚙
        </button>
      </div>
      <AvisoLicencia />
      {showManual && <ManualScreen onBack={() => setShowManual(false)} />}
      {/* Con el manual abierto la pantalla de abajo sigue montada (solo oculta), así al cerrarlo se vuelve a ella tal cual estaba. */}
      <div style={{ display: showManual ? "none" : "contents" }}>
        {estadoLicencia.estado === "cargando" ? null : estadoLicencia.estado !== "valida" ? (
          <ActivarLicencia />
        ) : context ? (
          <WorkspaceScreens key={context.workspace} onManual={() => setShowManual(true)} manualAbierto={showManual} />
        ) : !bienvenidaVista ? (
          <BienvenidaRecer onContinuar={() => setBienvenidaVista(true)} />
        ) : (
          <WorkspacePicker onManual={() => setShowManual(true)} />
        )}
      </div>
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </>
  );
}

function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <FontSizeProvider>
          <MiniaturasModoProvider>
            <EdicionProvider>
              <WorkspaceProvider>
                <AppShell />
              </WorkspaceProvider>
            </EdicionProvider>
          </MiniaturasModoProvider>
        </FontSizeProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}

export default App;
