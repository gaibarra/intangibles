# Intangibles App (Django + DRF + PostgreSQL + Next.js)

## 1) Estructura del repositorio

```bash
intangibles/
├── backend/
│   ├── .env.example
│   ├── manage.py
│   ├── requirements.txt
│   ├── config/
│   │   ├── __init__.py
│   │   ├── asgi.py
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── wsgi.py
│   └── intangibles/
│       ├── __init__.py
│       ├── admin.py
│       ├── apps.py
│       ├── migrations/
│       │   └── __init__.py
│       ├── models.py
│       ├── openai_client.py
│       ├── prompts.py
│       ├── questionnaire.json
│       ├── serializers.py
│       ├── urls.py
│       └── views.py
├── deploy/
│   ├── nginx/
│   │   └── intangibles.conf
│   └── systemd/
│       └── intangibles-backend.service
└── frontend/
    ├── .env.example
    ├── package.json
    ├── tsconfig.json
    ├── next.config.ts
    ├── next-env.d.ts
    ├── postcss.config.mjs
    ├── tailwind.config.ts
    ├── app/
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── page.tsx
    │   ├── (dashboard)/intangibles/page.tsx
    │   └── (forms)/intangibles-questionnaire/page.tsx
    ├── components/
    │   └── IntangiblesDashboard.tsx
    └── lib/
        ├── api.ts
        ├── questionnaire.ts
        └── types.ts
```

## 2) Guía local

### Backend (Django + PostgreSQL)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Editar `.env` con credenciales reales de PostgreSQL y `OPENAI_API_KEY`.

```bash
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver 0.0.0.0:8000
```

### Frontend (Next.js)

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

- Dashboard: `http://localhost:3000/intangibles`
- Cuestionario: `http://localhost:3000/intangibles-questionnaire`

## 3) Guía producción (VPS Ubuntu 22.04)

### Paquetes base

```bash
sudo apt update
sudo apt install -y python3-venv python3-pip postgresql postgresql-contrib nginx nodejs npm
```

### Deploy backend

```bash
sudo mkdir -p /opt/intangibles
sudo chown -R $USER:$USER /opt/intangibles
cp -r backend /opt/intangibles/backend
cd /opt/intangibles/backend
python3 -m venv /opt/intangibles/.venv
source /opt/intangibles/.venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py collectstatic --noinput
python manage.py createsuperuser
```

### Activar systemd Gunicorn

```bash
sudo cp /home/$USER/intangibles/deploy/systemd/intangibles-backend.service /etc/systemd/system/intangibles-backend.service
sudo systemctl daemon-reload
sudo systemctl enable intangibles-backend
sudo systemctl start intangibles-backend
sudo systemctl status intangibles-backend
```

### Deploy frontend

```bash
cp -r frontend /opt/intangibles/frontend
cd /opt/intangibles/frontend
cp .env.example .env.local
npm install
npm run build
npm run start
```

Para producción estable, correr Next.js con systemd/PM2.

### Nginx reverse proxy

```bash
sudo cp /home/$USER/intangibles/deploy/nginx/intangibles.conf /etc/nginx/sites-available/intangibles
sudo ln -s /etc/nginx/sites-available/intangibles /etc/nginx/sites-enabled/intangibles
sudo nginx -t
sudo systemctl restart nginx
```

## 4) Endpoints API

- `POST /api/intangibles/analyze/`
- `GET /api/intangibles/summary/?institution_name=...`

## 4.1) Smoke test en un comando

El script `scripts/smoke_test.sh` ejecuta `analyze` y luego `summary`.

```bash
./scripts/smoke_test.sh "Nombre Institución" /ruta/answers.json v1
```

Variables opcionales:

- `API_BASE_URL` (por defecto `http://127.0.0.1:8000/api`)

También disponible dentro del backend (para demos):

```bash
cd backend
./scripts/smoke_test_backend.sh "Nombre Institución" ./examples/answers_template.json v1
```

## 4.2) Pruebas automáticas backend (muestra)

```bash
cd backend
/home/gaibarra/intangibles/.venv/bin/python manage.py test intangibles.tests.test_api_smoke -v 2
```

Archivo de pruebas: `backend/intangibles/tests/test_api_smoke.py`

## 4.3) Atajos con Makefile

Desde la raíz del repo:

```bash
make api-test
make demo-test INSTITUTION="Nombre Institución" ANSWERS=backend/examples/answers_template.json VERSION=v1
```

## 5) Seguridad mínima (checklist)

- `SECRET_KEY` fuerte y privada.
- `DEBUG=False` en producción.
- `ALLOWED_HOSTS` explícito (dominio/IP real).
- `CORS_ALLOWED_ORIGINS` y `CSRF_TRUSTED_ORIGINS` limitados a dominios reales.
- `OPENAI_API_KEY` solo por variable de entorno.
- `INTANGIBLES_REQUIRE_AUTH=True` para exigir `IsAuthenticated` en endpoints DRF.
- Sugerencia rate limiting: usar Nginx `limit_req` o DRF throttling por IP/usuario.

## 6) Nota de autenticación

Por defecto el proyecto usa DRF auth estándar (Session + Basic) y está preparado para exigir `IsAuthenticated` activando `INTANGIBLES_REQUIRE_AUTH=True`.

Si deseas JWT, puedes añadir `djangorestframework-simplejwt` sin cambiar los endpoints de negocio.
# intangibles
