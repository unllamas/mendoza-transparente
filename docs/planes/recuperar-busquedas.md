# Recuperar las búsquedas de Google

El 9/11/2026 las visitas desde Google cayeron más del 90 % de un día para el otro y, terminada la actualización de Google de noviembre (cerca del 24/11), no volvieron. Este plan reúne el diagnóstico hecho con los datos de Search Console del 29/11 y lo que se va a hacer durante los próximos 30 días.

El punto de partida fue la devolución de una persona con experiencia en SEO: antes de suponer una penalización, ver si el problema es de indexación, técnico o de ranking; si es de ranking, mirar el contenido; y concentrarse en un tema acotado con algo que los demás no tengan.

## Diagnóstico (29/11/2026)

Datos: Search Console (rendimiento de la semana del 31/10 al 6/11 contra la del 21/11 al 27/11, indexación y estadísticas de rastreo) y PostHog.

| Pregunta | Respuesta | Dato |
|---|---|---|
| ¿Se desindexaron páginas? | **No** | Indexadas: 715 el 6/11, 747 el 22/11 |
| ¿Hay un problema técnico? | **No** | Rastreo parejo (100 a 600 pedidos por día), 98,6 % respuestas 200, host «sin problemas», `robots.txt` y sitemap (894 URL) bien |
| ¿Hubo un cambio en el sitio cerca de la caída? | **No** | La última publicación antes del 9/11 fue el 2/11 |
| ¿Hay acciones manuales o problemas de seguridad? | **No** | Las dos secciones, vacías |
| ¿Cambió el ranking? | **Sí, en todo el sitio** | Posición media: 7 → 30 en Argentina. Impresiones semanales: 4.403 → 141. Clics: 120 → 6 |

La caída fue de un día al otro (293 impresiones el 8/11, 22 el 9/11) y pareja en todas las secciones:

| Sección | Impresiones antes → después | Clics antes → después |
|---|---|---|
| Municipios | 1.103 → 21 | 22 → 1 |
| Proveedores | 797 → 37 | 13 → 1 |
| Diputados provinciales | 710 → 12 | 21 → 1 |
| Senadores provinciales | 332 → 6 | 18 → 1 |
| Datos | 266 → 14 | 6 → 0 |
| Leyes | 245 → 28 | 16 → 1 |
| Partidos | 221 → 1 | 4 → 0 |

Las páginas siguen indexadas, pero Google las bajó de la primera página a la tercera o más abajo (por ejemplo, `/municipios/san-martin` pasó de la posición 9,6 a la 73; la ficha de Gustavo Cairo, de la 4,8 a la 53,5). Las consultas que llegaban siguen siendo las mismas: Google no cambió de tema, nos bajó la nota a todo el sitio.

**Lectura.** No es una penalización manual ni un problema técnico: es una evaluación de calidad del sitio entero. Un sitio de un mes con 894 páginas hechas con la misma plantilla y poco texto propio encaja en el patrón que Google castiga como contenido masivo de poco valor. Las muestras lo confirman:

| Página | Palabras en el contenido principal |
|---|---|
| Ficha de proveedor (`/proveedores/clisa-interior-…`) | 80 |
| Ficha de legislador (`/funcionarios/diputados-provinciales/janina-ortiz`) | 131 |
| Ficha de municipio (`/municipios/tupungato`) | 236 |
| Partido (`/partidos/la-union-mendocina`) | 274 |
| Ley (`/leyes/9516`) | 301 |

Además, en las fichas de personas se ven fórmulas de plantilla («Diputado/a provincial», «Su sueldo no está publicado») repetidas en decenas de páginas, y hay pares de páginas que compiten por la misma búsqueda (`/poblacion` y `/datos/poblacion`, las dos con «población de Mendoza»).

Lo que funcionaba bien antes de la caída marca el camino: preguntas concretas sobre personas («janina ortiz de que partido es», 176 impresiones en una semana), proveedores buscados por nombre o CUIT, leyes buscadas por número («ley 9735 mendoza pdf», posición 1,6) y trámites puntuales (`/municipios/godoy-cruz/tramites/abrir-un-comercio`, posición 3,8).

## Lo que no se hace

- No se cambia de dominio, no se borran páginas en masa, no se compran enlaces y no se paga un servicio de «recuperación».
- No se agrega texto de relleno ni resúmenes de IA genéricos para «llegar a» una cantidad de palabras: el texto nuevo tiene que responder algo que la página no respondía.

## Etapas

### 1. Achicar lo que Google evalúa (semana 1)

- Sacar del índice (`<meta name="robots" content="noindex">` y fuera del sitemap) las fichas que hoy no aportan más que un dato: proveedores con pocos procesos y sin descripción de rubro, organismos sin compras, leyes sin resumen. Siguen existiendo y enlazadas; vuelven al índice cuando tengan contenido. El criterio exacto se define con los datos de cada tipo (cuántas fichas quedan de cada lado) antes de tocar el código.
- Unir `/poblacion` y `/datos/poblacion` (una de las dos con canonical a la otra, o una redirección).
- Revisar las 146 páginas «Descubiertas: sin indexar» y las 17 «Rastreadas: sin indexar»: si son de las que salen del índice, no hace falta hacer nada más.

### 2. Un tema acotado, bien hecho (semanas 1 a 3)

Tema: **legisladores provinciales de Mendoza** (88 fichas de diputados y senadores, más los partidos). Es la sección con más clics antes de la caída (39 de 120), las búsquedas son preguntas concretas que podemos responder con datos que nadie junta en un solo lugar (partido, bloque, sección electoral, elecciones ganadas, bienes declarados), y compite con sitios chicos y con la Legislatura, no con grandes medios.

- Cada ficha responde en el primer párrafo las preguntas reales: de qué partido es, por qué sección fue electo, hasta cuándo dura el mandato, qué declaró.
- Cargo con el género correcto en vez de «Diputado/a» (desde la fuente o el curado).
- Lo que hoy es una fórmula («Su sueldo no está publicado») pasa a una explicación única enlazada (`/no-publicado`), en vez de repetirse en cada ficha.
- Páginas índice que respondan búsquedas de lista: «diputados de Mendoza», «senadores de Mendoza», «legisladores por partido» y «por sección electoral», con tabla comparativa.
- Enlaces internos con contexto: legislador ↔ partido ↔ sección electoral ↔ municipios que representa ↔ las leyes que firmó, si el dato existe.

Lo mismo se repite después, de a un tema por vez, con proveedores (buscados por nombre y CUIT) y con trámites municipales.

### 3. Algo que los demás no tienen (semanas 2 a 4)

Datos originales en forma de respuesta, no de ficha: «los 20 proveedores que más cobraron en 2025», «cuánto declaró cada legislador», «cuánta coparticipación recibe cada municipio por habitante». Son páginas con una tabla comparativa, la fuente y un texto que explica la cifra, según `docs/procesos/metodologia.md`.

### 4. Bing (semana 1)

Revisar en Bing Webmaster Tools que el sitio y el sitemap estén cargados (se importaron desde Search Console) y mirar sus consultas por separado. Hoy trae 2 a 6 personas por semana, estable durante la caída de Google.

### 5. Medir (semana 4, cerca del 29/12/2026)

Comparar en Search Console la semana del 21/12 al 27/12 contra la del 21/11 al 27/11, con los mismos exportes de este diagnóstico: posición media, impresiones por sección y estado de indexación. Una recuperación por mejoras de calidad suele aparecer recién con la próxima actualización de Google, así que la falta de cambio a las cuatro semanas no alcanza para descartar el camino.

## Qué falta decidir

- El criterio para sacar fichas del índice, por tipo, con la cantidad que queda de cada lado.
- Si los resúmenes escritos del #179 (fichas de funcionarios, proveedores y organismos) se mantienen como están o se reescriben con las reglas de la etapa 2. Se decide mirando si esas fichas se comportan distinto en Search Console.
