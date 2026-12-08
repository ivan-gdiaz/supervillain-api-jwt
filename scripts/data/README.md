# Catálogo docente y procedencia

El seed carga **50 villanos, 150 guaridas, 300 esbirros y 150 máquinas**. Hay diez villanos con una guarida, diez con dos, diez con tres, diez con cuatro y diez con cinco. Los nombres de personajes son referencias de ficción; sus alias y guaridas son ejemplos humorísticos. Cada guarida tiene dos esbirros y una máquina.

## Retratos

- Autor original: **Pablo Stanley**, colección [Bottts](https://bottts.com/).
- Servicio: [DiceBear, estilo Bottts](https://www.dicebear.com/styles/bottts/).
- Permiso publicado por el autor: **Free for personal and commercial use**. Véanse [los detalles de la licencia](https://www.dicebear.com/styles/bottts/#details) y [las licencias de DiceBear](https://www.dicebear.com/licenses/). La licencia del código de DiceBear es distinta de la de los dibujos.
- 50 retratos ilustrados de robots, sin fotografías de personas ni imágenes oficiales de las franquicias. Son representaciones simbólicas de las fichas.
- URL HTTPS versionada (`9.x`), semilla fija y diferente por villano, SVG **512 × 512**, proporción **1:1**, fondo burdeos uniforme.
- MongoDB almacena `imageUrl`, no el archivo binario. El navegador obtiene la imagen desde esa URL; el seed no necesita acceder al proveedor.
- Comprobación manual: `node scripts/check-seed-images.js` verifica HTTP, tipo SVG, dimensiones y contenido diferente de las 50 imágenes. Necesita Internet; no forma parte del seed ni de las pruebas automáticas.
- Si el servicio no responde, el frontend muestra su retrato SVG local. Una URL distinta se puede guardar desde «Editar expediente».

## Coordenadas

Fuente: [GeoNames cities15000.zip](https://download.geonames.org/export/dump/cities15000.zip), consultado el 8 de diciembre de 2026. [Condiciones y atribución de GeoNames](https://www.geonames.org/export/), licencia Creative Commons Attribution 4.0, enlazada en su [README](https://download.geonames.org/export/dump/readme.txt).

`locations.json` es un extracto con 150 ciudades de 73 países: registros `PPL`, `PPLA`, `PPLA2` o `PPLC`, población superior a 100.000, orden descendente por población (desempate por identificador) y un máximo de cinco ciudades por país. Se conservan las coordenadas originales, el nombre, el código ISO del país y `geonameId`, que permite consultar `https://www.geonames.org/IDENTIFICADOR`.

Las posiciones corresponden a **ciudades reales**, no a edificios ni mazmorras reales. Las guaridas son ficticias, situadas sobre esos puntos exclusivamente para practicar mapas. Cada guarida del seed usa una ciudad distinta. Los datos se distribuyen en el repositorio para que la carga sea reproducible y no dependa de geocodificación ni de claves externas.

## Recarga

```sh
npm run seed
```

Carga solo si las cuatro colecciones de negocio están vacías. Si encuentra datos, no modifica nada. En una base de prácticas que quieras **reemplazar**:

```sh
npm run seed -- --force
```

`--force` elimina villanos, guaridas, esbirros y máquinas antes de insertar el catálogo; conserva usuarios y contraseñas. No se ejecuta automáticamente en el arranque ni en el despliegue. Valida el catálogo antes de escribir; la carga consta de varias inserciones y no es una transacción. Si se interrumpe, revisa el resultado y repite con `--force` únicamente en la base de prácticas que quieras reemplazar.
