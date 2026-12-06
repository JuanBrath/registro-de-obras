// Modo "solo lectura" (abono vencido): se pueden ver, buscar y exportar los datos, pero no escribirlos.
// Es una red de seguridad en el lugar por el que pasa TODA escritura a la base: las pantallas avisan
// con un cartel, y si alguna acción igual intenta guardar, falla con un mensaje claro en vez de guardar.
// Abrir un registro (que puede migrar la base a una versión nueva) se hace dentro de permitirEscrituras().
let soloLectura = false;
let escriturasPermitidas = 0;

export const MENSAJE_SOLO_LECTURA =
  "Recer está en modo solo lectura porque tu abono venció. Renovalo para volver a cargar y editar. / Recer is read-only because your subscription expired. Renew it to add and edit again.";

export function setSoloLectura(valor: boolean): void {
  soloLectura = valor;
}

export async function permitirEscrituras<T>(fn: () => Promise<T>): Promise<T> {
  escriturasPermitidas++;
  try {
    return await fn();
  } finally {
    escriturasPermitidas--;
  }
}

function esConsulta(sql: string): boolean {
  return /^\s*(select|pragma|explain)\b/i.test(sql);
}

export function bloqueaEscritura(sql?: string): boolean {
  if (!soloLectura || escriturasPermitidas > 0) return false;
  return sql === undefined || !esConsulta(sql);
}
