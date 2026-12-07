/**
 * Textos de «Acerca de» (/acerca-de) y de «Cómo se procesan los datos» (/fuentes). Los usan la página de React y el
 * HTML prerenderizado (scripts/paginas.ts), así las dos versiones dicen lo mismo. El criterio completo está en
 * docs/procesos/metodologia.md: si cambia ahí, se cambia acá.
 */

export const REPO_URL = "https://github.com/unllamas/mendoza-transparente";

/** Qué es el proyecto, quién lo hace y cómo se sostiene: un título y un párrafo por punto. */
export const ABOUT_POINTS: { id: string; title: string; text: string }[] = [
  {
    id: "que-es",
    title: "Qué es",
    text: "Mendoza Transparente reúne los datos públicos de la provincia de Mendoza que están dispersos en decenas de sitios oficiales, PDF y planillas: funcionarios, leyes, compras del Estado, presupuesto, deuda, empleo público y municipios. Los ordena y los explica para que cualquier persona pueda ver en qué se gasta la plata, quién decide y qué falta publicar.",
  },
  {
    id: "quien-lo-hace",
    title: "Quién lo hace",
    text: "Es un proyecto ciudadano de código abierto, hecho desde Mendoza. Todo el código, cada archivo descargado y cada cambio están a la vista en GitHub, con su fecha y quién lo hizo.",
  },
  {
    id: "independiente",
    title: "Independiente y apartidario",
    text: "No responde a ningún partido, gobierno ni empresa. Las mismas fórmulas y los mismos cortes se aplican a todas las gestiones, y un patrón en los datos se presenta como una señal para mirar de cerca, nunca como una acusación.",
  },
  {
    id: "financiamiento",
    title: "Cómo se financia",
    text: "No tiene financiamiento: no recibe plata de gobiernos, partidos ni empresas, y no tiene publicidad. Funciona con planes gratuitos de servicios en la nube y con el tiempo de quienes lo hacen.",
  },
  {
    id: "contacto",
    title: "Cómo contactarnos",
    text: "Para avisar un error, sugerir un dato o contar la respuesta a un pedido de información, está el formulario de «Participá». Para proponer un cambio en el código o en los datos, se puede abrir un issue en GitHub.",
  },
];

/** Qué se hace con cada archivo oficial, de la descarga a la página. */
export const METHOD_STEPS: { title: string; text: string }[] = [
  {
    title: "Se descarga de la fuente oficial",
    text: "Un programa por fuente baja los archivos que publica cada organismo: COMPR.AR, el Boletín Oficial, la Legislatura, la Oficina de Ética Pública, el presupuesto y su ejecución, los informes de la Ley de Responsabilidad Fiscal, los sitios de los 18 municipios, el INDEC y la Junta Electoral. Pide de a un archivo, con pausas, y solo lo que el Estado publica.",
  },
  {
    title: "Se guarda tal cual",
    text: "Cada archivo se guarda en el repositorio público con su fecha de descarga y su huella digital (sha256), y nunca se edita ni se borra. Así se puede comprobar qué decía la fuente ese día aunque después la cambien o la saquen.",
  },
  {
    title: "Se ordena en tablas",
    text: "Cada archivo se pasa a tablas CSV con columnas fijas, que se pueden descargar. Los nombres de municipios, organismos y partidos se unifican, y los montos quedan en pesos de cada momento. Se quitan los datos personales (DNI, CUIL, domicilios) antes de archivar.",
  },
  {
    title: "Se compara en pesos de hoy",
    text: "Para comparar años con distinta inflación, los montos se llevan a pesos del último mes disponible con el IPC del INDEC, y cada página dice a qué mes. Un año en curso se compara con los mismos meses del anterior, nunca con un año completo.",
  },
  {
    title: "Se cruza con criterio conservador",
    text: "Una declaración jurada se asigna a un funcionario solo si el nombre coincide sin dudas. Si dos fuentes oficiales no coinciden, se muestran las dos. Si un dato no está publicado, no se estima: se marca como no publicado y se puede pedir con la Ley 9070.",
  },
  {
    title: "Se actualiza cada semana",
    text: "Las fuentes se vuelven a descargar todos los lunes y, las mensuales, el día 3 de cada mes. Cada fuente de esta página dice cada cuánto publica el organismo y cuándo fue la última descarga.",
  },
  {
    title: "Se corrige si hay un error",
    text: "Cada página tiene un link para reportar un error. Lo revisamos contra la fuente oficial y, si corresponde, lo corregimos en el próximo cambio.",
  },
];
