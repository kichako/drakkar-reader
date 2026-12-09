# @kichako/drakkar-reader

Lector de cómics y webtoons para la web.

Admite las dos maneras en que se suelen leer cómics en internet: bajando por una tira vertical larga, al estilo webtoon, o pasando páginas de una en una (o de dos en dos, una junto a otra, como un libro abierto). Además resuelve la lectura de derecha a izquierda para manga, el zoom con botones, teclado, trackpad y gesto de pellizco, tres calidades de imagen y las URLs de página firmadas que caducan, que va pidiendo en grupos pequeños a medida que se avanza por el episodio.

El paquete tiene tres puntos de entrada:

| Import | Qué es |
| --- | --- |
| `@kichako/drakkar-reader` | El núcleo, en TypeScript puro y sin framework: estado, navegación, zoom, carga de páginas y gestión de los eventos del navegador. |
| `@kichako/drakkar-reader/react` | Componentes de React construidos sobre el núcleo. Puedes usar el `<ComicReader>` ya armado o montar tu propia distribución con las piezas. |
| `@kichako/drakkar-reader/styles.css` | Una hoja de estilos opcional. Todas las piezas funcionan sin ella, solo que sin estilos. |

No tiene dependencias en tiempo de ejecución. React 19 o posterior es una dependencia *peer* opcional, que solo hace falta para la entrada `/react`. El paquete se distribuye únicamente como ESM; `require()` funciona a partir de Node 20.19.

> Estado: 0.x. La API todavía puede cambiar entre versiones menores.

[Read in English](./README.md)

## Contenido

- [Instalación](#instalación)
- [Primeros pasos](#primeros-pasos)
- [Páginas](#páginas)
- [Cargar URLs firmadas bajo demanda](#cargar-urls-firmadas-bajo-demanda)
- [Episodios](#episodios)
- [Guardar las preferencias de lectura](#guardar-las-preferencias-de-lectura)
- [Progreso y retomar la lectura](#progreso-y-retomar-la-lectura)
- [Manga (de derecha a izquierda)](#manga-de-derecha-a-izquierda)
- [Idiomas y textos](#idiomas-y-textos)
- [Estilos](#estilos)
- [Montar tu propia distribución](#montar-tu-propia-distribución)
- [Hooks](#hooks)
- [Enlaces e iconos](#enlaces-e-iconos)
- [Teclado, pantallas táctiles y accesibilidad](#teclado-pantallas-táctiles-y-accesibilidad)
- [Seguridad](#seguridad)
- [Renderizado en servidor, Next.js y CSP](#renderizado-en-servidor-nextjs-y-csp)
- [Usar el núcleo sin React](#usar-el-núcleo-sin-react)
- [Referencia de la API](#referencia-de-la-api)
- [Desarrollo](#desarrollo)

## Instalación

```sh
npm install @kichako/drakkar-reader
# o: pnpm add @kichako/drakkar-reader
```

## Primeros pasos

```tsx
import { ComicReader } from "@kichako/drakkar-reader/react";
import "@kichako/drakkar-reader/styles.css";

const pages = [
    { original: "/media/ep1/01.webp", high: "/media/ep1/01-high.webp", low: "/media/ep1/01-low.webp", width: 1600, height: 2400 },
    { original: "/media/ep1/02.webp", high: "/media/ep1/02-high.webp", low: "/media/ep1/02-low.webp", width: 1600, height: 2400 },
];

export function EpisodePage(){
    return <ComicReader pages={ pages } locale="es" title={ <a href="/series/my-comic">Mi cómic · Episodio 1</a> } />;
}
```

Con esto tienes el lector en modo lista, con una barra de progreso arriba, un contador de páginas flotante y una barra inferior que lleva tu título, el panel de ajustes y un botón de pantalla completa. En modo paginado, el grupo flotante suma además botones de anterior y siguiente y controles de zoom. Los textos salen en inglés salvo que indiques otro idioma, como hace aquí `locale="es"`.

## Páginas

Cada página es un objeto simple:

```ts
interface ReaderPage {
    original: string; // archivo a tamaño completo
    high: string;     // lo que lee la mayoría
    low: string;      // "ahorro de datos"
    width?: number;   // medidas del original, en píxeles
    height?: number;
    isCover?: boolean; // solo tiene sentido en la primera página
}
```

Si solo tienes un tamaño de cada imagen, pon la misma URL en los tres campos.

Envía `width` y `height` siempre que los conozcas. Con las medidas, el lector reserva el espacio justo antes de que llegue la imagen, así la página no da saltos mientras carga, y en modo paginado puede encajar una o dos páginas en pantalla antes de que se hayan descargado.

Cuando la primera página tiene `isCover: true`, se muestra pero no se cuenta: el contador, las etiquetas para lectores de pantalla y los mensajes de error llaman "Página 1" a la hoja siguiente. En el modo de dos páginas, la primera hoja siempre va sola y los pares empiezan después.

Todas las URLs pasan por `safeUrl` antes de llegar al DOM (ver [Seguridad](#seguridad)). Una URL que no supera esa comprobación se trata como vacía.

## Cargar URLs firmadas bajo demanda

Si tus imágenes están detrás de URLs firmadas de corta duración, seguramente no quieras firmar 200 cada vez que alguien abre un episodio. Deja las URLs vacías (`""`) y pasa en su lugar una función `loadPages`. El lector pide las hojas que está a punto de mostrar, unas pocas cada vez:

```tsx
const pages = episode.pages.map(page => ({ original: "", high: "", low: "", width: page.width, height: page.height }));

async function loadPages({ from, to, qualities }){
    const response = await fetch(`/api/episodes/${ episode.id }/pages?from=${ from }&to=${ to }&q=${ qualities.join(",") }`);
    return response.json(); // [{ high: "https://cdn…?sig=…" }, …] en orden, una por hoja de `from` a `to`
}

<ComicReader pages={ pages } loadPages={ loadPages } episodeKey={ episode.id } />
```

El cargador solo pide lo que falta, nunca vuelve a pedir algo que ya está en camino y pide como máximo 8 hojas por petición. Si una petición lanza un error, se reintenta una vez tras una breve pausa; si también falla, esas hojas se vuelven a pedir la próxima vez que entren en pantalla. Puedes devolver objetos parciales: lo que omitas o dejes en `""` conserva el valor que el lector ya tenía, y una URL que ya cargó nunca se sustituye por otra nueva (eso obligaría a descargar la imagen otra vez).

Cuando una imagen no carga, lo que suele significar que su firma caducó, el lector descarta esa URL y pide una nueva. Lo hace como mucho dos veces por hoja y por minuto. Si aun así no consigue una imagen que funcione, la página muestra un botón "Reintentar" y se llama a `onExpired`, por ejemplo para que puedas refrescar toda la lista de páginas. Esa función está sujeta al mismo límite, de modo que un archivo que simplemente está roto no puede acabar en un bucle de peticiones.

## Episodios

Pasa una `episodeKey` estable, como el id del episodio. Cuando cambia, el lector trata lo que viene como un episodio nuevo: vuelve a la primera página (en modo lista, además, desplaza la vista de vuelta al punto donde empieza el lector), quita el zoom, olvida las URLs del episodio anterior e ignora lo que todavía estuviera cargando para él.

Si cambia `pages` pero `episodeKey` sigue igual, el lector da por hecho que es el mismo episodio con URLs más recientes. Los valores nuevos que no están vacíos sustituyen a los anteriores y se mantiene la posición de lectura. Si cambió el número de páginas, el lector se ajusta al nuevo total sin saltar al principio.

## Guardar las preferencias de lectura

El lector recuerda cuatro elecciones:

| Preferencia | Valores | Por defecto |
| --- | --- | --- |
| `mode` | `"scroll"` o `"paged"` | `"scroll"` |
| `layout` | `"single"` o `"double"` (modo paginado en pantallas anchas) | `"single"` |
| `quality` | `"original"`, `"high"` o `"low"` | `"high"` |
| `theme` | `"light"` o `"dark"` | `"light"` (ver más abajo) |

La librería nunca guarda nada por su cuenta. Tú decides dónde viven las preferencias, ya sea una cookie, `localStorage` o la cuenta del usuario:

```tsx
<ComicReader
    pages={ pages }
    preferences={ savedPreferences }
    onPreferencesChange={ preferences => localStorage.setItem("reader", JSON.stringify(preferences)) }
/>
```

No pasa nada si tus preferencias guardadas solo están disponibles después del primer render, por ejemplo cuando lees `localStorage` dentro de un efecto: cada vez que cambia `preferences`, el lector lo aplica. Los valores que no reconoce, como una cookie editada o un formato antiguo, se ignoran y se usan los valores por defecto.

Sobre el tema: mientras no se elija uno, el lector de React sigue el esquema de color del sistema operativo, también cuando este cambia, y `onPreferencesChange` deja fuera `theme` para que no guardes la configuración del sistema como si fuera una elección. En cuanto quien lee elige un fondo en los ajustes, o tu app pasa un `theme`, esa elección se mantiene. El HTML renderizado en el servidor empieza en claro, así que si quieres que el primer render salga oscuro, guarda el tema elegido en una cookie y pásalo en `preferences`.

Hay otras dos props que dan forma al panel de ajustes. `allowedModes={["scroll"]}` limita los modos que se ofrecen, algo útil para una tira vertical que no tiene sentido paginada; si solo queda un modo, la opción desaparece. `themeChoice={false}` oculta la opción de fondo y, junto con `preferences={{ theme: "dark" }}`, te deja un lector siempre oscuro.

## Progreso y retomar la lectura

```tsx
<ComicReader
    pages={ pages }
    initialProgress={ saved?.progress }          // de 0 a 1
    onProgress={ progress => saveProgress(episode.id, progress) }
    onResume={ ({ progress, restart }) => toast("Seguiste donde lo dejaste", { action: { label: "Empezar de nuevo", onClick: restart } }) }
/>
```

`onProgress` se dispara cuando la lectura se asienta, no en cada fotograma del desplazamiento. Abrir un episodio sin más no cuenta como progreso, y tampoco quedarse en la primera hoja en modo paginado. En modo lista, el progreso se mide sobre las propias páginas, de modo que lo que tu app muestre encima o debajo del lector (comentarios, un pie de página) no cuenta. Si el episodio cambia o el lector se desmonta con un valor todavía pendiente, ese valor se entrega a la función del episodio al que pertenece; así no se pierde el final de un episodio cuando alguien salta directamente al siguiente.

Cuando `initialProgress` cae en algún punto intermedio del episodio, el lector salta ahí (una vez por episodio) y llama a `onResume`. Lo que muestres depende de ti: un toast, un banner o nada. `restart()` lleva el lector de vuelta al principio. Los valores muy cercanos al principio o al final se tratan como empezar de cero.

## Manga (de derecha a izquierda)

```tsx
<ComicReader pages={ pages } direction="rtl" />
```

En modo paginado, la flecha izquierda y un toque en la mitad izquierda avanzan, la primera página de cada par se coloca a la derecha, la barra de progreso se llena desde la derecha y el botón flotante de "siguiente" pasa a la izquierda. El elemento raíz recibe `data-direction="rtl"` para que tus propios estilos puedan adaptarse. El modo lista funciona igual en ambos sentidos.

## Idiomas y textos

Vienen incluidos inglés (`en`) y español (`es`):

```tsx
import { es } from "@kichako/drakkar-reader/react";

<ComicReader pages={ pages } locale={ es } />
// o por nombre, que también funciona desde un React Server Component:
<ComicReader pages={ pages } locale="es" />
```

Para cambiar algunos textos, pasa `labels`; se combinan por encima del idioma:

```tsx
<ComicReader pages={ pages } locale="es" labels={{ end: "Continuará", qualityLow: "Baja" }} />
```

Para cualquier otro idioma, pasa un diccionario completo como `locale`. Rellena el tipo `ReaderLabels` y TypeScript te señalará lo que falte. Los textos que incluyen datos son funciones:

```ts
import { en, type ReaderLabels } from "@kichako/drakkar-reader";

export const fr: ReaderLabels = {
    ...en,
    page: number => `Page ${ number }`,
    pageCounter: (current, total) => `${ current } / ${ total }`,
    nextPage: "Page suivante",
    // …
};
```

`mergeLabels(overrides, base)` es la misma combinación que usa el lector internamente, por si la necesitas en otro sitio.

## Estilos

La hoja de estilos es CSS normal dentro de una capa de cascada llamada `drakkar-reader`. Cualquier CSS tuyo que no esté en una capa le gana sin trucos de especificidad. Todo está acotado a clases `.dr-*` y se controla con propiedades personalizadas en el elemento raíz, así que lo habitual para adaptarlo a tu diseño es definir unas cuantas variables:

```tsx
<ComicReader pages={ pages } style={{ "--dr-accent": "#c2185b", "--dr-font": "Inter, sans-serif" }} />
```

| Variable | Qué controla |
| --- | --- |
| `--dr-bg`, `--dr-fg` | Color de fondo y de texto (se redefinen con `data-theme="dark"`) |
| `--dr-accent` | Botones, opciones seleccionadas, barra de progreso |
| `--dr-on-accent` | Texto sobre el color de acento |
| `--dr-accent-text` | El acento cuando se usa como texto o contorno (más claro en modo oscuro) |
| `--dr-muted`, `--dr-surface`, `--dr-line` | Texto secundario, paneles, bordes |
| `--dr-radius` | Radio de las esquinas de paneles y botones |
| `--dr-font` | Familia tipográfica (por defecto, la heredada) |
| `--dr-bar-height` | Alto de la barra |
| `--dr-page-width` | Ancho máximo de las páginas en modo lista |
| `--dr-page-gap` | Separación entre páginas en modo lista |
| `--dr-target` | Tamaño mínimo de las zonas táctiles (44px) |

El lector también expone su estado como atributos, para que puedas dar estilo a cualquier situación sin JavaScript. La raíz lleva `data-theme="light|dark"` y, al leer de derecha a izquierda en modo paginado, `data-direction="rtl"`. Las barras tienen `data-position="top|bottom"` y, mientras están ocultas, `data-hidden`; la vista paginada tiene `data-zoomed` y `data-end`, y las opciones seleccionadas del panel de ajustes, `data-checked`. Por ejemplo, para cambiar los colores del tema oscuro, apunta a `.dr-reader[data-theme="dark"]`.

También puedes prescindir de la hoja de estilos y dar estilo a las clases por tu cuenta, o pasar `className` a cualquier pieza. La hoja de estilos respeta `prefers-reduced-motion`, funciona en el modo de alto contraste de Windows (`forced-colors`), mantiene las barras lejos de la muesca y del indicador de inicio en los móviles y oculta el lector al imprimir.

### Tailwind CSS

El lector funciona con Tailwind (probado con la v4). Para que las utilidades de Tailwind sobrescriban los estilos del lector, la capa `drakkar-reader` tiene que quedar entre la base de Tailwind y sus utilidades. Lo resuelve una sola línea al principio de tu archivo CSS principal, antes de `@import "tailwindcss"`:

```css
@layer theme, base, drakkar-reader, components, utilities;
@import "tailwindcss";
```

Otra opción es saltarse esa línea e importar la hoja de estilos en la capa de componentes de Tailwind:

```css
@import "tailwindcss";
@import "@kichako/drakkar-reader/styles.css" layer(components);
```

En cualquiera de los dos casos, las clases de utilidad pasan a ganar a los estilos por defecto del lector:

```tsx
<Reader.Bar className="bg-zinc-950/90 text-white">…</Reader.Bar>
<Reader.Root pages={ pages } className="[--dr-accent:var(--color-emerald-500)] [--dr-font:var(--font-sans)]">…</Reader.Root>
```

Los atributos de estado funcionan con las variantes de Tailwind (`data-hidden:opacity-0`, `data-[theme=dark]:…`). A los elementos internos que no aceptan `className`, como el panel de ajustes, se llega desde un elemento padre con una variante arbitraria como `[&_.dr-settings-panel]:rounded-none`.

Sin ninguna de las dos configuraciones, las reglas del lector ganan a las utilidades siempre que su hoja de estilos se cargue después de la de Tailwind. Si solo lo adaptas mediante las variables, eso no supone ningún problema.

## Montar tu propia distribución

`<ComicReader>` es un componente pequeño que coloca las piezas de una forma concreta. Para otra disposición, usa las piezas directamente. Todas tienen que estar dentro de `<Reader.Root>`, pero ahí dentro puedes colocarlas como quieras:

```tsx
import { Reader } from "@kichako/drakkar-reader/react";

<Reader.Root pages={ pages } locale="es" direction="rtl">
    <Reader.Bar position="top">
        <Reader.Link href="/series/my-comic">Volver a la serie</Reader.Link>
        <Reader.Counter />
        <Reader.Settings shortcuts={ false } />
    </Reader.Bar>

    <Reader.Pages end={ <NextEpisodeCard /> } />

    <Reader.Floating>
        <Reader.PreviousPage />
        <Reader.NextPage />
    </Reader.Floating>
</Reader.Root>
```

`Reader.Root` acepta todas las props descritas arriba, y cada pieza admite `className`. Estas son las piezas:

| Pieza | Qué hace |
| --- | --- |
| `Reader.Pages` | Las páginas en el modo activo. `end` se muestra después de la última página: debajo en modo lista y como hoja final en modo paginado. Al cambiar de modo, el lector no pierde el sitio: el modo paginado abre la hoja que estaba en el centro de la pantalla y el modo lista se desplaza hasta la hoja que estaba abierta. |
| `Reader.ScrollPages`, `Reader.PagedPages` | Un modo cada una, por si quieres forzar uno o colocarlos por separado. Cargan sus propias páginas; mantener el sitio entre modos queda de tu parte. `PagedPages` también acepta `end`. |
| `Reader.PageImage` | Una sola hoja, con reserva de espacio, renovación de URLs y el estado de "Reintentar". Recibe `page`, `index`, `quality` y, de forma opcional, `eager`, `priority` y `style`. |
| `Reader.Bar` | La barra de herramientas. En modo lista se oculta al desplazarse hacia abajo y vuelve al desplazarse hacia arriba, cerca del final, con un toque o al pulsar Tab. Sigue visible mientras tiene el foco o el puntero encima. `position` es `"top"` o `"bottom"`. |
| `Reader.Floating` | Los controles flotantes. En modo paginado se desvanecen tras un breve rato de inactividad, pero nunca mientras se están usando. `position` es `"top"` o `"bottom"`. |
| `Reader.Counter` | "3 / 24", o "4–5 / 24" para un par de páginas. |
| `Reader.LiveRegion` | Anuncia a los lectores de pantalla los cambios de página en modo paginado. `Root` ya incluye una. |
| `Reader.ProgressBar` | El progreso de lectura, como un `<progress>` nativo. |
| `Reader.PreviousPage`, `Reader.NextPage` | Botones para pasar de página. Solo se renderizan en modo paginado. |
| `Reader.ZoomControls` | Alejar, el nivel actual (al hacer clic alterna entre 100 % y 200 %) y acercar. Solo en modo paginado. |
| `Reader.FullscreenButton` | No renderiza nada en navegadores sin la Fullscreen API, como Safari en iPhone. |
| `Reader.Settings` | Un botón y un panel con modo, disposición, fondo, calidad y los atajos de teclado (`shortcuts={false}` deja fuera la lista). El panel se cierra con Esc, con su botón de cerrar o con un toque fuera; un toque sobre la página que lo cierra no pasa además de página. |
| `Reader.Shortcuts` | La lista de atajos de teclado por separado. |
| `Reader.Link` | Un enlace renderizado a través de tu router (ver más abajo), con un `label` opcional para su nombre accesible. Las URLs inseguras se renderizan como texto plano. |

## Hooks

Para controles propios dentro de `Reader.Root`:

```tsx
import { useReaderActions, useReaderView } from "@kichako/drakkar-reader/react";

function JumpToStart(){
    const { atStart } = useReaderView();
    const { goTo } = useReaderActions();
    return <button disabled={ atStart } onClick={ () => goTo(0) }>Primera página</button>;
}
```

| Hook | Devuelve |
| --- | --- |
| `useReaderState(select?)` | El estado del lector: `position`, `zoom`, `total`, `hasCover`, `mode`, `layout`, `quality`, `theme`, `direction`, `wide`, `allowedModes`. |
| `useReaderView()` | Valores derivados de ese estado: `mode`, `paged`, `double`, `first`, `count`, `atStart`, `atEnd`, `rtl`, `canChangeMode`, `pagedProgress`. |
| `useReaderUi(select?)` | El estado de la interfaz: `barsHidden`, `settingsOpen`, `scrollPage`, `scrollProgress`, `active`, `fullscreen` y `holds` (cuántos controles se están usando en ese momento). |
| `useReaderActions()` | `next`, `previous`, `goTo`, `zoomIn`, `zoomOut`, `setZoom`, `toggleZoom`, `resetZoom`, `setMode`, `setLayout`, `setQuality`, `setTheme`, `applyPreferences`, `setDirection`. El lector también usa internamente `setWide`, `setTotal`, `setAllowedModes` y `reset`; rara vez te harán falta. |
| `usePages()` | La lista de páginas actual, con las URLs que se hayan cargado hasta el momento. |
| `useReadingProgress()` | El progreso de 0 a 1, en cualquiera de los dos modos. |
| `useCounterText()` | El texto del contador, ya traducido. |

Si pasas un selector a `useReaderState` o `useReaderUi`, el componente solo vuelve a renderizarse cuando cambia esa parte. El selector debe devolver un valor primitivo o un objeto que ya exista: si crea un objeto o un array nuevo en cada llamada, React se queda renderizando sin fin.

Las acciones `set*` de preferencias llaman a `onPreferencesChange`. `applyPreferences` no lo hace, porque está pensada para valores que llegan desde tu app.

## Enlaces e iconos

Por defecto, el lector renderiza los enlaces como elementos `<a>` normales. Para navegar en el cliente, pasa el componente de enlace de tu router:

```tsx
import { Link } from "react-router";       // o: import Link from "next/link";

<ComicReader pages={ pages } renderLink={ ({ href, ...props }) => <Link to={ href } { ...props } /> } />
```

Los iconos incluidos son pequeños SVG en línea, y puedes sustituir cualquiera de ellos:

```tsx
<ComicReader pages={ pages } icons={{ settings: <GearIcon />, close: <XIcon /> }} />
```

Los nombres son `previous`, `next`, `zoomIn`, `zoomOut`, `fullscreen`, `exitFullscreen`, `settings`, `retry` y `close`.

## Teclado, pantallas táctiles y accesibilidad

| Tecla | Acción (modo paginado) |
| --- | --- |
| ← → | Página anterior / siguiente (al revés al leer de derecha a izquierda) |
| + − (o = _) | Acercar / alejar |
| 0 | Restablecer el zoom |
| F | Pantalla completa (en cualquier modo) |

Con una página ampliada, las flechas la desplazan en lugar de pasarla. Ctrl o Cmd con la rueda del ratón, o el pellizco en el trackpad, amplían la página y no el navegador.

Los atajos no se meten en medio: no hacen nada mientras alguien escribe (también en campos dentro de web components), mientras hay un diálogo modal abierto, mientras el panel de ajustes está abierto o cuando se mantiene pulsado Ctrl, Cmd o Alt. Una tecla pulsada con el foco en uno de tus propios controles, como un botón o un enlace fuera del lector, queda para ese control (no cuenta un elemento con el foco que contenga al lector, como un `<main>` al que tu router lleva el foco después de navegar). Si hay varios lectores en la misma página, solo responde el último con el que interactuó el usuario. `keyboard={false}` desactiva los atajos.

En pantallas táctiles, un toque en cualquiera de las dos mitades de la página la pasa en modo paginado, y muestra u oculta las barras en modo lista. Desliza para pasar páginas, pellizca para hacer zoom y arrastra para moverte por una página ampliada.

Todos los controles son botones de verdad con un anillo de foco visible. Los controles ocultos se marcan como `inert`, así que no pueden recibir el foco, y nunca se ocultan mientras lo tienen. Las páginas tienen texto alternativo ("Página 3", "Portada"), los cambios de página en modo paginado se anuncian mediante una región `aria-live="polite"` y una página que no carga usa `role="status"` en vez de una alerta, para que varias caducando a la vez no saturen al lector de pantalla.

## Seguridad

El lector trata los datos de las páginas como no confiables, aunque lleguen a través de tu app: las URLs de las páginas bien pueden venir de archivos subidos por usuarios.

`safeUrl` comprueba cada origen de imagen y cada enlace. Acepta URLs `http:` y `https:`, URLs `blob:`, URLs `data:` en base64 de imágenes rasterizadas (`png`, `jpeg`, `webp`, `gif`, `avif`) y rutas del mismo sitio (`/…`, `./…`, `../…`). Rechaza todo lo demás, incluidos `javascript:`, `vbscript:`, `data:text/html` y las URLs `data:` de SVG, las URLs relativas al protocolo (`//host`) y cualquier cosa que contenga barras invertidas o caracteres de control, porque los navegadores los normalizan de maneras que podrían hacer que `/\evil.com` apunte a otro sitio.

No hay `innerHTML`, `dangerouslySetInnerHTML` ni `eval` en ninguna parte: todo el texto pasa por React. Las preferencias y los números que llegan (medidas, progreso, número de páginas) se validan, así que una cookie manipulada no puede romper el lector, y las proporciones de las páginas se acotan para que una medida absurda no genere una página de millones de píxeles de alto. La librería nunca guarda datos ni hace peticiones de red por su cuenta; de eso se encargan `loadPages` y tus funciones.

Las imágenes se piden con `referrerPolicy="strict-origin-when-cross-origin"`, de modo que, por la cabecera Referer, un CDN de imágenes ve el origen de tu sitio pero no la URL completa del lector. Ten en cuenta que el navegador va a pedir cualquier URL `http(s)` que le pases, cookies incluidas. Si las URLs de las páginas pueden venir de usuarios, limítalas en el servidor a tu propio almacenamiento o CDN, y plantéate usar `referrerPolicy="no-referrer"`.

## Renderizado en servidor, Next.js y CSP

Las dos entradas se renderizan en el servidor, y nada toca `window` hasta que el componente se monta. La entrada de React incluye `"use client"`.

Puedes renderizar `<ComicReader>` desde un React Server Component siempre que todas sus props sean serializables, lo que deja fuera las funciones. Pasa `locale="es"` en lugar del objeto `es` y pon las funciones como `loadPages`, `onProgress` y `renderLink` en un pequeño envoltorio de cliente:

```tsx
"use client";
import { ComicReader, type ComicReaderProps } from "@kichako/drakkar-reader/react";

export function EpisodeReader(props: ComicReaderProps){
    return <ComicReader { ...props } onProgress={ saveProgress } loadPages={ loadPages } />;
}
```

Con una Content Security Policy estricta, hay dos directivas que vigilar. `img-src` tiene que permitir `data:`, porque sobre las páginas hay una imagen transparente diminuta que impide "guardar imagen" al mantener pulsado (una por página en modo paginado y una sobre toda la lista en modo lista). Además, las medidas de las páginas se fijan con atributos `style` en línea, que en el HTML renderizado en el servidor cuentan como estilos en línea: necesitarás `style-src-attr 'unsafe-inline'` (o `style-src 'unsafe-inline'`). Los estilos aplicados después de la hidratación no se ven afectados.

## Usar el núcleo sin React

Todo lo que hacen las piezas de React sale del núcleo, así que puedes escribir un adaptador para otro framework o para el DOM a secas. `createReaderRuntime` reúne el estado del lector, la lista de páginas con su cargador y el estado de la interfaz:

```ts
import { createReaderRuntime, attachKeyboard } from "@kichako/drakkar-reader";

const runtime = createReaderRuntime({ pages, loadPages, direction: "rtl", preferences: { mode: "paged" }, onPreferencesChange: save });
runtime.connect();

function update(){
    const view = runtime.reader.view();
    // Pide las URLs de lo visible y un poco más allá (solo hace algo con `loadPages`).
    void runtime.loader.ensure(view.first, view.first + view.count + 2, [runtime.reader.store.get().quality]);
    render(view, runtime.pages.get().list);
}
runtime.reader.store.subscribe(update);
runtime.pages.subscribe(update);
update();

const detach = attachKeyboard({
    context: () => ({ paged: runtime.reader.view().paged, zoomed: runtime.reader.store.get().zoom > 1, direction: runtime.reader.store.get().direction }),
    next: runtime.reader.actions.next,
    previous: runtime.reader.actions.previous,
    zoomIn: runtime.reader.actions.zoomIn,
    zoomOut: runtime.reader.actions.zoomOut,
    resetZoom: runtime.reader.actions.resetZoom,
});

// más tarde
detach();
runtime.disconnect();
```

`createReaderRuntime` devuelve `reader`, `pages`, `ui` y `loader`, además de `changeEpisode`, `updatePages`, `setLoadPages`, `connect` y `disconnect`. Aparte de eso, el núcleo exporta los bloques con los que están hechas las piezas de React:

| Área | Exportaciones |
| --- | --- |
| Estado | `createReader`, `createStore`, `readerView`, `validPreferences`, `DEFAULT_PREFERENCES` |
| Páginas | `createPageLoader`, `mergePage`, `missingSheets`, `pageSource`, `effectiveQuality`, `safeUrl`, `PAGE_QUALITIES` |
| Navegación | `visibleSheets`, `nextPosition`, `previousPosition`, `stepForSide`, `counterText`, `sheetLabel`, `sheetNumber` |
| Zoom | `zoomIn`, `zoomOut`, `normalizeZoom`, `fitSheets`, `aspectOf`, `captureAnchor`, `restoreAnchor` |
| Progreso | `scrollProgress`, `pagedProgress`, `shouldResume`, `positionFromProgress` |
| Entrada | `attachKeyboard`, `attachTouchGestures`, `attachWheelZoom`, `attachDragPan` |
| Navegador | `attachScrollTracker`, `watchIdle`, `watchMedia`, `matchesMedia`, `watchFullscreen`, `toggleFullscreen`, `fullscreenSupported`, `isFullscreen`, `preloadImages` |
| Textos | `en`, `es`, `mergeLabels` |

Cada función `attach*` y `watch*` devuelve otra función que deshace lo que añadió. Hay prevista una versión como Web Component; hasta entonces, el núcleo es la manera de usar el lector con Vue, Svelte, Angular o Astro.

## Referencia de la API

### Props de `<ComicReader>` y `<Reader.Root>`

| Prop | Tipo | Descripción |
| --- | --- | --- |
| `pages` | `ReaderPage[]` | Obligatoria. Las páginas del episodio. |
| `episodeKey` | `string` | Identifica el episodio; al cambiarla empieza uno nuevo. |
| `loadPages` | `(request) => Promise<Partial<ReaderPage>[]>` | Pide las URLs de las hojas `from`–`to` en las calidades indicadas. |
| `onExpired` | `() => void` | Una imagen falló y no se pudo renovar automáticamente. |
| `preferences` | `Partial<ReaderPreferences>` | Preferencias guardadas. |
| `onPreferencesChange` | `(preferences: SavedPreferences) => void` | El lector cambió una preferencia. `theme` solo se incluye cuando ya se ha elegido uno. |
| `allowedModes` | `ReadingMode[]` | Limita los modos disponibles. |
| `direction` | `"ltr" \| "rtl"` | Sentido de lectura (modo paginado). |
| `initialProgress` | `number` | Progreso guardado (0–1) desde el que retomar. |
| `onResume` | `({ progress, restart }) => void` | Se llama después de saltar al progreso guardado. |
| `onProgress` | `(progress: number) => void` | Progreso de lectura, con *debounce*. |
| `locale` | `ReaderLabels \| "en" \| "es"` | Idioma base. Por defecto, `"en"`. |
| `labels` | `Partial<ReaderLabels>` | Cambios en textos sueltos. |
| `icons` | `Partial<ReaderIcons>` | Iconos que sustituyen a los incluidos. |
| `renderLink` | `RenderLink` | Cómo se renderizan los enlaces (el enlace de tu router). |
| `themeChoice` | `boolean` | Muestra la opción de fondo en los ajustes. Por defecto, `true`. |
| `keyboard` | `boolean` | Atajos de teclado. Por defecto, `true`. |
| `referrerPolicy` | `ReferrerPolicy` | Política de referer de las peticiones de imágenes. Por defecto, `"strict-origin-when-cross-origin"`. |
| `scroller` | `RefObject<HTMLElement \| null>` | El contenedor con scroll en modo lista, cuando el lector no se desplaza con la ventana. |
| `className`, `style` | | Se aplican al elemento raíz. |

`<ComicReader>` también acepta `title` (contenido para el inicio de la barra), `tools` (botones extra antes de los ajustes), `end` (se muestra después de la última página) y `barPosition` (`"top"` o `"bottom"`).

## Desarrollo

```sh
pnpm install
pnpm dev         # playground en http://localhost:5310
pnpm test        # Vitest + jsdom
pnpm typecheck
pnpm build       # dist/
pnpm check       # todo lo anterior, tal como lo ejecuta la CI
```

El código fuente sigue la estructura del paquete: `src/core` contiene la lógica sin framework, con una carpeta por responsabilidad (fuentes, navegación, zoom, estado, controladores, etc.), `src/react` reúne las piezas y los hooks de React y `src/styles` guarda la hoja de estilos.

## Licencia

MIT © Edward Umaña (kichako)
