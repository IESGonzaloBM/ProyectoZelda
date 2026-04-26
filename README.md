# Enciclopedia Hyrule

## 1. Descripción del proyecto

Enciclopedia Hyrule es una aplicación web sobre el universo de The Legend of Zelda. Permite buscar personajes y monstruos de la saga consultando la Zelda API en tiempo real, guardar favoritos en la nube con Firebase Firestore y consultar un catálogo de juegos importado desde un archivo XML.

1. Buscador en tiempo real con caché local.
2. Gestor de favoritos persistentes en la nube (Firestore).
3. Importación de catálogo XML con conversión a JSON y exportación a CSV.
4. Validación de datos con JSON Schema y XSD.

## 2. Tecnologías y herramientas

- HTML5 para la estructura de la interfaz.
- CSS3 para los estilos, diseño responsive y variables CSS.
- JavaScript con ES Modules para la lógica modular del lado del cliente.
- Zelda API como fuente de datos externa para personajes y monstruos.
- Firebase Firestore para almacenar los favoritos en la nube.
- localStorage para cachear las búsquedas y evitar peticiones repetidas a la API.
- DOMParser para parsear el XML en el navegador.

## 3. La Zelda API

URL base: https://zelda.fanapis.com/api

Documentación: https://docs.zelda.fanapis.com

### Endpoints utilizados

- `/characters?name={nombre}` — Busca personajes por nombre. Ejemplo: https://zelda.fanapis.com/api/characters?name=Link
- `/monsters?name={nombre}` — Busca monstruos por nombre. Ejemplo: https://zelda.fanapis.com/api/monsters?name=Bokoblin

Exploré la API con Hoppscotch para entender la estructura de las respuestas antes de empezar a programar como mencionas en la descripcion del proyecto Alejandro.

### Ejemplo real de respuesta

Al buscar "Link" en el endpoint de personajes, la API devuelve esto:

```json
{
  "success": true,
  "count": 15,
  "data": [
    {
      "appearances": [
        "https://zelda.fanapis.com/api/games/5f6ce9d805615a85623ec2b7"
      ],
      "name": "Link",
      "description": "Link is the name shared by the main protagonists of The Legend of Zelda series. There are many incarnations of Link, each possessing the spirit of the hero...",
      "gender": "Male",
      "race": "Hylian",
      "id": "5f6d186f246bd9a0809d61c7"
    }
  ]
}
```

### Campos que uso

De cada entidad uso tres campos:

- `id`: Lo uso como clave para la caché en localStorage y para comprobar si una entidad ya está en favoritos.
- `name`: Lo muestro como título de cada tarjeta de resultados.
- `description`: Lo muestro como descripción en la tarjeta. Si no viene en la respuesta, muestro un texto por defecto.

La API es sensible a mayúsculas y minúsculas, así que formateo el término de búsqueda capitalizando la primera letra de cada palabra antes de enviarlo (por ejemplo, "link" se convierte en "Link").

## 4. Formatos de datos

### JSON

JSON es un formato de datos basado en pares clave-valor. Es el formato que más se usa hoy en día para intercambiar datos en aplicaciones web, especialmente en APIs. Es más ligero que XML y más fácil de leer. JavaScript lo maneja de forma nativa, por eso es el estándar de las APIs REST.

En el proyecto lo uso en tres sitios: es el formato en que la Zelda API devuelve sus respuestas, es el formato en que guardo la caché en localStorage (con `JSON.stringify` y `JSON.parse`), y es el formato al que convierto el catálogo XML para poder trabajar con los datos en JavaScript.

### XML

XML es un lenguaje de marcas que estructura datos con etiquetas de apertura y cierre, de forma jerárquica. Es más verboso que JSON pero tiene una ventaja importante: permite definir esquemas de validación como XSD que comprueban automáticamente que los datos cumplen unas reglas concretas. Se usa mucho en sistemas heredados y para el intercambio de documentos formales.

En el proyecto el catálogo de juegos viene en XML (`juegos.xml`) porque simula un archivo heredado del equipo de contenido. Lo parseo en el navegador con `DOMParser` y lo convierto a JSON para poder manipularlo con JavaScript.

### CSV

CSV es un formato tabular simple donde cada línea es un registro y los campos se separan por comas. Es útil para exportar datos que luego se abren en hojas de cálculo como Excel o Google Sheets.

En el proyecto lo uso como formato de exportación del catálogo de juegos. Después de cargar el XML, el usuario puede descargar un archivo `catalogo_zelda.csv` para abrirlo en cualquier hoja de cálculo.

### Diferencias entre los tres

JSON es el mejor para trabajar con APIs y con JavaScript porque es nativo del lenguaje. XML es mejor cuando necesitas validar la estructura de los datos con un esquema formal como XSD, y es el formato habitual en sistemas heredados. CSV es el más simple de los tres, ideal para exportar datos tabulares, pero no soporta jerarquías ni tiene esquema de validación propio.

En este proyecto cada formato cumple un papel distinto: JSON para la comunicación con la API y el almacenamiento local, XML como formato heredado del catálogo de juegos, y CSV como formato de exportación para el usuario final.

## 5. Esquemas de validación

Un esquema es un documento que define exactamente cómo debe estar organizado otro documento: qué campos tiene, de qué tipo son, cuáles son obligatorios y qué restricciones deben cumplir. Como vimos en clase, es como un contrato entre quien produce los datos y quien los consume.

### JSON Schema

El archivo `schemas/entidad_schema.json` valida la estructura de una entidad devuelta por la Zelda API. Sigue el estándar Draft 7, que es el más compatible con las herramientas que usamos.

El esquema define tres propiedades:

- `id` de tipo `string`: el identificador único de la entidad.
- `name` de tipo `string`: el nombre de la entidad.
- `description` de tipo `string`: la descripción detallada.

Los tres campos están marcados como `required` porque:

- `id` es necesario para identificar cada entidad de forma única, tanto para la caché como para comprobar si ya está en favoritos. Sin id no podemos saber si dos entidades son la misma.
- `name` es imprescindible para mostrar la tarjeta en la interfaz. Sin nombre la tarjeta no tiene sentido.
- `description` es el contenido principal que el usuario espera ver. Es lo que define una entidad en una enciclopedia.

El esquema tiene `additionalProperties: true` porque la API devuelve campos adicionales que varían según el endpoint (`gender` y `race` para personajes, `common_locations` para monstruos) y no queremos que el validador rechace respuestas válidas por tener campos extra.

### XSD

El archivo `data/juegos.xsd` valida la estructura del catálogo XML (`juegos.xml`). Como vimos en los apuntes, XSD es el lenguaje que usamos para describir cómo debe estar estructurado un XML: qué elementos tiene, de qué tipo son, en qué orden aparecen y qué atributos llevan.

El esquema define lo siguiente:

- El elemento raíz es `<saga>`, declarado como un `complexType` con un atributo `nombre` obligatorio (`use="required"`).
- Dentro de `<saga>` hay una secuencia de uno o más elementos `<juego>` (`maxOccurs="unbounded"`), cada uno con un atributo `id` obligatorio.
- Cada `<juego>` contiene una secuencia de seis elementos: `titulo`, `desarrolladora`, `publicadora` y `plataforma` como `xs:string`, y `anio` y `puntuacion` como `xs:integer`.

Si alguien escribiera `<puntuacion>noventa y nueve</puntuacion>`, la validación fallaría porque el XSD espera un entero. Si alguien omitiera el atributo `id` de un juego, también fallaría. El esquema actúa como guardián de la calidad de los datos.

El XSD está enlazado desde el XML con el atributo `xsi:noNamespaceSchemaLocation="juegos.xsd"`, tal como vimos en clase con los ejemplos de videojuegos.

### Evidencia de validación

![Evidencia de validación](data/validador.png)

- JSON Schema validado en jsonschemavalidator.net pegando `entidad_schema.json` como esquema y un ejemplo de respuesta de la API como input.
- XSD validado en freeformatter.com/xml-validator-xsd.html pegando `juegos.xml` y `juegos.xsd`.

## 6. Almacenamiento

### Por qué localStorage para la caché y Firestore para los favoritos

Son dos capas de almacenamiento con propósitos distintos.

localStorage lo uso para cachear los resultados de búsqueda de la API. Cada vez que el usuario busca un término, la respuesta se guarda con una clave que combina el tipo y el término (por ejemplo, `zelda_v2_characters_Link`). Si repite la misma búsqueda, los datos se cargan desde localStorage sin hacer otra petición a la API. Esto reduce el tráfico de red y mejora la velocidad.

Firebase Firestore lo uso para los favoritos porque necesitan ser persistentes entre dispositivos y sesiones. Si el usuario abre la aplicación desde otro navegador o desde otro ordenador, sus favoritos siguen ahí. localStorage no puede hacer esto porque solo almacena datos localmente en un navegador concreto.

### Limitaciones de localStorage para los favoritos

localStorage no es adecuado para los favoritos por varias razones:

- No sincroniza entre dispositivos. Los datos solo existen en el navegador donde se guardaron.
- No sincroniza entre navegadores. Si abres la misma web en Chrome y Firefox, cada uno tiene su propio localStorage.
- Tiene un límite de capacidad de unos 5-10 MB según el navegador.
- No tiene estructura de consulta. No puedes hacer filtros ni ordenaciones complejas como en una base de datos.
- Cualquier script de JavaScript puede leer y modificar los datos, lo que es un riesgo de seguridad.

### Reglas de seguridad de Firestore

Actualmente el proyecto usa Firestore en modo test, que permite lectura y escritura sin autenticación durante 30 días. Esto es suficiente para un proyecto educativo, pero en un sistema real habría que:

1. Activar Firebase Authentication para identificar a cada usuario.
2. Configurar reglas de seguridad que restrinjan el acceso para que cada usuario solo pueda leer y escribir sus propios favoritos.
3. Validar los datos entrantes desde las reglas para asegurar que los campos tienen los tipos correctos.

### Alternativas de almacenamiento

- localStorage: almacenamiento clave-valor en el navegador. Útil para caché y preferencias, pero no para datos sensibles ni compartidos.
- sessionStorage: igual que localStorage pero los datos se borran al cerrar la pestaña. Útil para datos temporales de una sola sesión.
- IndexedDB: base de datos local en el navegador. Útil cuando necesitas almacenar grandes volúmenes de datos estructurados en el cliente.
- Firebase Firestore: base de datos NoSQL en la nube. Útil cuando los datos necesitan sincronizarse entre dispositivos.
- Supabase: alternativa open-source a Firebase que usa PostgreSQL. Útil si prefieres una base de datos SQL en la nube.
- MongoDB Atlas: base de datos NoSQL en la nube. Útil para proyectos con backend propio que necesitan una base de datos flexible.

## 7. Decisiones técnicas

### Evitar saturar la API con peticiones

En lugar de lanzar una petición a la API con cada tecla que pulsa el usuario, implementé un método para no saturar la API de peticiones usando `setTimeout` y `clearTimeout`. La petición solo se lanza cuando el usuario deja de escribir durante medio segundo. Sin esta técnica, escribir "Ganondorf" (10 letras) lanzaría 10 peticiones innecesarias a la API. Esto reduce la carga sobre la API y mejora el rendimiento.

### Arquitectura modular con ES Modules

El código JavaScript está separado en cuatro módulos, cada uno con una responsabilidad clara. Todas las operaciones asíncronas (peticiones a la API, operaciones con Firestore, carga del XML) usan `async/await` con `try/catch` para la gestión de errores, tal como vimos en los apuntes de callbacks y asincronía.

- api.js: se encarga del `fetch` a la API y de la caché en localStorage.
- firebase.js: contiene la configuración de Firebase y las operaciones CRUD con Firestore.
- transform.js: contiene la conversión XML a JSON con `DOMParser` y la exportación de JSON a CSV.
- ui.js: importa los tres módulos anteriores y se encarga de la manipulación del DOM.

Esta separación permite modificar cualquier módulo sin afectar a los demás. La lógica de Firebase queda completamente separada de la manipulación del DOM.

## 8. Instrucciones de uso

### Ejecución

1. Clonar el repositorio:

```bash
git clone <url-del-repositorio>
cd WebZeldaCorregido
```

2. Iniciar un servidor local. Puedes usar el plugin de "Live Server" de Visual Studio Code (de esta forma he trabajado yo).

### Configurar Firebase

La configuración de Firebase ya está incluida en js/firebase.js con las credenciales del proyecto.

### Uso de la aplicación

- Buscador: Escribe un nombre en el campo de búsqueda (por ejemplo, "Zelda", "Ganon", "Bokoblin"). Selecciona el tipo de entidad (Personajes o Monstruos). Los resultados aparecen automáticamente.
- Favoritos: Pulsa "Añadir a favorito" en cualquier tarjeta. Si ya es favorito, el botón cambia a "Eliminar favorito". Se pueden filtrar por tipo y ordenar por nombre o fecha.
- Catálogo XML: Pulsa "Cargar XML" para importar el catálogo de juegos. Una vez cargado, pulsa "Exportar CSV" para descargar los datos.
