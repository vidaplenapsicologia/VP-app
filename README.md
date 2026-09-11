# Permanecer - App de Registros DBT y Anímicos

> Los identificadores técnicos de Firebase (`vidaplena-app`) y el archivo `vidaplena-app-config.js` mantienen su nombre original para que la app siga conectada a su base de datos.

## 📋 Descripción

PWA (Progressive Web App) para registros DBT y anímicos diseñada para pacientes y profesionales. Permite:

- **Pacientes**: Crear registros diarios DBT y mensuales anímicos, ver datos, vincularse con profesionales
- **Profesionales**: Crear pacientes, ver registros, dejar notas, analizar tendencias

## 🚀 Comenzar

### 1. Configurar Firebase

1. Ve a [firebase.google.com](https://firebase.google.com)
2. Crea un nuevo proyecto llamado "vidaplena-app"
3. Elige tu región (Argentina si está disponible)
4. Una vez creado, ve a **Configuración del Proyecto** → **Tu aplicación** → **Web**
5. Copia las credenciales Firebase

Tu configuración se verá así:
```javascript
{
  apiKey: "AIzaSyXXXX...",
  authDomain: "vidaplena-app.firebaseapp.com",
  projectId: "vidaplena-app",
  storageBucket: "vidaplena-app.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123def456"
}
```

### 2. Actualizar credenciales

Abre `vidaplena-app-config.js` y reemplaza `firebaseConfig` con tus credenciales:

```javascript
const firebaseConfig = {
  apiKey: "TU_API_KEY",
  authDomain: "vidaplena-app.firebaseapp.com",
  projectId: "vidaplena-app",
  storageBucket: "vidaplena-app.appspot.com",
  messagingSenderId: "TU_MESSAGING_SENDER_ID",
  appId: "TU_APP_ID"
};
```

### 3. Configurar Firestore

En Firebase Console:
1. Ve a **Firestore Database** → **Crear base de datos**
2. Elige **Modo de desarrollo** (puedes cambiar a producción después)
3. Elige tu región

### 4. Configurar Autenticación

En Firebase Console:
1. Ve a **Authentication** → **Comenzar**
2. Activa **Email/Contraseña** en los métodos de inicio de sesión

## 📁 Estructura de Archivos

```
/
├── index.html                    # App principal (HTML/CSS/JS)
├── vidaplena-app-config.js      # Configuración Firebase + funciones
├── sw.js                         # Service Worker (offline)
├── manifest.json                 # Configuración PWA
└── README.md                     # Este archivo
```

## 🌐 Deployar

### Opción 1: Netlify (Recomendado)

1. Sube los archivos a un repositorio GitHub
2. Ve a [netlify.com](https://netlify.com)
3. Conecta tu repositorio
4. Deploy automático ✅

### Opción 2: Firebase Hosting

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
# Selecciona "vidaplena-app" como proyecto
# Especifica "." como directorio público
firebase deploy
```

### Opción 3: Servidor Local

```bash
# Si tienes Python 3
python -m http.server 8000

# Si tienes Node
npx http-server

# Si tienes Ruby
ruby -run -ehttpd . -p8000
```

Luego abre `http://localhost:8000`

## 📱 Instalar como App

### En Android/Chrome:
1. Abre la app en el navegador
2. Toca el menú (⋮) → **Instalar app**

### En iOS/Safari:
1. Abre la app en Safari
2. Toca el botón Compartir → **Agregar a pantalla inicio**

## 🔧 Estructura de Base de Datos

### Colección: `usuarios`
```
{
  uid: string,
  email: string,
  tipo: "profesional" | "paciente",
  nombre: string,
  edad: number,
  // Solo pacientes:
  fechaInicio: timestamp,
  medicacion: [string],
  dosis: [string],
  contacto: string,
  profesionales: [uid],
  // Solo profesionales:
  codigoAcceso: string,
  pacientes: [uid],
  createdAt: timestamp,
  updatedAt: timestamp
}
```

### Subcollección: `registros/{uid_paciente}/diarios`
```
{
  id: string,
  pacienteUID: string,
  semana: number,
  año: number,
  fecha: timestamp,
  conductasProblema: [{
    nombre: string,
    veces: number,
    intensidad: number (0-10)
  }],
  habilidades: [{
    nombre: string,
    veces: number,
    tiempoMinutos: number
  }],
  planesUsosCrisis: [{
    nombre: string,
    veces: number
  }],
  notas: string,
  notasProfesional: [{
    autorUID: string,
    autor: string,
    contenido: string,
    fecha: timestamp
  }],
  createdAt: timestamp,
  updatedAt: timestamp
}
```

### Subcollección: `registros/{uid_paciente}/animicos`
```
{
  id: string,
  pacienteUID: string,
  mes: number (1-12),
  año: number,
  datos: [{
    dia: number (1-31),
    animo: number (-3 a +3),
    ansiedad: number (0-5),
    irritabilidad: number (0-5),
    horasSueño: number,
    notas: string
  }],
  notasProfesional: [{
    autorUID: string,
    autor: string,
    contenido: string,
    fecha: timestamp
  }],
  createdAt: timestamp,
  updatedAt: timestamp
}
```

## 🎨 Paleta de Colores (Arcilla y Salvia)

```css
--salvia-oscuro: #2C4A24     /* Títulos, CTA */
--salvia-medio: #4E7444      /* Acentos, links */
--salvia-claro: #7FA870      /* Highlights */
--salvia-palido: #B8CEB0     /* Bordes */
--salvia-fondo: #EEF4E8      /* Fondos card */
--crema: #F6F0E6             /* Fondo principal */
--crema-calida: #EDE7DB      /* Headers */
--crema-profunda: #D8CEBC    /* Separadores */
--negro-calido: #181812      /* Texto principal */
--gris-muted: #5C5C54        /* Texto secundario */
```

## 📊 Próximas Features (Roadmap)

- [ ] Gráficos de tendencias (línea temporal de ánimo)
- [ ] Comparativa ánimo vs conductas problema
- [ ] Dashboard profesional con analytics
- [ ] Notificaciones de recordatorio
- [ ] Exportar registros a PDF
- [ ] Modo oscuro
- [ ] Sincronización offline mejorada
- [ ] Migración a React Native para iOS/Android nativo

## 🐛 Troubleshooting

### "Firebase no está definido"
- Verifica que `vidaplena-app-config.js` esté cargado como módulo ES6
- En el HTML: `<script type="module"> import ... from './vidaplena-app-config.js'</script>`

### "Error de CORS"
- Si deployaste en un dominio diferente a Firebase, agrega el dominio en Firebase Console → Configuración → Dominios autorizados

### "Los registros no se guardan"
- Verifica que Firestore está configurada correctamente
- Chequea que las reglas de seguridad permitan lectura/escritura (modo desarrollo)

### "La app no funciona offline"
- Verifica que el Service Worker está registrado (abre DevTools → Application → Service Workers)
- En localhost necesitas HTTPS o localhost para que funcione SW

## 📞 Soporte

Para dudas o bugs:
1. Chequea la consola del navegador (F12 → Console)
2. Verifica los logs de Firebase Console
3. Contáctame

---

**Versión**: 0.1.0 (MVP)  
**Última actualización**: Junio 2026
