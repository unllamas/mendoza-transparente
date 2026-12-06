# Recuperar las búsquedas de Google

El 9/11/2026 las visitas desde Google cayeron más del 90 % de un día para el otro. Terminada la actualización de Google de noviembre (cerca del 24/11), no volvieron. Este plan reúne:

- el diagnóstico con los datos de Search Console del 29/11;
- lo que sirve de cuatro guías de SEO y de dos devoluciones de gente que hace SEO;
- las etapas para volver a posicionarnos, con los archivos a tocar en cada una.

La idea de fondo: que el sitio funcione como **un portal de actualizaciones sobre el Estado de Mendoza**. Pocas páginas, cada una con algo que responder, fechadas y renovadas cuando cambian los datos, y una sección que cuenta cada semana qué hay de nuevo.

## Diagnóstico (29/11/2026)

Datos: Search Console (la semana del 31/10 al 6/11 contra la del 21/11 al 27/11, más indexación y estadísticas de rastreo) y PostHog.

| Pregunta | Respuesta | Dato |
|---|---|---|
| ¿Se desindexaron páginas? | **No** | Indexadas: 715 el 6/11, 747 el 22/11 |
| ¿Hay un problema técnico? | **No** | Rastreo parejo (100 a 600 pedidos por día), 98,6 % de respuestas 200, host «sin problemas», `robots.txt` y sitemap (894 URL) bien |
| ¿Hubo un cambio en el sitio cerca de la caída? | **No** | La última publicación antes del 9/11 fue el 2/11 |
| ¿Hay acciones manuales o problemas de seguridad? | **No** | Las dos secciones, vacías |
| ¿Cambió el ranking? | **Sí, en todo el sitio** | Posición media: 7 → 30 en Argentina. Impresiones semanales: 4.403 → 141. Clics: 120 → 6 |

La caída fue de un día para el otro (293 impresiones el 8/11, 22 el 9/11) y pareja en todas las secciones:

| Sección | Impresiones antes → después | Clics antes → después |
|---|---|---|
| Municipios | 1.103 → 21 | 22 → 1 |
| Proveedores | 797 → 37 | 13 → 1 |
| Diputados provinciales | 710 → 12 | 21 → 1 |
| Senadores provinciales | 332 → 6 | 18 → 1 |
| Datos | 266 → 14 | 6 → 0 |
| Leyes | 245 → 28 | 16 → 1 |
| Partidos | 221 → 1 | 4 → 0 |

Las páginas siguen indexadas, pero Google las bajó de la primera página a la tercera o más abajo. Por ejemplo, `/municipios/san-martin` pasó de la posición 9,6 a la 73. Las consultas siguen siendo las mismas: Google no nos cambió de tema, le bajó la nota a todo el sitio.

**Lectura.** No es una penalización manual ni un problema técnico: es una evaluación de calidad del sitio entero. Un sitio de un mes con 894 páginas armadas con la misma plantilla y poco texto propio entra en lo que Google llama «abuso de contenido a escala»: muchas páginas generadas que no suman valor. Además, un portal sobre elecciones y gobierno cae en los temas sensibles (YMYL), donde Google pide más señales de confianza. Las muestras:

| Página | Palabras en el contenido principal |
|---|---|
| Ficha de proveedor (`/proveedores/clisa-interior-…`) | 80 |
| Ficha de legislador (`/funcionarios/diputados-provinciales/janina-ortiz`) | 131 |
| Ficha de municipio (`/municipios/tupungato`) | 236 |
| Partido (`/partidos/la-union-mendocina`) | 274 |
| Ley (`/leyes/9516`) | 301 |

Otras señales que encontramos:

- **Plantillas repetidas:** las fichas de personas dicen «Diputado/a provincial» y «Su sueldo no está publicado» en decenas de páginas.
- **Dos páginas para la misma búsqueda:** `/poblacion` y `/datos/poblacion` compiten por «población de Mendoza» (402 y 342 impresiones en tres meses, con 3 y 2 clics).
- **Fechas que se mueven solas:** 16 tipos de página llevan `lastmod: hoy` en el sitemap, así que cambian de fecha en cada build aunque no cambie nada. La guía de Sanity lo marca como contraproducente.
- **El portal dejó de actualizarse:** la última semana publicada en `/novedades` es la del 26/10.

### Lo que la gente buscaba y no encontraba (3 meses, antes de la caída)

| Patrón | Ejemplo | Impresiones | Clics | Posición |
|---|---|---|---|---|
| Habitantes de un municipio | «cuantos habitantes tiene san martin mendoza» (y 12 municipios más) | unas 200 | 0 | 7 a 12 |
| Partido de un legislador | «janina ortiz de que partido es» | 188 | 8 | 7,9 |
| Preguntas largas, como las de ChatGPT | «¿quiénes son los legisladores provinciales de mendoza más activos?» | 28 | 0 | 5,6 |
| Trayectoria de una persona | «¿cómo ha sido la trayectoria política de martín kerchner?» | 28 | 0 | 8,0 |
| Ley por número | «ley 9735 mendoza pdf» | 62 | 13 | 2,6 |

Páginas en las posiciones 4 a 20 con mucha impresión y casi ningún clic: `/datos/poblacion`, `/poblacion`, `/municipios/san-martin`, `/datos/boletin-oficial`, `/municipios`, `/datos/legislatura`, las fichas de Guaymallén, Tupungato, Tunuyán, Las Heras, Lavalle, Junín y Malargüe, `/funcionarios/senadores-provinciales`, las fichas de Martín Kerchner y Gustavo Cairo, `/leyes/9516` y `/partidos/la-union-mendocina`. Son las primeras a mejorar: Google ya las asocia con la búsqueda.

## Qué tomamos de las guías de SEO

Se leyeron cuatro guías para agentes de [skills.sh](https://www.skills.sh): [seo-audit](https://www.skills.sh/coreyhaines31/marketingskills/seo-audit) y [programmatic-seo](https://www.skills.sh/coreyhaines31/marketingskills/programmatic-seo) de Corey Haines, [seo-aeo-best-practices](https://www.skills.sh/sanity-io/agent-toolkit/seo-aeo-best-practices) de Sanity y [seo-content](https://www.skills.sh/agricidaniel/claude-seo/seo-content) de claude-seo. También dos devoluciones: una de un consultor con 11 años de SEO y una lista de 30 prácticas para posicionar en buscadores y en motores de IA.

| Práctica | De dónde | Cómo la aplicamos |
|---|---|---|
| Diagnosticar en orden: rastreo e indexación, técnica, página, contenido y autoridad | seo-audit, consultor | Ya hecho (arriba). Lo técnico está sano; el problema es de contenido |
| «Mejor 100 páginas buenas que 10.000 finas.» Cambiar solo el nombre en un texto idéntico es contenido fino. Para variantes muy finas, `noindex` | programmatic-seo, lista (18 y 19) | Etapa 1: achicar lo que Google evalúa, con un criterio por tipo de ficha |
| Los datos públicos son la fuente «más débil»: hace falta sumarles análisis o contexto propio | programmatic-seo | Etapas 2 y 4: cada ficha responde algo y las páginas de ranking cruzan datos |
| La pregunta exacta como H2 y la respuesta en las primeras dos oraciones, con un dato concreto | seo-aeo, lista (3) | Etapa 0 (hecha en legisladores) y etapa 2 |
| Reescribir título y H1 con las consultas que la página ya recibe, en las páginas de los puestos 4 a 20 | seo-audit, lista (5) | Etapa 2 |
| Fecha de publicación y de actualización visibles, y `dateModified` real. Cambiar solo la fecha resta | seo-content, seo-aeo, lista (30) | Etapa 3 |
| Quién, cómo y por qué: quién mantiene el sitio, de dónde sale cada dato y para qué existe la página | seo-content (E-E-A-T, YMYL) | Etapa 3: la metodología y la fuente en cada ficha, y quién hace el sitio |
| Hubs y fichas enlazados entre sí, sin páginas huérfanas, y sitemaps separados por tipo | programmatic-seo, lista (6) | Etapas 1 y 5 |
| Algo que solo tenemos nosotros, con fecha «a partir de mes año» | consultor, lista (17) | Etapa 4 |
| Un loop semanal: una página que valga la semana, un changelog y la misma medición | lista (26), consultor | Etapa 6 y `/novedades` |
| Solicitar la indexación al publicar una página nueva o mejorada | lista (23) | Etapa 6 |
| Bing Webmaster Tools aparte, con su informe de rendimiento en IA | consultor, lista (7) | Etapa 6 |
| Permitir los robots de IA y que el contenido esté en el HTML sin JavaScript | lista (11 y 12) | Ya está: `robots.txt` los permite y cada página se prerenderiza |
| `llms.txt` | lista (10) | Ya existe. Las guías no se ponen de acuerdo sobre su efecto, así que no es prioridad |
| `FAQPage` en JSON-LD | Sanity sí, claude-seo no (Google ya casi no lo muestra) | Se usa solo donde la página tiene esas preguntas visibles; no se espera un resultado enriquecido |

**Lo que no aplica** porque no vendemos nada: páginas «X contra Y», preguntas de compra, perfiles en G2 o Product Hunt, correos a autores de listas, videos comparativos y pruebas con agentes de código (lista, puntos 4, 8, 15, 16, 21, 22, 25 y 28). Lo equivalente para nosotros son **las preguntas cívicas**: «¿de qué partido es X?», «¿cuánto cobra un diputado?», «¿a quién le compra el Estado?».

## Etapas

Cada etapa se cierra con su PR a `dev`. Las fechas son objetivos, no compromisos.

### Etapa 0. Página de legisladores (hecha, 29/11)

Era la sección con más clics antes de la caída (39 de 120) y ya estaba en la posición 8,6.

- `/funcionarios/diputados-provinciales` y `/funcionarios/senadores-provinciales` abren con la respuesta: cuántas bancas tiene la cámara y qué bloque es el más grande.
- Suman «Preguntas frecuentes», visibles y en el JSON-LD `FAQPage`: cuántos son por sección electoral (con los municipios de cada una), de qué partido son, hasta cuándo dura el mandato, cuánto declararon (la mediana, a valor fiscal) y cuánto cobran (con el link al pedido de la dieta).
- **Título para buscadores:** «Diputados de Mendoza: quiénes son y de qué partido» (y lo mismo para senadores).
- **Sitemap:** la fecha sale de la última descarga de la Legislatura, no de la del build.
- **Código:** `apps/web/src/chamber-summary.ts`, que usan el HTML prerenderizado (`scripts/paginas.ts`) y la página de React (`RolePage` en `src/pages/funcionarios.tsx`), con el evento `officials.faq.link`.

### Etapa 1. Achicar lo que Google evalúa (hecha, 29/11)

Aplicado: campo `indexar`, proveedores con 10 procesos o más (quedan 147 de 203), partidos con cargos en funciones (27 de 41), `/datos/poblacion` fuera del índice, fechas de las fuentes en todo el sitemap y un sitemap por tipo. Quedan 822 páginas indexables de 894. Organismos y leyes se mantienen. El 29/11 se reenvió el sitemap en Search Console (823 páginas descubiertas, sin errores) y en Bing, que quedó verificado con `BingSiteAuth.xml`. El 6/12, con el inventario de la épica #207, salieron del índice otras 295 fichas finas sin señal, 9 de ellas legisladores sin dato extra (lista central en `apps/web/src/noindex.ts`): quedan 528 indexables.

1. **Marca de indexación por página.** Un campo `indexar` en `Pagina` (`scripts/paginas.ts`). `scripts/seo.ts` escribe `<meta name="robots" content="noindex, follow">` y saca la página del sitemap. Las páginas siguen existiendo y enlazadas, y vuelven al índice cuando tienen contenido.
2. **Criterio por tipo, con los números a la vista antes de aplicarlo:**

   | Tipo | Hoy en el sitemap | Propuesta | Quedan |
   |---|---|---|---|
   | Proveedores | 203 (hoy hace falta $ 100 millones y 3 procesos, `UMBRAL` en `scripts/temas/entidades.ts`) | Subir a 10 procesos | 146 |
   | Organismos | 73 (con 20 procesos o más) | Mantener, y revisar los que tienen un solo proveedor | Por medir |
   | Leyes | 236 | Mantener: casi todas tienen resumen en lenguaje simple y son las que mejor posicionaban («ley 9735 mendoza pdf», puesto 2,6). Revisar solo las que no tienen resumen | Casi todas |
   | Partidos | 41 | Indexar solo los que hoy tienen cargos en funciones | Por medir |

   Las fichas de personas no se tocan: son pocas y responden búsquedas reales.
3. **Unir `/poblacion` y `/datos/poblacion`.** Queda `/poblacion`, que responde la pregunta, y la otra pasa a canonical o a redirección 301 en `public/_redirects`.
4. **Fechas reales en el sitemap.** Reemplazar los 16 `lastmod: hoy` de `scripts/paginas.ts` por la fecha de la fuente (`lastFetch(id)`), como ya hacen deuda, población y compras.
5. **Sitemaps por tipo** (`sitemap-funcionarios.xml`, `sitemap-proveedores.xml`…) bajo un índice. Search Console muestra la indexación de cada uno por separado.
6. Enviar el sitemap de nuevo en Search Console y en Bing.

### Etapa 2. Responder en las páginas que Google ya muestra (hecha, 29/11)

Aplicado:

- **Municipios:** la ficha abre con «San Martín tiene … habitantes estimados» y muestra sus preguntas (habitantes, intendente, coparticipación y sección electoral). Antes estaban solo en el JSON-LD, sin verse en la página (`src/municipality-summary.ts`).
- **Fichas de funcionarios:** «¿De qué partido es…?», «¿quién es?», «¿cuánto gana?» y «¿qué declaró?», visibles y en el `FAQPage`. Los legisladores llevan el título «Janina Ortiz: de qué partido es y qué declaró» (`src/official-questions.ts`).
- **Componente compartido:** `FaqSection` (`src/components/faq-section.tsx`).
- **Páginas de datos:** las 30 tenían el título cortado con «…». Ahora, si el nombre no entra, se saca la aclaración entre paréntesis.

Queda para la etapa 6, guiado por las consultas nuevas: el bloque «Trayectoria» y las páginas de temas con preguntas en el JSON-LD que no se ven (`/poblacion`, `/coparticipacion`, `/empleo-publico`).

Las páginas de los puestos 4 a 20 de la lista de arriba, de a una por día y con la consulta real como guía:

- **Municipios.** Un H2 «¿Cuántos habitantes tiene San Martín?», respondido en la primera oración con la proyección y el censo. Es la familia de preguntas con más impresiones y cero clics. Lo mismo en `/municipios` («¿Cuántos municipios tiene Mendoza?», «¿quién es el intendente de…?»).
- **Fichas de legisladores e intendentes:**
  - el partido en el título: «Janina Ortiz (La Unión Mendocina), diputada de Mendoza»;
  - un H2 «¿De qué partido es?» respondido primero;
  - el cargo sin barra. El género sale de la fuente cuando lo dice; si no, se nombra la cámara («integra la Cámara de Diputados»), como ya hace `src/summaries.ts`.
- **Trayectoria.** En las fichas que tienen elecciones ganadas, un bloque «Trayectoria» con los cargos por año, armado con el historial que ya existe (`Career`). Responde «¿cómo ha sido la trayectoria política de…?».
- **«Su sueldo no está publicado»** deja de repetirse como frase en cada ficha: es una fila con el link al pedido, y el texto largo vive en `/no-publicado`.
- **Páginas de datos** (`/datos/boletin-oficial`, `/datos/legislatura`): título y primer párrafo según la consulta que ya reciben.
- **Títulos y descripciones:** hasta 60 y 160 caracteres, con la consulta al principio, alineados con el H1 (ya lo controla `titulo()` en `scripts/paginas.ts`).

### Etapa 3. Portal de actualizaciones (en marcha desde el 29/11, sin fin)

Aplicado el 29/11:

- **`/novedades`** vuelve a salir con la semana del 23/11. Cuenta lo de esta etapa y los resúmenes del #179, que se habían publicado sin entrada. La semana del 2/11 no tuvo nada visible para la gente y la del 9/11 se sumó a esta.
- **`dateModified`** en cada página: un `WebPage` en el JSON-LD con la fecha de sus fuentes, la misma del sitemap (`scripts/seo.ts`).
- **Confianza:** ya estaba cubierta por `/como-leer` (para qué sirve el sitio, independiente y apartidario, cómo avisar un error) y el pie. Queda a decidir si se suma quién lo hace.

Lo que hizo una persona y lo que falta:

- ~~Activar Crawler Hints en Cloudflare~~: activado a mano el 29/11 (*Caching → Configuration*). Avisa a Bing por IndexNow cuando cambia una página.
- **«Qué cambió»** por sección, a partir de `scripts/data-changes.ts`. Mientras tanto, lo cuenta `/novedades`.

Plan original de la etapa:

Que Google y la gente vean un sitio vivo, sin mover fechas en falso:

1. **Volver a publicar `/novedades` cada semana** (skill `novedades`). Es la señal más directa de sitio vivo y el lugar desde donde se enlaza cada página nueva o mejorada.
2. **«Actualizado el <fecha>» visible en cada ficha y página de datos,** con la fecha de la fuente y `dateModified` en el JSON-LD. El HTML prerenderizado ya lo admite (`actualizado` en `cuerpo()`); falta mostrarlo en React y usarlo en todas las fichas.
3. **«Qué cambió»** en las páginas de sección: las declaraciones juradas nuevas, los contratos de la semana y las leyes publicadas, a partir de `scripts/data-changes.ts`, que ya calcula las diferencias de cada actualización.
4. **Avisarles a los buscadores cuando algo cambia:** activar Crawler Hints en Cloudflare (gratis; usa IndexNow para Bing y Yandex) y solicitar la indexación en Search Console de las páginas mejoradas en la semana.
5. **Confianza (E-E-A-T):** en cada ficha, la fuente con su fecha y un link a la metodología (`/como-leer`). Una página «Quiénes somos», que hoy no existe (puede ser una sección de `/como-leer`), con quién lo hace, cómo se financia y cómo se corrigen los errores, con la misma oración que describe el proyecto en GitHub y en las redes (lista, puntos 13 y 14).
6. **Ritmo:** las páginas que importan se revisan cada 30 a 90 días, aunque no cambien los datos.

### Etapa 4. Datos que solo tenemos nosotros (empezada el 29/11)

Aplicado: `/proveedores` abre con cuánto ganaron las empresas con ficha y cuál ganó más, con la fecha de corte de COMPR.AR. Suma preguntas frecuentes: las 3 primeras y cuánto suman las 10 primeras, de dónde salen los datos y qué empresas entran (`src/suppliers-summary.ts`). Para no sumar páginas finas, los cruces van en los hubs que ya existen. Siguen `/coparticipacion` y `/municipios` (qué municipios publican su presupuesto).

Plan original de la etapa:

Páginas que responden con un ranking o un cruce y una tabla, la fuente y la fecha («a partir de diciembre de 2026»):

- «Los proveedores que más cobraron del Estado de Mendoza en 2026».
- «Cuánto declaró cada legislador», con el valor fiscal aclarado.
- «Cuánta coparticipación recibe cada municipio por habitante».
- «Qué municipios publican su presupuesto y cuáles no» (de `transparencia-municipal.yaml`).

Son las páginas que otros sitios y los motores de IA pueden citar. Siguen las reglas de `docs/procesos/metodologia.md`: señales, no acusaciones.

### Etapa 5. Enlaces internos, una vez por semana

Primera pasada (29/11), con las preguntas frecuentes:

- cámara → partidos;
- ficha de funcionario → su partido;
- municipio → población, su intendente, coparticipación y diputados;
- proveedores → la fuente.

Las siguientes, cada lunes, con la tabla de abajo.

Tanda del 6/12 (#197), con el exporte de Search Console del 11/10 al 3/12:

| Origen | Texto del link (la consulta) | Destino | Posición del destino |
|---|---|---|---:|
| cada ley (`/leyes/<n>`) | «Boletín Oficial de Mendoza» | `/datos/boletin-oficial` | 10,9 |
| cada organismo de `/gobierno` con compras | «Todos los proveedores del Estado de Mendoza» | `/proveedores` | 10,6 |
| cada proveedor (#217) | el nombre de cada organismo que le compra | `/organismos/<slug>` (Hospital Diego Paroissien: 11,2) | 11,2 |

Los dos primeros van en el cuerpo de la ficha, en el HTML prerenderizado y en React, con su evento (`law.bulletin.open`, `agency.suppliers.open`).

Con el exporte de Search Console, una tabla **origen → texto del link → destino → posición del destino**, revisada antes de editar. Se suman 3 a 5 links por semana hacia páginas en las posiciones 4 a 15, con la consulta real como texto del link. Ejemplos: municipio ↔ sus legisladores, legislador ↔ partido ↔ sección electoral, organismo ↔ sus proveedores.

### Etapa 6. Medir y repetir (cada lunes, junto con la corrida manual; proceso en `docs/procesos/web.md#buscadores-cada-lunes`)

- **Search Console:** posición e impresiones por sección, indexadas por sitemap y las consultas nuevas en los puestos 4 a 20. Se exportan las mismas tablas que el 29/11.
- **Preguntas largas** (8 palabras o más): filtro por consulta con la expresión regular `^(?:\S+\s+){7,}\S+$`. Son las mismas preguntas que la gente le hace a ChatGPT; las que tienen impresiones y casi ningún clic van a la cola de la etapa 2.
- **Bing Webmaster Tools:** rendimiento y el informe de rendimiento en IA (qué página cita Copilot).
- **PostHog:** visitas desde motores de IA (chatgpt.com, perplexity.ai, copilot, gemini) como un canal aparte del orgánico de Google.
- **Prueba en motores de IA:** una lista de 20 preguntas cívicas («¿de qué partido es…?», «¿cuántos habitantes tiene…?», «¿a quién le compra el Estado de Mendoza?»), pasadas una vez por mes por ChatGPT, Claude, Gemini y Perplexity. Cada una se anota como nombrada, citada o faltante; las faltantes son trabajo.
- **Changelog:** lo que se cambió cada semana va a `/novedades`, y la medición, a este plan.

**Primera medición completa: cerca del 29/12/2026**, con la semana del 21/12 al 27/12 contra la del 21/11 al 27/11. Una recuperación por calidad suele verse con la próxima actualización de Google, así que si a las cuatro semanas no cambia nada, eso no alcanza para descartar el camino.

## Lo que no se hace

- No se cambia de dominio, no se borran páginas en masa, no se compran enlaces y no se paga un servicio de «recuperación».
- No se escriben artículos masivos con IA ni texto de relleno para llegar a una cantidad de palabras. El texto nuevo tiene que responder algo que la página no respondía (lista, puntos 18, 19 y 27).
- No se cambia la fecha de una página sin que cambie su contenido.

## Qué falta decidir

- Los umbrales de la etapa 1 para leyes, partidos y organismos, con la cantidad que queda de cada lado.
- Si los resúmenes escritos del #179 (fichas de funcionarios, proveedores y organismos) se mantienen o se reescriben con las reglas de la etapa 2. Se decide mirando en Search Console si esas fichas se comportan distinto.
- Quién publica `/novedades` cada semana.
