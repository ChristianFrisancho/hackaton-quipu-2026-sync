# Despliegue en AWS Amplify (AWS Amplify Hosting + Backend 3D)

Este repositorio está listo para desplegar el **Visor 3D en React** —conectado al motor de similitud explicable de Huánuco (`analysis/quipu/`, 5,086 grupos en `dataset/processed/group-patterns.json`, método `quipu-nivel1-s2-explicable-v1`)— en **AWS Amplify Hosting**.

## Por qué se despliega en dos piezas (y por qué es rápido y económico)

- **Frontend React (`visualization/react-viewer/`):** compila con Vite en ~2 segundos a un paquete estático liviano (~860 KB) servido globalmente por **AWS Amplify Hosting** usando [`amplify.yml`](../amplify.yml).
- **Backend 3D + API (`Dockerfile` / `visualization/serve_3d.py`):** genera bajo demanda las mallas 3D `.glb` de los 588 registros y 5,086 grupos a partir de `dataset/raw/open-quipu/large/quipus.sqlite` y `dataset/processed/group-patterns.json` (pre-exportar los 588 `.glb` pesaría > 1.7 GB y excedería el límite de artefacto estático de Amplify).

El contenedor [`Dockerfile`](../Dockerfile) expone `/healthz`, `/api/*.json`, `/QU*.glb`, `/huanuco*.glb` y el visor completo en el puerto `$PORT` (por defecto `10000`) con `QUIPU_COMPACT_MESHES=1`.

---

## Paso 1: Desplegar el contenedor 3D (AWS App Runner o Render)

### Opción A — AWS App Runner (todo dentro de tu cuenta AWS)

1. En la consola de AWS, abre **AWS App Runner → Create service**.
2. Selecciona **Source code repository** (o sube la imagen construida con `Dockerfile` a Amazon ECR).
   - Para construir localmente y subir a ECR:
     ```sh
     docker build -t quipu-3d-api .
     ```
3. Configuración del servicio:
   - **Port:** `10000`
   - **Health check path:** `/healthz`
   - **Environment variables:**
     - `QUIPU_COMPACT_MESHES=1`
     - _(Solo si usas `VITE_API_BASE` en lugar de Rewrites de Amplify)_: `QUIPU_CORS_ORIGIN=https://<tu-app>.amplifyapp.com`
   - **Memory:** `1 GB` (o `2 GB` para carga fluida de quipus grandes de > 500 cuerdas).
4. Al terminar, copia la URL del servicio (ej. `https://xxxxxxxxxx.us-east-1.awsapprunner.com`) y verifica:
   ```sh
   curl https://xxxxxxxxxx.us-east-1.awsapprunner.com/healthz
   # {"status": "ok", "records": 588}
   ```

### Opción B — Render (despliegue directo desde GitHub usando `Dockerfile`)

1. Crea un **Web Service** apuntando a `gabrielromerod/hackaton-quipu-2026` (rama `main`, runtime **Docker**).
2. Usa `/healthz` como health check path y copia la URL pública (`https://<servicio>.onrender.com`).

---

## Paso 2: Desplegar el Frontend en AWS Amplify Hosting

1. En la consola de AWS, abre **AWS Amplify → Create new app → GitHub**.
2. Selecciona el repositorio `gabrielromerod/hackaton-quipu-2026` y la rama **`main`**.
3. Amplify detectará automáticamente [`amplify.yml`](../amplify.yml) en la raíz del repositorio:
   - Instala dependencias (`npm --prefix visualization/react-viewer ci`),
   - Ejecuta los **15 tests de React** y los **8 tests de timeline**,
   - Compila la versión de producción en `visualization/react-viewer/dist`.
4. Conecta el frontend con el backend del Paso 1 usando **una** de estas dos opciones:

### Opción recomendada (mismo origen, sin CORS): Rewrites de AWS Amplify

En **Amplify → Hosting → Rewrites and redirects**, agrega estas reglas (reemplaza `https://BACKEND_URL` por la URL de tu App Runner o Render):

```json
[
  {
    "source": "/api/<*>",
    "target": "https://BACKEND_URL/api/<*>",
    "status": "200"
  },
  {
    "source": "/QU<*>",
    "target": "https://BACKEND_URL/QU<*>",
    "status": "200"
  },
  {
    "source": "/huanuco<*>",
    "target": "https://BACKEND_URL/huanuco<*>",
    "status": "200"
  },
  {
    "source": "/healthz",
    "target": "https://BACKEND_URL/healthz",
    "status": "200"
  }
]
```

### Opción alternativa: variable de entorno `VITE_API_BASE`

En **Amplify → Hosting → Environment variables**, define:

- `VITE_API_BASE` = `https://BACKEND_URL` (sin `/` al final)

Y en tu backend (Paso 1), define:

- `QUIPU_CORS_ORIGIN` = `https://<tu-app>.amplifyapp.com` (o `*`).

Luego haz clic en **Save and deploy**.

---

## Paso 3: Verificación tras el despliegue

Una vez que Amplify muestre **Deployed**, abre tu URL `https://<tu-app>.amplifyapp.com` y verifica:

1. **Catálogo 3D:** carga automática de los 588 registros y animación de anudado.
2. **Candidato #1 del algoritmo explicable de Juan (`QU0150 / KH0154`):**
   `https://<tu-app>.amplifyapp.com/#/QU0150_KH0154`
3. **Similitud explicable entre grupos (5,086 grupos):** selecciona cualquier grupo en la barra superior → en el panel **Similar quipus** (pestaña **Overall**) aparecen los 8 vecinos calculados por `analysis/quipu/front_export.py` (`quipu-nivel1-s2-explicable-v1`).
4. **Comparador de Huánuco:** `https://<tu-app>.amplifyapp.com/#/huanuco`.

---

## Verificación local idéntica a Amplify

Puedes probar exactamente los mismos comandos que ejecuta `amplify.yml` en tu máquina:

```sh
npm --prefix visualization/react-viewer ci --no-audit --no-fund
npm --prefix visualization/react-viewer test
node --test "visualization/tests/*.test.js"
npm --prefix visualization/react-viewer run build
```

Y levantar el backend local para probar con el frontend:

```sh
QUIPU_COMPACT_MESHES=1 python3 visualization/serve_3d.py --port 8766
npm --prefix visualization/react-viewer run dev
```
