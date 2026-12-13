# flores para ti miamor

Sitio estático de una sola página: un contador hacia el 15 de diciembre de 2026 a las 18:30 en Bolivia y un ramo de flores ASCII construido con Canvas. Incluye rosas, tulipanes, margaritas, lirios, hortensias, hojas y una envoltura tenue. El fondo reúne caracteres y pequeñas figuras ASCII, corazones `<3` y siluetas de corazón de dos tamaños. Sus posiciones cambian por celdas a 10 FPS, con el ritmo de una terminal. El ramo gira levemente alrededor de su centro y cada flor conserva su movimiento propio. El contador, el título y la frase inferior se escriben carácter por carácter y cambian el color de letras individuales.

Está hecho con HTML, CSS y JavaScript puro, sin dependencias ni compilación. Respeta la preferencia de movimiento reducido.

## Ejecutar localmente

Abre `index.html` directamente en un navegador. Si tienes Python instalado y prefieres servir los archivos por HTTP, ejecuta este comando en la carpeta del proyecto:

```bash
python -m http.server 8000
```

Después, visita `http://localhost:8000`.

## Desplegar en Vercel

1. Inicia sesión en [Vercel](https://vercel.com/) y selecciona **Add New → Project**.
2. Importa el repositorio de GitHub `SegundosParaVerte`.
3. Deja el directorio raíz en `./` y elige **Other** como framework.
4. Activa **Override** para **Build Command** y deja el campo vacío. Utiliza `.` como directorio de salida.
5. Selecciona **Deploy**. La animación se abrirá en la raíz del dominio.

Los nuevos commits en `main` pueden generar despliegues automáticos.

## Personalizar

- **Flores:** ajusta las posiciones y tamaños del arreglo `flowers` en `flores.js`. Cada especie tiene su propia función de geometría.
- **Envoltura y hojas:** modifica `makeWrapper` y `makeLeaves` en `flores.js`.
- **Colores del ramo:** edita `palette` en `flores.js`.
- **Fecha objetivo:** cambia la cadena de fecha con el desplazamiento `-04:00` en `flores.js`.
- **Textos y fondo:** cambia el contenido de `index.html` y las reglas de `flores.css`.
- **Animación:** ajusta los tiempos de construcción y el giro en `render`, los corazones en `makeHearts`, los signos del fondo en `ambientPatterns` y el ritmo de la cuadrícula con `BG_TICK_MS` en `flores.js`.
