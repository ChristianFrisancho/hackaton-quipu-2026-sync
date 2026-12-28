# Despliegue 100% AWS (AWS Amplify + AWS Lambda Container Image + Amazon ECR)

Este repositorio está listo para desplegar el **Visor 3D en React** —conectado al motor completo de similitud explicable de Huánuco de **Juan Aquino Espinoza** (`analysis/quipu/`, método `quipu-nivel1-s2-explicable-v1`: ranking de 586 quipus con 15 variables + pesos ajustables + evidencia cuerda a cuerda y bloques `B01–B12`, y 5,086 grupos en `dataset/processed/group-patterns.json`)— **100% dentro de AWS** sin servidores fijos que cobrar cuando no hay tráfico.

- **Demo en vivo (AWS Amplify + AWS Lambda):** `https://main.d2cqf1ir62zffl.amplifyapp.com/`
  - Candidato #1 (`QU0150 / KH0154`): `https://main.d2cqf1ir62zffl.amplifyapp.com/#/QU0150_KH0154`
  - Ranking explicable de Huánuco (15 variables + pesos en vivo): `https://main.d2cqf1ir62zffl.amplifyapp.com/#/huanuco`

## Arquitectura 100% AWS (serverless)

1. **Frontend React (`visualization/react-viewer/`):** compila con Vite en ~3 segundos a un paquete estático liviano servido por **AWS Amplify** (con [`amplify.yml`](../amplify.yml) o deploy directo vía AWS CLI).
2. **Backend 3D + API Explicable ([`Dockerfile.lambda`](../Dockerfile.lambda) + [`visualization/serve_3d.py`](../visualization/serve_3d.py)):** corre en **AWS Lambda (Container Image)** con **AWS Lambda Web Adapter (`1.1.0`)** y **Function URL en modo `RESPONSE_STREAM`** (soporta mallas `.glb` de hasta 200 MB).
   - Endpoints expuestos: `/healthz`, `/api/catalog.json`, `/api/huanuco-ranking.json`, `/api/huanuco.json`, `/api/QU*_*.json`, `/QU*.glb`, `/huanuco*.glb`.
   - Costo en reposo: **\$0** (entra en el Free Tier de AWS Lambda: 1 millón de peticiones/mes).

---

## Paso 1: Construir y subir la imagen a Amazon ECR

> **Importante (Docker Desktop 29+):** usa `--platform linux/amd64 --provenance=false --sbom=false` para que AWS Lambda acepte el manifiesto OCI de la imagen.

```sh
REGION="us-east-1"
ACCOUNT="$(aws sts get-caller-identity --query Account --output text)"
REPO_URI="${ACCOUNT}.dkr.ecr.${REGION}.amazonaws.com/quipu-3d-api"

aws ecr describe-repositories --repository-names quipu-3d-api --region "$REGION" >/dev/null 2>&1 || \
  aws ecr create-repository --repository-name quipu-3d-api --region "$REGION"

aws ecr get-login-password --region "$REGION" | \
  docker login --username AWS --password-stdin "${ACCOUNT}.dkr.ecr.${REGION}.amazonaws.com"

docker build --platform linux/amd64 --provenance=false --sbom=false -f Dockerfile.lambda -t quipu-3d-lambda .
docker tag quipu-3d-lambda:latest "${REPO_URI}:lambda"
docker push "${REPO_URI}:lambda"
```

---

## Paso 2: Crear o actualizar la función de AWS Lambda (`RESPONSE_STREAM`)

### Primera vez (crear rol IAM, función Lambda y Function URL pública)

```sh
aws iam create-role \
  --role-name QuipuLambdaRole \
  --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
aws iam attach-role-policy \
  --role-name QuipuLambdaRole \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole

aws lambda create-function \
  --region "$REGION" \
  --function-name quipu-3d-api \
  --package-type Image \
  --code "ImageUri=${REPO_URI}:lambda" \
  --role "arn:aws:iam::${ACCOUNT}:role/QuipuLambdaRole" \
  --architectures x86_64 \
  --memory-size 2048 \
  --timeout 60

aws lambda wait function-active-v2 --region "$REGION" --function-name quipu-3d-api

API_BASE="$(aws lambda create-function-url-config \
  --region "$REGION" \
  --function-name quipu-3d-api \
  --auth-type NONE \
  --invoke-mode RESPONSE_STREAM \
  --query FunctionUrl --output text | sed 's:/*$::')"

# Desde octubre de 2025 AWS exige ambos permisos para Function URLs con auth-type NONE:
aws lambda add-permission --region "$REGION" --function-name quipu-3d-api \
  --statement-id UrlPolicyInvokeURL --action lambda:InvokeFunctionUrl --principal "*" --function-url-auth-type NONE
aws lambda add-permission --region "$REGION" --function-name quipu-3d-api \
  --statement-id UrlPolicyInvokeFunction --action lambda:InvokeFunction --principal "*" --invoked-via-function-url

curl -s "${API_BASE}/healthz"
# {"status": "ok", "records": 588}
```

### Actualizaciones posteriores (solo refrescar la imagen)

```sh
aws lambda update-function-code --region "$REGION" --function-name quipu-3d-api --image-uri "${REPO_URI}:lambda"
aws lambda wait function-updated-v2 --region "$REGION" --function-name quipu-3d-api
```

---

## Paso 3: Desplegar el Frontend React en AWS Amplify

### Opción A — Consola de AWS Amplify conectada a GitHub

1. En **AWS Amplify → Create new app → GitHub**, selecciona `gabrielromerod/hackaton-quipu-2026` (rama `main`).
2. Amplify detectará automáticamente [`amplify.yml`](../amplify.yml) (instala dependencias, corre todos los tests de React + timeline y compila `visualization/react-viewer/dist`).
3. En **Environment variables**, define:
   - `VITE_API_BASE` = `https://<tu-url>.lambda-url.us-east-1.on.aws` *(sin `/` al final)*
4. Haz clic en **Save and deploy**.

### Opción B — Deploy directo por AWS CLI (sin webhook de GitHub)

Compila con `VITE_API_BASE=<API_BASE>` (`npm --prefix visualization/react-viewer run build`), empaqueta `visualization/react-viewer/dist/` en un `.zip` con separadores `/` (en Windows PowerShell usa `System.IO.Compression.ZipFile`, no `Compress-Archive`) y súbelo con `aws amplify create-deployment` → `PUT` al `zipUploadUrl` → `aws amplify start-deployment`.

---

## Paso 4: Verificación tras el despliegue

1. **Apertura por defecto (`/`):** abre directamente el candidato #1 de Juan (**`QU0150 / KH0154`**, 35 cuerdas, badge `Huánuco #1 · Ranking`) con el panel *Data → Record* mostrando su resumen Nivel 1.
2. **Ranking explicable de Huánuco (`/#/huanuco`):**
   - Muestra los 500 registros evaluables (586 catalogados) ordenados por `S_f` (`#1 QU0150 / KH0154`, `S_f = 0.650`).
   - Permite filtrar por puertas `C1–C4`, cambiar entre los 6 presets de sensibilidad o ajustar los 15 pesos en vivo, inspeccionar la comparación 3D lado a lado y revisar la evidencia cuerda a cuerda (`s_align`) y los 12 bloques (`B01–B12`).
   - Botón superior permite alternar al comparador grupo a grupo (`G1–G7`).
3. **Similitud explicable entre grupos (`Similar quipus → Overall`):** selecciona cualquier grupo y verifica los chips de Juan (`Order`, `Pairs`, `Round`, `Scale`, `Rel. color`, `Huánuco #N`).

---

## Verificación local idéntica a Amplify

```sh
npm --prefix visualization/react-viewer ci --no-audit --no-fund
npm --prefix visualization/react-viewer test
node --test "visualization/tests/*.test.js"
npm --prefix visualization/react-viewer run build
```

Y para probar el visor completo en local:

```sh
QUIPU_COMPACT_MESHES=1 python3 visualization/serve_3d.py --port 8766
npm --prefix visualization/react-viewer run dev
```
