# Segundos para verte 💗

Página estática y colorida con una cuenta regresiva hasta el **martes 15 de diciembre de 2026 a las 18:30, hora de Bolivia (UTC−4)**. El instante objetivo está fijado en `2026-12-15T18:30:00-04:00`, así que todos los visitantes ven el tiempo restante hacia el mismo momento, sin importar su zona horaria.

Muestra días, horas, minutos y segundos, además del total de segundos restantes. Al llegar a cero aparece el mensaje «¡Por fin llegó el momento de verte!» con una breve animación de confeti y corazones. Las personas que prefieren movimiento reducido no reciben esa animación.

La página independiente [`flores.html`](flores.html) usa un Canvas a pantalla completa para construir un ramo de caracteres: rosas, tulipanes, margaritas, lirios, hortensias y flores pequeñas de relleno. Primero aparecen partículas; luego crecen los tallos, las hojas y las flores. El ramo permanece formado con un balanceo suave, destellos y corazones ASCII flotantes de dos tamaños. No utiliza imágenes, GIF, videos ni bibliotecas externas. La única frase visible es «vi que le diste like en insta».

## Ejecutar localmente

No hay dependencias ni compilación. Abre `index.html` directamente o sirve esta carpeta mediante HTTP:

```bash
python -m http.server 8000
```

Después, visita `http://localhost:8000` para el contador o `http://localhost:8000/flores.html` para el ramo.

## Desplegar en Vercel

1. Inicia sesión en [Vercel](https://vercel.com/) y selecciona **Add New → Project**.
2. Importa el repositorio de GitHub `SegundosParaVerte`.
3. Deja el directorio raíz en `./` y elige **Other** como framework.
4. Activa **Override** para **Build Command** y deja ese campo vacío. Utiliza `.` como directorio de salida.
5. Selecciona **Deploy**. Ambas páginas y sus archivos CSS/JS se publican como archivos estáticos. El ramo queda en `/flores.html`.

Los nuevos commits en `main` pueden generar despliegues automáticos.

## Personalizar

- **Fecha objetivo:** cambia `TARGET_DATE` en `script.js`. Mantén el formato ISO 8601 con desplazamiento horario, por ejemplo `2026-12-15T18:30:00-04:00`. Actualiza también la fecha mencionada en este README si corresponde.
- **Colores:** edita las variables de `:root`, los degradados y los colores de las tarjetas en `styles.css`.
- **Mensaje final:** cambia el texto del elemento `id="final-message"` en `index.html`.
- **Ramo:** cambia las posiciones, tamaños y paletas del arreglo `flowers` en `flores.js`. Los tiempos de cada etapa están en la función `render` y el texto bajo el ramo está en `flores.html`.

El tiempo restante se calcula desde `Date.now()` en cada actualización, sin acumular intervalos. Nunca se muestran valores negativos.
