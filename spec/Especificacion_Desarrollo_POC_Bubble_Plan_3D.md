# Especificación de Desarrollo — POC Bubble Plan Dinámico 3D
> Documento técnico funcional para implementación completa por IA (Claude Code / agente de desarrollo)
> Versión 2.1 — actualizada post-implementación: mover mobiliario, identidad visual de marca (adidas), imágenes de catálogo, cuadrícula más grande, fondo oscuro y despliegue en GitHub Pages (ver sección 12 para el detalle de cada cambio)
> Este documento describe **qué debe construirse y cómo debe comportarse**, no incluye código. La implementación queda a criterio del agente de desarrollo, siguiendo estas reglas.

---

## 0. Cómo usar este documento

Este documento contiene todo lo necesario para que un agente de IA desarrolle la POC completa **sin necesidad de hacer preguntas adicionales**. Incluye: alcance, stack, arquitectura, assets 3D disponibles, modelo de datos, comportamiento de cada componente, lógica de negocio y criterios de aceptación — todo descrito en prosa y tablas, no en código.

Si algo no está definido explícitamente aquí, el agente debe tomar la decisión más simple posible (regla general de esta POC: **simplicidad > completitud**).

---

## 1. Resumen del proyecto

Construir una aplicación web (**React + Three.js**) que permita:

1. Cargar y visualizar el **modelo 3D real de la tienda** (el "shell" o cascarón: piso, muros y una columna), provisto como archivo `.obj`.
2. Mostrar sobre el piso de ese modelo una **cuadrícula de referencia**, que sirve de guía visual para ubicar mobiliario.
3. **Agregar mobiliario** desde un catálogo de 3 tipos de mueble (también provistos como archivos `.obj`), ubicándolos de forma interactiva sobre la cuadrícula.
4. Al colocar un mueble, este debe **ajustarse (snap) a la celda de cuadrícula más cercana** sobre el piso de la tienda — no debe quedar flotando ni en una posición arbitraria.
5. **Asignar una categoría de producto** a cada mueble ya colocado (ej. Training Woman, Running Men, Football), y poder **cambiarla en cualquier momento**.
6. Cada mueble tiene una **capacidad por defecto**, determinada por su forma y función (no por la categoría asignada) — la categoría solo agrupa/colorea, no redefine cuánto producto cabe físicamente en ese mueble.
7. Calcular y mostrar automáticamente la **tabla "Share Category"**: totales de SKU y Piezas agrupados por categoría, recalculada en tiempo real a partir de la capacidad de cada mueble colocado.

Este es un reemplazo digital del proceso manual actual en PowerPoint (ver documentos `Informe_Reunion_Bubble_Plan_Adidas.md` y `Bubble_Plan_Elementos_y_Mobiliario.md` del proyecto para contexto de negocio completo).

**Esto NO es:** un producto final, ni necesita autenticación, backend, base de datos persistente, ni multi-usuario. Es una prueba de concepto de un solo usuario, corriendo 100% en el navegador.

---

## 2. Alcance funcional

### 2.1 Dentro de alcance (must-have)

- Cargar el modelo 3D del cascarón de tienda (`.obj`) y mostrarlo como escenario fijo (no editable).
- Detectar o definir el área del piso de ese modelo, y dibujar sobre ella una cuadrícula visual (líneas o celdas resaltadas) que indique dónde se puede colocar mobiliario.
- Catálogo de **3 tipos de mobiliario** (archivos `.obj` ya generados), disponible en un panel lateral, cada uno representado con su nombre y una imagen de referencia 2D (ver `iamges/` en la raíz del proyecto — no es un thumbnail 3D renderizado, sino una imagen fija provista para cada tipo de mueble).
- Colocar una instancia de mobiliario haciendo clic sobre una celda libre de la cuadrícula del piso.
- El mueble colocado debe **ajustarse automáticamente a la celda** (snap-to-grid): su posición final es siempre el centro (o esquina, a definir por el agente) de una celda, nunca una coordenada libre arbitraria.
- No permitir colocar un mueble sobre una celda ya ocupada, ni sobre una celda que se superponga con un muro o la columna del modelo de tienda.
- Seleccionar un mueble ya colocado y ver sus propiedades: tipo, categoría asignada, capacidad de SKU y de piezas.
- Asignar o reasignar la categoría de un mueble seleccionado, desde una lista predefinida de categorías.
- Cada categoría tiene un color asociado; el mueble debe reflejar visualmente ese color una vez categorizado (ver sección 7.5 sobre cómo aplicar el color sin modificar el material original del `.obj`).
- Rotar un mueble ya colocado, en incrementos fijos de 90°, para poder orientarlo según convenga (por ejemplo, que el frente de un rack quede mirando hacia el pasillo en vez de hacia el muro).
- **Mover un mueble ya colocado a otra celda** (ver nota de cambio de alcance en sección 8, punto 5, y sección 12): desde el panel de propiedades, un botón "Mover" arma un modo de reubicación — el siguiente clic sobre una celda libre traslada ahí la instancia seleccionada, conservando su tipo, rotación, categoría y capacidad. Usa la misma validación de snap-to-grid, límites del piso y celdas libres/bloqueadas que la colocación inicial.
- Eliminar un mueble colocado (libera la celda que ocupaba).
- Tabla **"Share Category"**, recalculada automáticamente, que agrupa por categoría y muestra SKU, Piezas y una fila de Totales.
- Leyenda de colores por categoría, siempre visible.
- Persistencia simple en `localStorage` del navegador (para no perder el estado al recargar la página).

### 2.2 Fuera de alcance (explícitamente NO se construye en esta POC)

- Autenticación, usuarios o roles.
- Backend, API o base de datos.
- Edición del modelo de tienda (mover muros, cambiar tamaño) — el cascarón es fijo tal como se provee.
- Importación de otros planos o modelos de tienda distintos al provisto.
- Datos reales de inventario/SKU de Adidas — la capacidad de cada mueble se define con valores de ejemplo (mock data).
- **Arrastre libre** (drag-and-drop en tiempo real) de mobiliario ya colocado — sigue fuera de alcance. *(Cambio respecto a la v2.0 de este documento: el reposicionamiento por clic — "eliminar y volver a colocar" — se reemplazó por un botón "Mover" dedicado que hace lo mismo en un paso y sin perder la categoría asignada; ver sección 2.1 y 12. Lo que sigue explícitamente fuera de alcance es el arrastre continuo del mueble con el mouse.)*
- Multi-tienda, multi-plano o multi-piso.
- Exportar a PDF/PPT (puede sugerirse como mejora futura, no se construye ahora).
- Recorrido 3D en primera persona (walkthrough) — la cámara se mantiene en modo orbital/planta, sin modo "caminar".
- Versión móvil o responsive — se optimiza solo para desktop/navegador de escritorio.

---

## 3. Stack tecnológico

| Capa | Tecnología | Justificación |
|---|---|---|
| Framework | **React 18** con **Vite** | Setup rápido, sin necesidad de servidor, ideal para POC |
| Lenguaje | **JavaScript** (no TypeScript) | Simplicidad para esta POC; menos fricción de desarrollo |
| Render 3D | **three.js** vía **@react-three/fiber** | Integra Three.js de forma declarativa en React |
| Carga de modelos | **OBJLoader** de three.js (expuesto a través de `useLoader` de `@react-three/fiber`) | Los assets entregados están en formato `.obj`, no `.glb` — no requiere convertir los archivos |
| Helpers 3D | **@react-three/drei** | Provee `OrbitControls`, `Html`, utilidades de cámara, sin código boilerplate |
| Estado global | **Zustand** | Alternativa mínima a Redux, sin boilerplate, ideal para POC pequeña |
| Estilos | **CSS plano** (un único archivo de estilos) | Evitar dependencias innecesarias en una POC |
| Persistencia | `localStorage` (nativo del navegador) | No requiere backend |
| Modelos 3D | Archivos `.obj` (y opcionalmente `.mtl` si el asset incluye materiales/colores propios) | Formato en el que ya vienen entregados los 4 modelos |
| Tipografía | **Poppins** (Google Fonts, vía `<link>` en `index.html`) | Aproximación libre a la tipografía de marca de adidas (ver sección 7.7); no requiere alojar archivos de fuente propios |

**No usar:** TypeScript, Redux, Next.js, Tailwind, backend de ningún tipo, base de datos, autenticación. Mantener el proyecto en un único paquete front-end desplegable como sitio estático.

---

## 4. Arquitectura general

Aplicación de una sola página (SPA), sin rutas, sin backend. Todo el estado vive en memoria (Zustand) y se sincroniza a `localStorage`.

La pantalla se organiza en cinco zonas *(la franja de marca se agregó después de la v2.0 de este documento — ver sección 7.7 y 12)*:

- **Franja superior (ancho completo):** header de marca con el wordmark "adidas", el logo de 3 franjas y el título de la aplicación.
- **Panel lateral izquierdo:** catálogo de los 3 muebles disponibles y el panel de propiedades del mueble seleccionado (con el selector de categoría, el control de rotación y el control de movimiento).
- **Zona central:** la escena 3D — el modelo de tienda cargado, la cuadrícula de posicionamiento sobre su piso, y los muebles ya colocados. Con controles de cámara orbital (rotar/zoom con mouse).
- **Panel lateral derecho:** la tabla "Share Category", recalculada en tiempo real.
- **Panel inferior (ancho completo):** la leyenda de categorías, dispuesta como una franja horizontal en la parte de abajo de la pantalla, siempre visible.

El flujo de datos es unidireccional: los componentes visuales leen el estado global (lista de mobiliario colocado, mueble seleccionado) y disparan acciones sobre ese estado (agregar mueble, seleccionar, cambiar categoría, eliminar). Ningún componente debe manejar como estado local información que sea relevante para el negocio (esa siempre vive en el estado global); el estado local de componente se reserva solo para detalles de interacción de UI (por ejemplo, qué mueble del catálogo está "armado" para ser colocado en este momento).

---

## 5. Assets 3D disponibles

Se cuenta con **4 modelos en formato `.obj`**, ya generados, que deben integrarse tal cual (no se espera regenerarlos ni editarlos manualmente salvo ajustes de escala/orientación necesarios para que encajen bien en la escena).

### 5.1 Modelo del cascarón de tienda

Representa el espacio físico de la tienda: un piso rectangular, dos muros perimetrales en ángulo recto (formando una esquina, con una abertura/entrada entre ellos) y una columna independiente cerca de una de las esquinas del piso. No incluye mobiliario ni categorías — es el "lienzo vacío" sobre el cual se construye el bubble plan.

**Uso en la aplicación:** se carga una única vez como escenario de fondo, fijo y no interactivo (no se puede seleccionar, mover ni eliminar). Sobre el área de su piso se dibuja la cuadrícula de posicionamiento (ver sección 8).

**Consideración importante para el agente de desarrollo:** el tamaño real del piso (sus dimensiones en el espacio 3D) debe leerse del propio modelo `.obj` (calculando su caja delimitadora / bounding box) en vez de asumir un tamaño fijo de antemano, ya que el agente no conoce a priori las unidades exactas con las que fue exportado el archivo. La cuadrícula debe generarse dinámicamente en función de ese tamaño real, dividiendo el piso en un número razonable de celdas cuadradas.

> **Cambio respecto a la v2.0 de este documento:** el rango original sugerido (celdas que resulten en algo entre 8×6 y 14×10) se ajustó a pedido explícito para que las celdas —y por lo tanto el mobiliario, cuya escala se deriva del tamaño de celda— se vean el doble de grandes. El objetivo actual es de aproximadamente 6 celdas en el eje más largo del piso (y entre 3 y 5 en el eje corto, según la proporción real), cubriendo la misma área total de piso con celdas de mayor tamaño. Ver `src/utils/grid.js`, función `computeGridDimensions`.

### 5.2 Catálogo de 3 muebles

| Mueble | Descripción visual | Rol / función en el bubble plan | Capacidad por defecto (mock) |
|---|---|---|---|
| **Exhibidor de calzado (vitrina + base)** | Combina una vitrina de vidrio elevada sobre una estructura metálica de patas cruzadas, una base central oscura con superficie para exhibir pares de calzado y una placa/cartel de producto, y un bloque de concreto adicional a un costado también usado como superficie de exhibición. | Mueble de **alto impacto visual y capacidad media**, pensado para categorías de calzado (FTW) o para destacar un producto puntual dentro de otra categoría. | SKU: 10 · Piezas: 20 |
| **Mannequin con rack colgante (Key Look)** | Un mannequin de cuerpo completo en pose neutra, de pie sobre una base/pedestal, junto a una barra colgante suspendida con varias prendas (pantalones y playeras) y su respectiva etiqueta de producto. | Mueble de **bajo volumen, alto storytelling de marca** — muestra un look completo armado, no busca maximizar unidades exhibidas. | SKU: 6 · Piezas: 8 |
| **Isla doble de racks con exhibidor central** | Dos racks colgantes tipo "A" enfrentados (cada uno con su propia señalética/cartel en la parte superior y varias prendas colgadas), con un exhibidor cilíndrico de concreto y un bloque negro de exhibición ubicados entre ambos racks, sirviendo de zona central para calzado o accesorios. | Mueble de **alta capacidad**, pensado como pieza central de una zona de categoría (ej. training, running), ya que combina dos racks de colgado más una superficie adicional de exhibición. | SKU: 22 · Piezas: 88 |

> Los valores de capacidad de la tabla anterior son datos mock razonables basados en la función de cada mueble, siguiendo la misma lógica ya validada en el documento `Bubble_Plan_Elementos_y_Mobiliario.md` (muebles tipo rack aportan más SKU/piezas, muebles tipo Key Look aportan menos pero con mayor impacto visual). El agente de desarrollo puede usar exactamente estos valores — no requieren validarse contra datos reales de Adidas para esta POC.

**Cambio de comportamiento respecto a la versión anterior de este documento:** la capacidad de un mueble **ya no se sobrescribe al asignarle una categoría**. La capacidad es una propiedad intrínseca del mueble (dada por su forma y función física), fija desde el momento en que se coloca. La categoría asignada solo determina el color de identificación visual y el grupo bajo el cual ese mueble suma en la tabla Share Category — no cambia cuánto producto cabe en él.

---

## 6. Modelo de datos (descripción funcional, sin código)

### 6.1 Catálogo de categorías

Lista fija de categorías de producto disponibles para asignar a los muebles. Cada categoría debe tener, como mínimo: un identificador único, un nombre visible (ej. "Training Woman"), un género asociado (Men / Women / Kids / Dual Gender) y un color hexadecimal único para su identificación visual en el plano y en la leyenda. Se recomienda reutilizar el mismo catálogo de categorías y colores ya documentado en `Bubble_Plan_Elementos_y_Mobiliario.md` (Training Woman, Training Men, Running Woman, Running Men, Sportswear Woman, Sportswear Men, Motorsport, Football, Kids, FTW), como datos mock fijos en el proyecto.

### 6.2 Catálogo de tipos de mobiliario

Lista fija de los 3 tipos de mueble descritos en la sección 5.2. Cada tipo debe registrar, como mínimo: un identificador único, un nombre visible, la ruta al archivo `.obj` correspondiente, el tamaño que ocupa en celdas de cuadrícula (footprint — por ejemplo, si ocupa 1×1 celda o un área mayor, a definir según las proporciones reales del modelo cargado) y su capacidad por defecto de SKU y de piezas.

### 6.3 Mobiliario colocado en el plano (estado principal de la aplicación)

Cada instancia de mueble colocada en la escena debe registrar, como mínimo: un identificador único de la instancia, a qué tipo de mobiliario corresponde (referencia al catálogo de la sección 6.2), en qué celda de la cuadrícula está ubicado (coordenadas de fila y columna), su **rotación actual** (uno de cuatro valores posibles: 0°, 90°, 180° o 270°, medida sobre el eje vertical), qué categoría tiene asignada (puede no tener ninguna todavía) y su capacidad de SKU/piezas — heredada del tipo de mueble al momento de colocarlo, y que no cambia al reasignar categoría ni al rotarlo.

### 6.4 Selección activa

El estado también debe registrar cuál instancia de mobiliario está actualmente seleccionada (o ninguna), para poder mostrar su panel de propiedades y resaltarla visualmente en la escena.

### 6.5 Reglas de negocio explícitas sobre los datos

- Un mueble recién colocado inicia **sin categoría asignada** (estado "sin categorizar"), y se muestra en un color neutro hasta que se le asigne una.
- Dos instancias de mobiliario no pueden ocupar la misma celda de cuadrícula.
- Una celda que se superponga con un muro o la columna del modelo de tienda no debe estar disponible para colocar mobiliario (debe excluirse del conjunto de celdas "colocables", o bien rechazarse visualmente si el usuario intenta colocar ahí).
- Al eliminar una instancia de mobiliario, su celda vuelve a estar disponible y, si estaba seleccionada, la selección se limpia.

---

## 7. Comportamiento esperado de cada zona de la interfaz

### 7.1 Escena 3D (zona central)

- Debe cargar y mostrar el modelo de cascarón de tienda como fondo fijo de la escena.
- Debe calcular el área de piso de ese modelo y dibujar sobre ella una cuadrícula visible (líneas finas o celdas ligeramente delineadas), suficientemente clara para que el usuario entienda dónde puede hacer clic para colocar mobiliario.
- La cámara debe permitir rotar y hacer zoom con el mouse (vista orbital), partiendo de un ángulo elevado tipo planta/isométrico que muestre bien tanto el piso como los muros.
- Debe incluir iluminación suficiente para que los modelos `.obj` (que probablemente no traen textura, ver nota abajo) se puedan apreciar con volumen y sombreado, sin necesidad de configurar iluminación fotorrealista.
- **Fondo de la escena:** degradado radial oscuro (gris medio en el centro hacia gris más oscuro en los bordes), a pedido explícito — no un color plano claro. Se implementa con un fondo CSS detrás de un canvas con `alpha: true` (sin color de fondo propio en la escena de three.js), en vez de un color de fondo de Three.js, para poder usar un gradiente en vez de un color sólido.

> **Nota sobre materiales:** los modelos de referencia (ver imágenes) están renderizados en tonos grises/neutros sin textura de marca. Es razonable que el agente de desarrollo aplique un material simple (color sólido gris o similar) a los modelos si el archivo `.obj` no trae su propio material embebido, priorizando que la escena se vea limpia y legible sobre la fidelidad fotorrealista.

### 7.2 Catálogo de mobiliario (panel lateral)

- Debe listar los 3 tipos de mueble disponibles, cada uno como una tarjeta o botón identificable por nombre.
- Al hacer clic en un mueble del catálogo, la aplicación debe entrar en un "modo de colocación": el siguiente clic del usuario sobre una celda libre de la cuadrícula debe colocar ahí una nueva instancia de ese tipo de mueble.
- Debe haber alguna señal visual de que el modo de colocación está activo (por ejemplo, resaltar la cuadrícula, cambiar el cursor, o mostrar un texto indicativo con el nombre del mueble que se va a colocar).
- Si el usuario hace clic sobre una celda ocupada o inválida mientras está en modo de colocación, la aplicación no debe colocar el mueble ahí (puede mostrar una indicación breve de que esa celda no está disponible), y debe permitir reintentar sobre otra celda sin tener que volver a seleccionar el mueble del catálogo.

### 7.3 Panel de propiedades (panel lateral)

- Si no hay ningún mueble seleccionado, debe mostrar un mensaje indicando que se debe seleccionar un mueble en el plano para ver sus propiedades.
- Si hay un mueble seleccionado, debe mostrar: su tipo/nombre, su capacidad de SKU y piezas (de solo lectura — no editable en esta POC), un selector para asignar o cambiar su categoría, un control para **rotarlo en pasos de 90°** (por ejemplo, un botón "Rotar" que avance 0° → 90° → 180° → 270° → 0° en cada clic, o dos botones de rotación en sentido horario/antihorario — a criterio del agente), un botón **"Mover"** (ver cambio de alcance en sección 8, punto 5) y una opción para eliminarlo del plano.
- El giro debe reflejarse de inmediato en la escena 3D al aplicarse, sin necesidad de confirmar ni recargar nada.
- **Botón "Mover" (agregado post v2.0):** al presionarlo, arma un modo de reubicación para la instancia seleccionada (mutuamente excluyente con el modo de colocación del catálogo) y el botón cambia a "Cancelar" mientras ese modo está activo. El siguiente clic sobre una celda libre del piso reubica el mueble ahí y el botón vuelve a su estado normal; un clic sobre una celda inválida se rechaza igual que en la colocación inicial (ver sección 7.2), sin salir del modo de movimiento. Si el usuario selecciona otro mueble mientras el modo está activo, se cancela automáticamente.

### 7.4 Leyenda de categorías (panel inferior, ancho completo)

Debe ubicarse en una **franja horizontal en la parte inferior de la pantalla**, no en el panel lateral — separada del catálogo de mobiliario y del panel de propiedades. Debe reproducir el formato ya validado en el bubble plan de referencia (ver `Bubble_Plan_Elementos_y_Mobiliario.md`, sección 1.1): una fila (o varias filas si no alcanza el ancho) de "chips" o etiquetas, uno por categoría, distribuidos horizontalmente a lo largo del panel. Cada chip debe mostrar:

- Un bloque de color sólido con el color exacto asignado a esa categoría (el mismo color que se usa para pintar los muebles categorizados en la escena 3D).
- El nombre de la categoría, en texto legible junto al bloque de color (ej. "Training Woman", "Football").

La leyenda es puramente informativa: no responde a clics ni permite filtrar ni ocultar categorías en esta POC. Debe estar siempre visible, sin necesidad de desplegar ni expandir nada, y debe listar **todas** las categorías del catálogo (estén o no usadas actualmente en el plano). Al ser un panel de ancho completo, debe usar diseño flexible (flex-wrap o similar) para que los chips se acomoden en una o más filas según el ancho disponible de la ventana.

### 7.5 Aplicación visual del color de categoría en la escena 3D

Dado que los muebles son modelos `.obj` con su propia geometría y materiales, se recomienda **no intentar recolorear el material original del modelo** (puede ser frágil o verse mal según cómo esté construido el archivo). En su lugar, se debe representar la categoría asignada mediante un elemento visual adicional y simple asociado a la instancia — por ejemplo, una base o marca de color en el piso, justo debajo del mueble, del tamaño de su celda (o celdas, si su footprint ocupa más de una) de cuadrícula. Mientras el mueble no tenga categoría asignada, esa marca debe mostrarse en un color neutro (gris), para distinguirse claramente de cualquier categoría real.

### 7.6 Tabla Share Category (panel lateral derecho)

La tabla debe recalcularse automáticamente cada vez que cambie el conjunto de mobiliario colocado o sus categorías asignadas (no requiere un botón de "actualizar" manual), y debe excluir del cálculo cualquier mueble sin categoría asignada. Debe replicar la lógica visual de la tabla de referencia analizada en `Bubble_Plan_Elementos_y_Mobiliario.md` (sección 1.2), adaptada a un layout simple en HTML. Su estructura debe ser la siguiente:

- **Agrupación por categoría, no una tabla plana única.** Cada categoría con al menos un mueble asignado se muestra como su propio bloque/tarjeta, con un encabezado que indica el nombre de la categoría (por ejemplo, un encabezado de fondo oscuro o resaltado con el texto "TRAINING", "RUNNING", "FOOTBALL", etc., a modo de separador visual entre categorías — igual que en el ejemplo de referencia, donde cada categoría tiene su propio mini-bloque de tabla).
- **Dentro de cada bloque de categoría**, una fila por cada género presente en esa categoría (Men, Women, Kids, Dual Gender), con tres columnas: **Género**, **SKU** y **Piezas**.
- **Al final de cada bloque de categoría**, una fila de subtotal (ej. "TOTAL") sumando el SKU y las Piezas de todos los géneros de esa categoría.
- Si varios muebles comparten la misma categoría y el mismo género, sus valores de SKU y Piezas se suman en la misma fila (no se listan como filas separadas).
- **Al final de toda la tabla**, un total global de dos cifras grandes y destacadas — "SKU [total]" y "Piezas [total]" — sumando absolutamente todo el mobiliario categorizado del plano, replicando el formato "SKU 306 / Piezas 1,444" del ejemplo de referencia.
- Los bloques de categoría deben poder acomodarse en una o dos columnas dentro del panel, según el espacio disponible (en el ejemplo de referencia se ven organizados en dos columnas de bloques); si el agente de desarrollo prefiere una sola columna por simplicidad de layout, es aceptable.
- Las categorías que no tengan ningún mueble asignado actualmente **no deben generar un bloque vacío** en la tabla — solo se muestran las categorías con al menos un mueble categorizado.
- Es deseable (no obligatorio) que el encabezado de cada bloque de categoría use el color asociado a esa categoría (o una variante/tono del mismo) como referencia visual adicional que conecte la tabla con la leyenda y con los muebles pintados en la escena — reforzando que es la misma información vista desde tres lugares distintos.

### 7.7 Identidad visual de marca (agregado post v2.0)

A pedido explícito, el "chrome" de la interfaz (header, paneles, botones, tipografía, encabezados de sección) adopta la línea gráfica de adidas — no así los colores de categoría del bubble plan, que se mantienen sin cambios porque codifican información de negocio, no identidad de marca:

- **Header de marca**, franja superior de ancho completo (ver sección 4): wordmark "adidas" en Poppins bold + logo de 3 franjas (SVG con path propio, no un asset de imagen) + título "Bubble Plan 3D".
- **Paleta de UI:** blanco y negro de alto contraste (fondo blanco, texto/bordes negros), sin colores de acento genéricos. Los colores de categoría (sección 6.1), los overlays de celda (verde/rojo de validación, rojo de bloqueado) y los estados de alerta (rotación rechazada, etc.) quedan fuera de este cambio — siguen usando sus propios colores funcionales.
- **Tipografía:** Poppins (ver sección 3) en toda la interfaz; encabezados de sección y botones en mayúsculas con tracking.
- **Botones:** borde negro de 1.5px, texto en mayúsculas; al pasar el mouse (o al estar en un estado "activo", como el botón Mover mientras está armado) se invierten a fondo negro/texto blanco. El botón de eliminar mantiene un acento rojo de alerta.
- El fondo de la escena 3D (sección 7.1) y el tamaño de cuadrícula (sección 5.1) no forman parte de esta identidad de marca — son ajustes visuales independientes pedidos por separado.

---

## 8. Lógica de posicionamiento y ajuste a cuadrícula (snap-to-grid)

Este es el comportamiento más importante de la POC y debe implementarse con cuidado:

1. Al cargarse el modelo de tienda, la aplicación debe determinar el área ocupada por su piso (mediante la caja delimitadora del modelo) y, a partir de ese tamaño, definir una cuadrícula de celdas cuadradas que cubra esa área.
2. Cada celda de la cuadrícula representa una posición discreta y válida donde puede colocarse un mueble — no existen posiciones "intermedias" entre celdas.
3. Cuando el usuario hace clic dentro de la escena estando en modo de colocación, la aplicación debe traducir el punto de clic (en el espacio 3D) a la celda de cuadrícula más cercana, y colocar ahí el mueble — el mueble nunca debe quedar en una posición libre/arbitraria ni "flotando" fuera de la cuadrícula.
4. Las celdas que se superpongan con los muros o la columna del modelo de tienda deben quedar excluidas como posiciones válidas.
5. **(Cambio respecto a la v2.0 de este documento)** Un mueble no se puede **arrastrar libremente** con el mouse. Pero sí se puede **mover** a otra celda mediante el botón "Mover" del panel de propiedades (sección 7.3): arma un modo de reubicación equivalente a "eliminar y volver a colocar", solo que en un paso y sin perder la categoría ya asignada. El destino pasa por exactamente la misma validación que una colocación nueva (traducción de clic a celda más cercana, límites del piso, celdas libres, exclusión de muros/columna) — la única diferencia es que las celdas actualmente ocupadas por la instancia que se está moviendo no cuentan como "ocupadas" contra sí misma.
6. Un mueble ya colocado **sí puede rotarse** en incrementos fijos de 90° sobre el eje vertical, sin cambiar de celda. Si el mueble ocupa más de una celda (footprint no cuadrado, por ejemplo 1×2), el agente de desarrollo debe considerar que al rotarlo 90° el área que ocupa también rota (una huella de 1 columna × 2 filas pasa a ser 2 columnas × 1 fila) — la aplicación debe validar que las celdas resultantes sigan libres y dentro del piso antes de aplicar la rotación; si no es posible, la rotación se rechaza y el mueble conserva su orientación anterior.

---

## 9. Requisitos no funcionales

- **Ejecución:** debe poder instalarse y levantarse localmente con los comandos estándar de un proyecto Vite, sin configuración adicional.
- **Navegador objetivo:** Chrome/Edge recientes (no se requiere soporte legacy).
- **Rendimiento:** con solo 3 tipos de mueble, un modelo de tienda simple y una cuadrícula pequeña, no se esperan problemas de performance; no es necesario optimizar la carga de modelos para esta POC.
- **Sin backend:** el proyecto debe poder desplegarse como sitio 100% estático (ej. Vercel, Netlify, GitHub Pages), sin variables de entorno ni servicios externos.
- **Despliegue implementado (agregado post v2.0):** GitHub Pages vía GitHub Actions (`.github/workflows/deploy.yml`), que builda y publica en cada push a `main`. Como GitHub Pages sirve el sitio bajo una subruta (`https://<usuario>.github.io/<repo>/`) y no en la raíz del dominio, `vite.config.js` toma un `base` configurable por variable de entorno (`VITE_BASE_PATH`, seteada por el workflow) y las rutas a los `.obj` en el código usan `import.meta.env.BASE_URL` en vez de rutas absolutas — así el mismo build funciona tanto en local como en Pages. Requiere el paso manual (una sola vez, vía la UI de GitHub) de activar "Settings → Pages → Source → GitHub Actions" en el repositorio.

---

## 10. Criterios de aceptación (Definition of Done)

La POC se considera completa cuando:

1. Se puede abrir la app y ver el modelo 3D del cascarón de tienda cargado correctamente, con una cuadrícula visible sobre su piso.
2. La cámara permite rotar y hacer zoom sobre la escena.
3. Se pueden agregar los 3 tipos de mueble desde el catálogo, y al colocarlos, quedan ajustados (snap) a una celda de la cuadrícula — nunca en una posición libre.
4. No es posible colocar dos muebles en la misma celda, ni colocar un mueble sobre una celda ocupada por un muro o la columna.
5. Al seleccionar un mueble colocado, se puede ver su capacidad y asignarle una categoría desde una lista.
6. El mueble refleja visualmente el color de su categoría asignada una vez categorizado.
7. Un mueble colocado se puede rotar en pasos de 90°, y el cambio de orientación se refleja de inmediato en la escena 3D, sin afectar su categoría ni su capacidad.
8. La categoría de un mueble ya colocado se puede cambiar en cualquier momento sin afectar su capacidad de SKU/piezas.
9. Un mueble se puede eliminar del plano, liberando su celda (y las celdas adicionales que ocupara según su footprint y rotación actual).
10. La tabla Share Category se actualiza automáticamente y refleja correctamente los totales de SKU y Piezas por categoría, más el total global.
11. Al recargar la página, el estado del plano se mantiene (gracias a persistencia local).
12. No hay errores en consola durante el flujo normal de uso.
13. *(Agregado post v2.0)* Un mueble colocado se puede mover a otra celda libre desde el botón "Mover" del panel de propiedades, conservando su categoría, capacidad y rotación; un intento de mover a una celda ocupada o bloqueada se rechaza y el mueble permanece en su celda original.

---

## 11. Notas para el agente de desarrollo

- Priorizar que **todo funcione de punta a punta con lo mínimo indispensable** antes de pulir estética. Esta es una POC para "vender una idea" internamente, no un producto productivo.
- Los 4 archivos `.obj` (cascarón de tienda + 3 muebles) deben tratarse como insumos ya definidos — no se debe pedir que se regeneren ni rediseñen, solo integrarlos y ajustarlos técnicamente (escala, orientación, materiales básicos) según sea necesario para que encajen correctamente en la escena.
- Si algún detalle visual no está especificado (color exacto de fondo, tipografía de la tabla, estilo exacto de la cuadrícula), tomar decisiones simples y razonables sin bloquear el desarrollo.
- No implementar nada de la sección 2.2 ("Fuera de alcance") aunque parezca una mejora sencilla — mantener el alcance acotado es un requisito explícito de negocio (ver Informe de Reunión: "no es el producto final, sino una prueba pequeña y acotada"). *Excepción ya implementada: el botón "Mover" (sección 2.1, 7.3 y 8) se agregó a pedido explícito y puntual del stakeholder después de la v2.0 de este documento — no se debe interpretar como una habilitación general para construir el resto de la sección 2.2 sin que se pida explícitamente.*
- Todo el copy visible en la interfaz (labels, botones, tabla) debe estar en **español**.

---

## 12. Registro de cambios posteriores a la v2.0

Cambios realizados durante la implementación a pedido explícito del stakeholder, posteriores a la versión 2.0 de este documento y no contemplados en su redacción original. Se listan acá para que este documento refleje el estado real de la POC; el detalle de cada uno está en la sección correspondiente referenciada.

1. **Botón "Mover" mobiliario** (secciones 2.1, 2.2, 7.3, 8, 10) — reubicación de una instancia ya colocada a otra celda, sin pasar por eliminar + volver a colocar. Extiende el alcance original, que solo contemplaba rotación como forma de reajuste post-colocación.
2. **Imágenes de referencia en el catálogo** (sección 2.1) — cada tarjeta del catálogo de mobiliario muestra una imagen 2D (carpeta `iamges/` en la raíz del proyecto), no solo el nombre como decía la v2.0.
3. **Identidad visual de marca adidas** (secciones 3, 4, 7.7) — header con wordmark y logo, tipografía Poppins, paleta blanco/negro para el chrome de la UI. No afecta los colores funcionales (categorías, validaciones).
4. **Cuadrícula el doble de grande** (sección 5.1) — el rango de celdas objetivo se redujo a la mitad (celdas más grandes cubriendo la misma área de piso), reemplazando el rango 8×6–14×10 sugerido originalmente.
5. **Fondo de escena oscuro** (sección 7.1) — degradado radial gris oscuro en vez de un color plano claro.
6. **Despliegue en GitHub Pages** (sección 9) — implementación concreta vía GitHub Actions, con manejo de subruta base para que los assets `.obj` resuelvan correctamente.
7. **Corrección de mapeo de modelos:** los archivos `.obj` de "Exhibidor de calzado" e "Isla doble de racks" estaban intercambiados en la implementación inicial (cada uno cargaba el modelo del otro); se corrigió para que cada tipo cargue su modelo real. No es un cambio de spec, sino un bug fix — se documenta acá porque no había una referencia explícita de qué archivo correspondía a qué mueble más allá de la descripción visual de la sección 5.2.
