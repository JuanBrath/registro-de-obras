import { medidasDelConjunto, type Colgado, type ConfigEnmarcado, type ImagenCargada } from "./motor.js";

const num = (v: number) => String(Math.round(v * 10) / 10);

/** Una línea con flechas en los dos extremos (como una cota de plano). */
function flechaDoble(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, grosor: number) {
  const angulo = Math.atan2(y2 - y1, x2 - x1);
  const p = 7 * grosor;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = 3 * grosor;
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  ctx.lineWidth = 2 * grosor;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  for (const [x, y, dir] of [
    [x1, y1, angulo],
    [x2, y2, angulo + Math.PI],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - p * Math.cos(dir - 0.45), y - p * Math.sin(dir - 0.45));
    ctx.lineTo(x - p * Math.cos(dir + 0.45), y - p * Math.sin(dir + 0.45));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Una cota: la flecha doble, con su medida en un cartelito centrado sobre la línea. */
function cota(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, texto: string, fuente: number, grosor: number) {
  flechaDoble(ctx, x1, y1, x2, y2, grosor);
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  ctx.font = `700 ${fuente}px Montserrat, sans-serif`;
  const anchoTexto = ctx.measureText(texto).width;
  const padX = fuente * 0.5, padY = fuente * 0.34;
  const bw = anchoTexto + padX * 2, bh = fuente + padY * 2;
  ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
  ctx.fillRect(mx - bw / 2, my - bh / 2, bw, bh);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(texto, mx, my + fuente * 0.04);
}

/**
 * Dibuja, encima de lo que ya pintó dibujarEnmarcado/dibujarConjunto, flechas con el ancho y el alto totales,
 * el paspartú o la separación del marco flotante (si corresponde) y la separación entre piezas de un conjunto.
 *
 * "factor" compensa que, en la vista previa en vivo, el lienzo se dibuja a una resolución (en píxeles) mucho
 * mayor que el tamaño con el que se lo ve en pantalla (el CSS lo achica para que entre en la ventana): sin esto
 * el texto sale nítido pero diminuto. Se calcula como "ancho real del lienzo / ancho en pantalla" y vale 1 para
 * el lienzo de descarga (que no se muestra, así que no hay achique que compensar).
 */
export function dibujarMedidasSuperpuestas(
  ctx: CanvasRenderingContext2D,
  config: ConfigEnmarcado,
  piezas: ImagenCargada[],
  colgado: Colgado,
  escala: number,
  conPared: boolean,
  tx: (clave: string, vars?: Record<string, string>) => string,
  factor = 1,
) {
  const { cuadros, tw, th } = medidasDelConjunto(config, piezas, colgado);
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const x0 = conPared ? (W - tw * escala) / 2 : 0;
  const y0 = conPared ? (H - th * escala) / 2 : 0;
  const fuente = Math.max(18, Math.round(escala * 0.75)) * factor;
  const gap = Math.round(fuente * 1.7);

  cota(ctx, x0, y0 + th * escala + gap, x0 + tw * escala, y0 + th * escala + gap, `${num(tw)} cm`, fuente, factor);
  cota(ctx, x0 + tw * escala + gap, y0, x0 + tw * escala + gap, y0 + th * escala, `${num(th)} cm`, fuente, factor);

  for (const q of cuadros) {
    const px = x0 + q.x * escala, py = y0 + q.y * escala;
    const w = q.med.tw * escala, h = q.med.th * escala;
    const m = q.med.marco * escala, i = q.med.interior * escala;
    const hx = px + m, hy = py + m, hh = h - 2 * m;

    if (q.med.marco > 0) {
      // El flotante dibuja la varilla a la mitad del ancho configurado (med.marco), pero la medida que
      // se muestra es la que el usuario puso en "Ancho del frente" (q.config.ancho), no la mitad.
      cota(ctx, px, py + m / 2, px + m, py + m / 2, tx("cotaMarco", { v: num(q.config.ancho) }), fuente * 0.85, factor);
    }

    if (q.med.interior > 0 && (q.med.conP || q.config.tipo === "flotante")) {
      // Si arriba y abajo quedaron distintos (paspartú o separación flotante con "medida distinta"),
      // la etiqueta lateral y las de arriba/abajo usan la palabra que corresponda a cada caso.
      const distinto = q.med.iSup !== q.med.iInf;
      const etiqueta = distinto
        ? tx(q.med.conP ? "cotaMargenAncho" : "cotaSeparacionAncho", { v: num(q.med.interior) })
        : tx(q.med.conP ? "cotaPaspartu" : "cotaSeparacion", { v: num(q.med.interior) });
      // A media altura del costado izquierdo: el margen lateral ocupa todo ese alto, así no se cruza
      // con la del marco (arriba) ni con las de arriba/abajo (si son distintas).
      cota(ctx, hx, hy + hh / 2, hx + i, hy + hh / 2, etiqueta, fuente * 0.85, factor);
      if (distinto) {
        const cx = px + w / 2;
        const iSup = q.med.iSup * escala, iInf = q.med.iInf * escala;
        const claveSup = q.med.conP ? "cotaMargenSuperior" : "cotaSeparacionSuperior";
        const claveInf = q.med.conP ? "cotaMargenInferior" : "cotaSeparacionInferior";
        cota(ctx, cx - iSup / 2, hy + iSup / 2, cx + iSup / 2, hy + iSup / 2, tx(claveSup, { v: num(q.med.iSup) }), fuente * 0.85, factor);
        cota(ctx, cx - iInf / 2, hy + hh - iInf / 2, cx + iInf / 2, hy + hh - iInf / 2, tx(claveInf, { v: num(q.med.iInf) }), fuente * 0.85, factor);
      }
    }
  }

  if (cuadros.length > 1 && colgado.hueco > 0) {
    const [a, b] = cuadros;
    const ax = x0 + a.x * escala, ay = y0 + a.y * escala, aw = a.med.tw * escala, ah = a.med.th * escala;
    const bx = x0 + b.x * escala, by = y0 + b.y * escala, bw = b.med.tw * escala, bh = b.med.th * escala;
    const etiqueta = tx("cotaEntrePiezas", { v: num(colgado.hueco) });
    if (colgado.columnas > 1) {
      const y = Math.max(ay, by) + Math.min(ah, bh) / 2;
      cota(ctx, ax + aw, y, bx, y, etiqueta, fuente * 0.85, factor);
    } else {
      const x = Math.max(ax, bx) + Math.min(aw, bw) / 2;
      cota(ctx, x, ay + ah, x, by, etiqueta, fuente * 0.85, factor);
    }
  }
}
