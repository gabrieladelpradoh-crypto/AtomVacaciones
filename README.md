# Vacaciones del equipo – POD de Educación y Retail

Calendario de vacaciones del equipo (Atom), desplegado en Vercel: https://atom-vacaciones.vercel.app

## Cómo funciona
- `index.html`: la página.
- `api/`: funciones de Vercel que guardan solicitudes y aprobaciones en Vercel Blob (privado).
  - `GET /api/state` – solicitudes y decisiones.
  - `POST /api/requests` – nueva solicitud. `DELETE /api/requests?id=` – cancelar.
  - `POST /api/decide` – aprobar / rechazar (solo con la clave de aprobador).

## Variables de entorno (en Vercel, nunca en el repositorio)
- `BLOB_READ_WRITE_TOKEN`: la crea Vercel al conectar el Blob store.
- `APPROVER_KEY`: clave del enlace de aprobador (`?aprobador=CLAVE`).
- `TEAM_KEY` (opcional): si existe, la página pide el enlace del equipo (`?equipo=CLAVE`).
- `SEED_JSON` (opcional): solicitudes iniciales; se importan una sola vez.
- `RESEND_API_KEY`, `MAIL_FROM`, `CSM_EMAILS` (opcionales): correo a cada CSM cuando su solicitud se aprueba o se rechaza. `CSM_EMAILS` es un JSON como `{"Dulce":"dulce@..."}`. Sin estas variables no se envía nada.

- `FRAPPE_URL`, `FRAPPE_API_KEY`, `FRAPPE_API_SECRET` (opcionales): si existen, cada solicitud de CSM crea su Leave Application en Frappe HR y la decisión de Cris la aprueba o rechaza ahí. `FRAPPE_LEAVE_TYPE` (por defecto "Tiempo off") y `FRAPPE_APPROVER` (correo de Cris).
