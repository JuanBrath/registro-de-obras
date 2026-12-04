// Contenido del PDF de novedades de la versión 1.6.0 (4 de diciembre de 2026).
// Solo lo que cambió desde la 1.5.0: ver README.md.
export default {
  version: "1.6.0",
  fecha: "4 de diciembre de 2026",
  secciones: [
    {
      titulo: "Ficha de obra más fácil de leer",
      items: [
        "Al ver una obra: un resumen arriba, etiquetas (código de inventario, disponibilidad, En Lightroom) y los datos en recuadros agrupados por tema, con el nombre arriba y el valor abajo.",
        "Statement y notas quedan plegados: se ve la primera línea y se abren al tocarlos. Agregar a selección, Rehacer imágenes y Eliminar obra están en el botón Más.",
        "Al editar: el formulario se divide en secciones que se abren y cierran, cada una con el aviso de campos sin completar. Guardar cambios y Cancelar quedan siempre a la vista.",
        "Incluido en Lightroom Classic y el acceso LrC aparecen en un mismo renglón.",
      ],
    },
    {
      titulo: "Lightroom Classic",
      items: [
        "Campo nuevo en la ficha: Incluido en Lightroom Classic. Se completa solo con Sí cuando la obra llega desde Lightroom; en las demás arranca vacío y elegís Sí o No.",
        "El acceso LrC aparece en las obras que tienen archivo original y el campo en Sí. Las obras ya cargadas que no habían llegado desde Lightroom quedan sin elegir: si están en tu catálogo, marcá Sí.",
        "En la ficha de fotografía, la fecha de captura y el año de edición quedan en la misma línea.",
      ],
    },
    {
      titulo: "Copias de seguridad y carpeta de datos",
      items: [
        "La carpeta de copias de seguridad se elige una vez y queda fija hasta que la cambies. El menú de ajustes pasa a llamarse Configuración.",
        "La carpeta de datos también se puede ver desde la pantalla de presentación.",
      ],
    },
    {
      titulo: "Avisos más claros",
      items: [
        "La ficha avisa cuando falta el archivo original y deja marcado ese campo hasta resolverlo.",
        "Los mensajes usan colores según su tipo: verde para lo que salió bien, amarillo para advertencias y confirmaciones, rojo para lo que hay que resolver. Las advertencias se cierran con Esc.",
      ],
    },
    {
      titulo: "Obras, selecciones y primer uso",
      items: [
        "Botón Agregar obras dentro de cada selección, con pantalla completa al elegirlas.",
        "En Selecciones, ordenar y quitar también funciona en la vista Imágenes.",
        "El acceso a Photoshop aparece aunque la obra todavía no tenga archivo cargado: la primera vez te pide elegirlo.",
        "El recorrido inicial suma la placa Por qué Recer después de la bienvenida.",
        "Corregido un error de la ficha de obra que podía impedir abrir el programa.",
        "Manual actualizado en español e inglés.",
      ],
    },
  ],
};
