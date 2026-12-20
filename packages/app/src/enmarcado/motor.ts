// Dibuja un cuadro enmarcado sobre un lienzo: marco, paspartú, canvas, sombras y pared.
// La luz viene siempre de arriba a la izquierda. Las medidas son en centímetros.

export type TipoMarco = "clasico" | "flotante" | "invertido" | "ninguno";
export type Material = "madera" | "aluminio";
export type Trama = "liso" | "rustico" | "espejo" | "difuso" | "ampliada" | "propio";

export interface ConfigEnmarcado {
  tipo: TipoMarco;
  material: Material;
  color: string;
  acabado: "veta" | "lisa";
  perfil: "chata" | "media";
  luminosidad: number;
  ancho: number;
  paspartu: boolean;
  pColor: string;
  margen: number;
  /** Si el paspartú puede llevar un ancho distinto arriba y abajo del que tiene a los costados. */
  margenDistinto: boolean;
  margenSup: number;
  margenInf: number;
  montaje: "pisa" | "borde";
  borde: number;
  superficie: "papel" | "canvas";
  brillo: "mate" | "brillo";
  ajuste: "separado" | "filo";
  separacion: number;
  trama: Trama;
  fondo: string;
  luzFondo: number;
  ranura: number;
  fondoR: string;
  pared: string;
  /** Separación entre los cuadros de un díptico o tríptico, en cm. */
  entrePiezas?: number;
  /** Medida del lado más largo de la obra; el otro sale de la proporción de la foto. */
  ladoMayor: number;
}

/** Colores disponibles: [clave del nombre, color]. */
export type Muestra = [clave: string, color: string];

export const COLORES_VARILLA: Record<Material, Muestra[]> = {
  madera: [["natural", "#c79a63"], ["roble", "#a8763f"], ["nogal", "#5e3b24"], ["wengue", "#33231c"], ["negro", "#1b1a19"], ["blanco", "#e9e6df"]],
  aluminio: [["negro", "#222326"], ["aluminioMate", "#aeb1b4"], ["aluminioBrillante", "#c9cdd2"], ["peltre", "#6d6e6c"], ["blanco", "#e8e9ea"]],
};
export const COLORES_PASPARTU: Muestra[] = [["blanco", "#f6f5f1"], ["hueso", "#ebe5d6"], ["gris", "#a9a8a4"], ["negro", "#1e1e1e"]];
export const COLORES_FONDO: Muestra[] = [["blanco", "#f3f1ec"], ["hueso", "#e6dfcd"], ["lino", "#bba988"], ["gris", "#7d7d7a"], ["marron", "#4a3526"], ["negro", "#161616"]];
export const COLORES_PARED: Muestra[] = [["blanco", "#e8e6e1"], ["greige", "#c9c2b6"], ["gris", "#8d8d8b"], ["verde", "#5d6b5e"], ["oscura", "#35363a"]];

export const CONFIG_INICIAL: ConfigEnmarcado = {
  tipo: "clasico", material: "madera", color: "#a8763f", acabado: "veta", perfil: "chata", luminosidad: 0, ancho: 2.5,
  paspartu: true, pColor: "#f6f5f1", margen: 7, margenDistinto: false, margenSup: 7, margenInf: 7,
  montaje: "pisa", borde: 1, superficie: "papel", brillo: "mate",
  ajuste: "separado", separacion: 0.8, trama: "liso", fondo: "#161616", luzFondo: 0, ranura: 0.4, fondoR: "#161616",
  pared: "#e8e6e1", ladoMayor: 50,
};

/** El invertido usa varillas mucho más finas; el aluminio suele ser más fino que la madera. */
export function anchoSugerido(tipo: TipoMarco, material: Material): number {
  return tipo === "invertido" ? 0.6 : material === "madera" ? 2.5 : 1.2;
}

export interface ImagenCargada {
  fuente: CanvasImageSource;
  width: number;
  height: number;
  /** Lado más largo real en cm, cuando cada pieza de un conjunto tiene su medida cargada. */
  lado?: number;
}

export function medidasDelCuadro(E: ConfigEnmarcado, proporcion: number) {
  const aw = proporcion >= 1 ? E.ladoMayor : E.ladoMayor * proporcion;
  const ah = proporcion >= 1 ? E.ladoMayor / proporcion : E.ladoMayor;
  const marco = E.tipo === "ninguno" ? 0 : E.ancho * (E.tipo === "flotante" ? 0.5 : 1);
  const invertido = E.tipo === "invertido"; // finito, con la obra al ras y sin vidrio
  const bastidor = E.tipo === "ninguno" && E.superficie === "canvas"; // tela sola: no lleva paspartú
  const conP = E.tipo !== "flotante" && !invertido && !bastidor && E.paspartu;
  const separacion = E.ajuste === "filo" ? 0 : E.separacion;
  const interior = conP ? E.margen : E.tipo === "flotante" ? separacion : invertido ? E.ranura : 0; // margen o ranura
  // Con paspartú o con marco flotante separado puede pedirse una medida distinta arriba y abajo
  // (más ancho abajo, por ejemplo). A filo no tiene sentido: la separación ahí siempre es 0.
  const distinto = E.margenDistinto && (conP || (E.tipo === "flotante" && E.ajuste === "separado"));
  const iSup = distinto ? E.margenSup : interior;
  const iInf = distinto ? E.margenInf : interior;
  // Con paspartú: o tapa 5 mm de la foto, o se abre más y deja ver el papel blanco.
  const extra = !conP ? 0 : E.montaje === "pisa" ? -0.5 : E.borde;
  const base = 2 * (extra + marco);
  return { aw, ah, marco, interior, iSup, iInf, extra, separacion, invertido, bastidor, conP, tw: aw + base + 2 * interior, th: ah + base + iSup + iInf };
}

const negro = (a: number) => `rgba(0,0,0,${a})`;
const blanco = (a: number) => `rgba(255,255,255,${a})`;

// Azar repetible: la veta y las texturas no cambian cada vez que se redibuja.
function azar(semilla: number) {
  return () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
}

function nuevoLienzo(ancho: number, alto: number) {
  const c = document.createElement("canvas");
  c.width = ancho;
  c.height = alto;
  return { c, x: c.getContext("2d")! };
}

function unaVez<T>(crear: () => T): () => T {
  let valor: T | undefined;
  return () => (valor ??= crear());
}

// Grano fino para que pared y paspartú no parezcan un color plano de computadora.
const grano = unaVez(() => {
  const { c, x } = nuevoLienzo(256, 256);
  const d = x.createImageData(256, 256), r = azar(7);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = r() > 0.5 ? 255 : 0;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = r() * 16;
  }
  x.putImageData(d, 0, 0);
  return c;
});

// Trama tipo arpillera: hilos horizontales y verticales de grosor y tono desparejos.
const arpillera = unaVez(() => {
  const { c, x } = nuevoLienzo(240, 240);
  const r = azar(19), paso = 8;
  for (let n = 0; n < 240 / paso; n++) {
    const p = n * paso;
    for (const horizontal of [true, false]) {
      for (let q = 0; q < 240; q += 24) {
        const g = 3 + r() * 4;
        x.fillStyle = r() < 0.5 ? negro(0.08 + r() * 0.22) : blanco(0.06 + r() * 0.18);
        if (horizontal) x.fillRect(q, p + r() * 2, 24, g);
        else x.fillRect(p + r() * 2, q, g, 24);
      }
    }
  }
  for (let i = 0; i < 220; i++) {
    x.fillStyle = r() < 0.5 ? negro(0.3) : blanco(0.25);
    x.fillRect(r() * 236, r() * 236, 4 + r() * 10, 2 + r() * 3);
  }
  return c;
});

// Relieve del canvas: granitos con luz arriba a la izquierda y sombra abajo a la derecha.
const lienzoTela = unaVez(() => {
  const { c, x } = nuevoLienzo(240, 240);
  const r = azar(31);
  for (let py = 0; py < 240; py += 6) {
    for (let px = 0; px < 240; px += 6) {
      const cx = px + r() * 5, cy = py + r() * 5, t = 1.6 + r() * 1.6;
      for (const [d, color] of [[1.3, negro(0.35 + r() * 0.3)], [-0.9, blanco(0.3 + r() * 0.3)]] as const) {
        x.fillStyle = color;
        x.beginPath();
        x.arc(cx + d, cy + d, t, 0, 7);
        x.fill();
      }
    }
  }
  return c;
});

// Rectángulo de esquinas redondeadas (a mano: no todos los equipos tienen roundRect).
function trazoRedondeado(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radio: number) {
  ctx.beginPath();
  ctx.moveTo(x + radio, y);
  ctx.arcTo(x + w, y, x + w, y + h, radio);
  ctx.arcTo(x + w, y + h, x, y + h, radio);
  ctx.arcTo(x, y + h, x, y, radio);
  ctx.arcTo(x, y, x + w, y, radio);
  ctx.closePath();
}

export interface OpcionesDibujo {
  config: ConfigEnmarcado;
  obra: ImagenCargada;
  /** Foto ampliada en Photoshop, para el fondo "propio" del flotante. */
  fondo: ImagenCargada | null;
  /** Píxeles por centímetro. */
  escala: number;
  /** Con pared, el cuadro va centrado sobre ella; sin pared, ocupa el lienzo y el resto queda transparente. */
  conPared: boolean;
  /** Dibuja en ese punto, sin borrar ni pintar la pared (para colgar varios cuadros juntos). */
  en?: { x: number; y: number };
}

function pintarPared(ctx: CanvasRenderingContext2D, color: string): void {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = ctx.createPattern(grano(), "repeat")!;
  ctx.fillRect(0, 0, W, H);
  const luz = ctx.createLinearGradient(0, 0, W, H);
  luz.addColorStop(0, blanco(0.14));
  luz.addColorStop(0.5, "transparent");
  luz.addColorStop(1, negro(0.2));
  ctx.fillStyle = luz;
  ctx.fillRect(0, 0, W, H);
}

export function dibujarEnmarcado(ctx: CanvasRenderingContext2D, { config: E, obra, fondo, escala: s, conPared, en }: OpcionesDibujo): void {
  const W = ctx.canvas.width, H = ctx.canvas.height;

  function rect(x: number, y: number, w: number, h: number, estilo: string | CanvasGradient | CanvasPattern) {
    ctx.fillStyle = estilo;
    ctx.fillRect(x, y, w, h);
  }
  function degradado(x0: number, y0: number, x1: number, y1: number, paradas: (readonly [number, string])[]) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [p, c] of paradas) g.addColorStop(p, c);
    return g;
  }
  function patron(imagen: HTMLCanvasElement, factor: number) {
    const p = ctx.createPattern(imagen, "repeat")!;
    p.setTransform(new DOMMatrix().scale(factor));
    return p;
  }
  const textura = (x: number, y: number, w: number, h: number) => rect(x, y, w, h, patron(grano(), 1));

  // Aclara u oscurece una zona (de -60 a 60) sin borrar el dibujo.
  function aclarar(x: number, y: number, w: number, h: number, lum: number) {
    if (!lum) return;
    const v = Math.round(255 * (lum > 0 ? (lum / 100) * 0.75 : 1 + lum / 100));
    ctx.globalCompositeOperation = lum > 0 ? "screen" : "multiply";
    rect(x, y, w, h, `rgb(${v},${v},${v})`);
    ctx.globalCompositeOperation = "source-over";
  }

  // La obra impresa: imagen + textura del soporte + reflejo según el acabado.
  function imprimir(x: number, y: number, w: number, h: number, radio: number) {
    ctx.save();
    trazoRedondeado(ctx, x, y, w, h, radio);
    ctx.clip();
    ctx.drawImage(obra.fuente, x, y, w, h);
    if (E.superficie === "canvas") {
      ctx.globalAlpha = 0.18;
      rect(x, y, w, h, patron(lienzoTela(), Math.max(s / 30, 0.55)));
      ctx.globalAlpha = 1;
    } else textura(x, y, w, h);
    if (E.brillo === "brillo") {
      rect(x, y, w, h, degradado(x, y, x + w, y + h, [
        [0, blanco(0.05)], [0.2, blanco(0.22)], [0.34, blanco(0.03)], [0.5, "transparent"],
        [0.58, blanco(0.11)], [0.66, "transparent"], [1, negro(0.05)]]));
    } else rect(x, y, w, h, "rgba(190,185,180,.07)"); // el mate suaviza apenas los negros
    if (radio) { // la tela dobla sobre el bastidor
      const d = radio * 2.2;
      const luz = [[0, negro(0.22)], [0.3, blanco(0.28)], [1, "transparent"]] as const;
      const sombra = [[0, negro(0.4)], [0.4, negro(0.14)], [1, "transparent"]] as const;
      rect(x, y, w, d, degradado(0, y, 0, y + d, [...luz]));
      rect(x, y, d, h, degradado(x, 0, x + d, 0, [...luz]));
      rect(x, y + h - d, w, d, degradado(0, y + h, 0, y + h - d, [...sombra]));
      rect(x + w - d, y, d, h, degradado(x + w, 0, x + w - d, 0, [...sombra]));
    }
    ctx.restore();
  }

  // Un lado de la varilla, dibujado "acostado": y=0 es el borde de afuera, y=a el de adentro.
  function lado(largo: number, a: number, luz: number, semilla: number) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(largo, 0);
    ctx.lineTo(largo - a, a);
    ctx.lineTo(a, a);
    ctx.closePath();
    ctx.clip();
    rect(0, 0, largo, a, E.color);
    const r = azar(semilla);
    if (E.material === "madera") {
      const veta = E.color === "#e9e6df" || E.color === "#1b1a19" ? 0.45 : 1; // pintada: veta apenas visible
      for (let i = 0; E.acabado === "veta" && i < a * 1.6; i++) {
        const y = r() * a, fase = r() * 7, onda = r() * a * 0.05, per = 120 + r() * 500;
        ctx.strokeStyle = r() < 0.7 ? negro((0.04 + r() * 0.2) * veta) : blanco((0.03 + r() * 0.1) * veta);
        ctx.lineWidth = 0.5 + r() * 2.5;
        ctx.beginPath();
        for (let x = 0; x <= largo + 20; x += 20) ctx.lineTo(x, y + Math.sin(x / per + fase) * onda);
        ctx.stroke();
      }
      // Perfil: canto exterior iluminado, frente plano y labio interior que baja.
      rect(0, 0, largo, a, degradado(0, 0, 0, a, [
        [0, blanco(0.3)], [0.07, blanco(0.06)], [0.12, "transparent"],
        [0.8, negro(0.08)], [0.83, blanco(0.2)], [0.9, negro(0.12)], [1, negro(0.45)]]));
    } else {
      const brillante = E.color === "#c9cdd2", mate = E.color === "#aeb1b4" || E.color === "#6d6e6c";
      const k = brillante ? 1.35 : mate ? 0.5 : 0.8; // cuánto refleja
      if (mate) for (let i = 0; i < a * 2; i++) rect(0, r() * a, largo, 1, r() < 0.5 ? blanco(r() * 0.08) : negro(r() * 0.08));
      const perfil: [number, (a: number) => string, number][] = E.perfil === "media"
        ? [[0, negro, 0.55], [0.12, negro, 0.15], [0.34, blanco, 0.6], [0.42, blanco, 0.35], [0.62, negro, 0.08], [0.85, negro, 0.35], [1, negro, 0.65]]
        : [[0, blanco, 0.65], [0.08, blanco, 0.08], [0.5, blanco, 0.04], [0.88, negro, 0.1], [0.9, blanco, 0.4], [1, negro, 0.45]];
      rect(0, 0, largo, a, degradado(0, 0, 0, a, perfil.map(([p, c, v]) => [p, c(Math.min(v * k, 1))] as const)));
      if (brillante) rect(0, 0, largo, a, degradado(0, 0, largo, 0, [
        [0, "transparent"], [0.22, blanco(0.35)], [0.38, negro(0.18)], [0.62, "transparent"], [0.8, blanco(0.25)], [1, negro(0.1)]]));
    }
    if (E.material === "madera") aclarar(0, 0, largo, a, E.luminosidad);
    rect(0, 0, largo, a, luz >= 0 ? blanco(luz) : negro(-luz));
    ctx.restore();
  }

  // Los cuatro lados cortados a 45°.
  function varilla(x: number, y: number, w: number, h: number, a: number) {
    const lados = [[x, y, 0, w, 0.1, 11], [x + w, y, Math.PI / 2, h, -0.14, 23],
      [x + w, y + h, Math.PI, w, -0.24, 37], [x, y + h, -Math.PI / 2, h, 0.02, 53]] as const;
    for (const [px, py, giro, largo, luz, semilla] of lados) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(giro);
      lado(largo, a, luz, semilla);
      ctx.restore();
    }
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = negro(0.35);
    ctx.beginPath(); // juntas de las esquinas
    for (const [px, py, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]]) {
      ctx.moveTo(px, py);
      ctx.lineTo(px + dx * a, py + dy * a);
    }
    ctx.stroke();
  }

  // Sombra que tira el borde hacia adentro de la obra.
  function sombraInterior(x: number, y: number, w: number, h: number, d: number) {
    rect(x, y, w, d, degradado(0, y, 0, y + d, [[0, negro(0.42)], [1, "transparent"]]));
    rect(x, y, d, h, degradado(x, 0, x + d, 0, [[0, negro(0.3)], [1, "transparent"]]));
    rect(x, y + h - d / 4, w, d / 4, degradado(0, y + h, 0, y + h - d / 4, [[0, negro(0.15)], [1, "transparent"]]));
  }

  // Sombra suave en los cuatro bordes: ancha para el volumen y angosta donde apoya el marco.
  function sombraBorde(x: number, y: number, w: number, h: number, d: number, fuerza: number) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const g = d * 3;
    for (const [borroso, dx, dy, alfa] of [[d, d * 0.15, d * 0.25, 0.5], [d * 0.22, 0, d * 0.08, 0.45]]) {
      ctx.shadowColor = negro(alfa * fuerza);
      ctx.shadowBlur = borroso * 1.6;
      ctx.shadowOffsetX = dx;
      ctx.shadowOffsetY = dy;
      ctx.beginPath();
      ctx.rect(x - g, y - g, w + 2 * g, h + 2 * g);
      ctx.rect(x, y, w, h); // agujero: solo la sombra cae adentro
      ctx.fillStyle = "#000";
      ctx.fill("evenodd");
    }
    ctx.restore();
  }

  function sombraCaida(x: number, y: number, w: number, h: number, fuerza: number, radio: number) {
    ctx.save();
    for (const [dy, borroso, alfa] of [[1.4 * fuerza, 3 * fuerza, 0.3], [0.35 * fuerza, 0.6 * fuerza, 0.35]]) {
      ctx.shadowColor = negro(alfa);
      ctx.shadowBlur = borroso;
      ctx.shadowOffsetX = dy * 0.55;
      ctx.shadowOffsetY = dy;
      ctx.fillStyle = "#555";
      trazoRedondeado(ctx, x, y, w, h, radio);
      ctx.fill();
    }
    ctx.restore();
  }

  // Corte en bisel del paspartú: se ve el alma blanca del cartón.
  function bisel(x: number, y: number, w: number, h: number, b: number) {
    const lados: [string, number[][]][] = [
      ["#c9c6bd", [[x - b, y - b], [x + w + b, y - b], [x + w, y], [x, y]]],
      ["#d9d6ce", [[x - b, y - b], [x, y], [x, y + h], [x - b, y + h + b]]],
      ["#f4f2ec", [[x + w + b, y - b], [x + w + b, y + h + b], [x + w, y + h], [x + w, y]]],
      ["#fffdf8", [[x - b, y + h + b], [x, y + h], [x + w, y + h], [x + w + b, y + h + b]]],
    ];
    for (const [color, puntos] of lados) {
      ctx.fillStyle = color;
      ctx.beginPath();
      puntos.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.closePath();
      ctx.fill();
    }
  }

  // Continúa la imagen por fuera de sus bordes (x, y, w, h es donde está la obra).
  function continuarImagen(x: number, y: number, w: number, h: number, hx: number, hy: number, hw: number, hh: number) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(hx, hy, hw, hh);
    ctx.clip();
    if (E.trama === "espejo") { // ocho copias reflejadas: cada borde empalma consigo mismo
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
        ctx.save();
        ctx.translate(x + w / 2 + i * w, y + h / 2 + j * h);
        ctx.scale(i ? -1 : 1, j ? -1 : 1);
        ctx.drawImage(obra.fuente, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
    } else if (E.trama === "ampliada") { // la misma foto más grande, en foco y sin deformar
      const k = Math.max(hw / obra.width, hh / obra.height);
      ctx.drawImage(obra.fuente, hx + (hw - obra.width * k) / 2, hy + (hh - obra.height * k) / 2, obra.width * k, obra.height * k);
    } else if (E.trama === "propio" && fondo) {
      // A la misma escala que la obra y centrado, así el dibujo empalma. Si no llega a cubrir, se agranda.
      const k = Math.max(w / obra.width, hw / fondo.width, hh / fondo.height);
      ctx.drawImage(fondo.fuente, x + (w - fondo.width * k) / 2, y + (h - fondo.height * k) / 2, fondo.width * k, fondo.height * k);
    } else { // achicar mucho y volver a agrandar la desenfoca
      const reducir = (img: CanvasImageSource, ancho: number) => {
        const { c, x: cx } = nuevoLienzo(ancho, Math.max(1, Math.round((ancho * hh) / hw)));
        cx.drawImage(img, 0, 0, c.width, c.height);
        return c;
      };
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(reducir(reducir(reducir(obra.fuente, 96), 24), 192), hx, hy, hw, hh);
    }
    ctx.restore();
  }

  const med = medidasDelCuadro(E, obra.width / obra.height);
  const w = med.tw * s, h = med.th * s;
  const x = en ? en.x : conPared ? (W - w) / 2 : 0, y = en ? en.y : conPared ? (H - h) / 2 : 0;
  const m = med.marco * s, i = med.interior * s;
  // En canvas el borde es redondeado, salvo que lo tape el marco clásico o el paspartú.
  const radio = E.superficie === "canvas" && E.tipo !== "clasico" && !med.conP ? 0.45 * s : 0;

  if (!en) ctx.clearRect(0, 0, W, H);
  if (conPared) {
    if (!en) pintarPared(ctx, E.pared);
    // El bastidor separa más el cuadro de la pared.
    sombraCaida(x, y, w, h, med.invertido || (radio && !m) ? s * 2.2 : s, m ? 0 : radio);
  }

  const hx = x + m, hy = y + m, hw = w - 2 * m, hh = h - 2 * m; // hueco del marco
  const e = med.extra * s;
  const vx = hx + i, vy = hy + med.iSup * s, vw = med.aw * s + 2 * e, vh = med.ah * s + 2 * e; // ventana
  const ox = vx + e, oy = vy + e, ow = med.aw * s, oh = med.ah * s; // obra

  if (E.tipo === "flotante") {
    if (i) {
      rect(hx, hy, hw, hh, E.fondo);
      if (E.trama === "rustico") {
        rect(hx, hy, hw, hh, patron(arpillera(), s / 40)); // un hilo cada 2 mm
        ctx.globalAlpha = 0.35;
        rect(hx, hy, hw, hh, E.fondo);
        ctx.globalAlpha = 1;
      } else if (E.trama === "liso" || (E.trama === "propio" && !fondo)) textura(hx, hy, hw, hh);
      else continuarImagen(ox, oy, ow, oh, hx, hy, hw, hh);
      aclarar(hx, hy, hw, hh, E.luzFondo);
      sombraBorde(hx, hy, hw, hh, Math.min(i, s) * 0.9, 1);
      sombraCaida(ox, oy, ow, oh, s * 0.45, radio);
    } else if (radio) rect(ox, oy, ow, oh, "#111"); // fondo que asoma en las esquinas
    imprimir(ox, oy, ow, oh, radio);
    if (!radio) {
      rect(ox, oy, ow, 2, blanco(0.35));
      rect(ox, oy, 2, oh, blanco(0.2));
      rect(ox, oy + oh - 3, ow, 3, negro(0.35));
      rect(ox + ow - 3, oy, 3, oh, negro(0.35));
    }
    if (!i) sombraBorde(ox, oy, ow, oh, 0.4 * s, 0.8);
  } else if (med.conP) {
    rect(hx, hy, hw, hh, E.pColor);
    textura(hx, hy, hw, hh);
    ctx.save();
    ctx.beginPath();
    ctx.rect(vx, vy, vw, vh);
    ctx.clip();
    rect(vx, vy, vw, vh, "#fbfaf6"); // papel de la copia
    textura(vx, vy, vw, vh);
    imprimir(ox, oy, ow, oh, 0);
    ctx.restore();
    sombraInterior(vx, vy, vw, vh, 0.25 * s);
    const b = 0.22 * s;
    bisel(vx, vy, vw, vh, b);
    ctx.strokeStyle = negro(0.16);
    ctx.lineWidth = 1.5; // filo del corte
    ctx.strokeRect(vx - b, vy - b, vw + 2 * b, vh + 2 * b);
    sombraBorde(hx, hy, hw, hh, (m ? 1.6 : 0.4) * s, m ? 1 : 0.5);
  } else if (med.invertido) {
    if (i) { // ranura
      rect(hx, hy, hw, hh, E.fondoR);
      textura(hx, hy, hw, hh);
      sombraBorde(hx, hy, hw, hh, i * 0.6, 0.8);
      sombraCaida(ox, oy, ow, oh, s * 0.25, radio);
    } else if (radio) rect(ox, oy, ow, oh, "#111");
    imprimir(ox, oy, ow, oh, radio);
    if (!radio) {
      rect(ox, oy, ow, 2, blanco(0.3));
      rect(ox, oy + oh - 2, ow, 2, negro(0.35));
    }
    if (!i) {
      ctx.strokeStyle = negro(0.6);
      ctx.lineWidth = 2;
      trazoRedondeado(ctx, ox, oy, ow, oh, radio);
      ctx.stroke();
    }
  } else {
    imprimir(ox, oy, ow, oh, radio);
    if (m) sombraBorde(hx, hy, hw, hh, 0.6 * s, 1);
  }
  if (m) varilla(x, y, w, h, m);

  if (E.tipo === "clasico" && E.superficie === "papel") { // reflejo muy suave del vidrio
    rect(hx, hy, hw, hh, degradado(hx, hy, hx + hw, hy + hh,
      [[0, blanco(0.07)], [0.38, blanco(0.025)], [0.39, "transparent"], [1, "transparent"]]));
  }
}

/** Cómo se cuelgan juntas las piezas (una sola si la obra es de una pieza). Medidas en cm. */
export interface Colgado {
  columnas: number;
  /** Separación entre cuadros. */
  hueco: number;
}

/**
 * Ubica los cuadros de cada pieza. "ladoMayor" de la configuración vale para la pieza más grande; las demás
 * guardan con ella la misma proporción que tienen sus imágenes.
 */
export function medidasDelConjunto(config: ConfigEnmarcado, piezas: ImagenCargada[], { columnas, hueco }: Colgado) {
  const lado = (p: ImagenCargada) => p.lado ?? Math.max(p.width, p.height);
  const mayor = Math.max(...piezas.map(lado));
  const cuadros = piezas.map((obra) => {
    const propia = { ...config, ladoMayor: (config.ladoMayor * lado(obra)) / mayor };
    return { obra, config: propia, med: medidasDelCuadro(propia, obra.width / obra.height), x: 0, y: 0 };
  });
  const filas = Math.ceil(cuadros.length / columnas);
  const anchos = Array.from({ length: columnas }, (_, c) =>
    Math.max(0, ...cuadros.filter((__, i) => i % columnas === c).map((q) => q.med.tw)),
  );
  const altos = Array.from({ length: filas }, (_, f) =>
    Math.max(0, ...cuadros.filter((__, i) => Math.floor(i / columnas) === f).map((q) => q.med.th)),
  );
  const antes = (lista: number[], i: number) => lista.slice(0, i).reduce((a, b) => a + b + hueco, 0);
  cuadros.forEach((q, i) => {
    const c = i % columnas, f = Math.floor(i / columnas);
    q.x = antes(anchos, c) + (anchos[c] - q.med.tw) / 2;
    q.y = antes(altos, f) + (altos[f] - q.med.th) / 2;
  });
  return { cuadros, tw: antes(anchos, columnas) - hueco, th: antes(altos, filas) - hueco };
}

export function dibujarConjunto(
  ctx: CanvasRenderingContext2D,
  { config, piezas, colgado, fondo, escala, conPared }: Omit<OpcionesDibujo, "obra" | "en"> & { piezas: ImagenCargada[]; colgado: Colgado },
): void {
  if (piezas.length === 1) return dibujarEnmarcado(ctx, { config, obra: piezas[0], fondo, escala, conPared });
  const { cuadros, tw, th } = medidasDelConjunto(config, piezas, colgado);
  const x0 = conPared ? (ctx.canvas.width - tw * escala) / 2 : 0;
  const y0 = conPared ? (ctx.canvas.height - th * escala) / 2 : 0;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  if (conPared) pintarPared(ctx, config.pared);
  for (const q of cuadros) {
    dibujarEnmarcado(ctx, { config: q.config, obra: q.obra, fondo, escala, conPared, en: { x: x0 + q.x * escala, y: y0 + q.y * escala } });
  }
}
