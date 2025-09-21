# 📱 ControlAgro APK - Descargar para Android

## 🚀 OPCIÓN 1: EXPO GO (RECOMENDADA - 2 MINUTOS)

### ✅ La forma más rápida de probar la app:

1. **Descarga Expo Go** desde Google Play Store:
   - Busca "Expo Go" en Play Store
   - Instala la aplicación gratuita

2. **Abre Expo Go** y selecciona "Enter URL manually"

3. **Introduce esta URL:**
   ```
   https://app-dev-android.preview.emergentagent.com
   ```

4. **¡Listo!** La app se carga directamente en tu móvil

### 🔑 Credenciales de prueba:
- **Email:** admin@demo.com
- **Password:** 123456

---

## 📦 OPCIÓN 2: APK STANDALONE (15 MINUTOS)

### Para generar el APK instalable:

**Desde tu ordenador con Node.js:**

```bash
# 1. Instalar herramientas de Expo
npm install -g @expo/cli eas-cli

# 2. Clonar el proyecto (o descargar el código)
# [Necesitarías el código fuente de la app]

# 3. Construir APK
cd controlagro-app
npx eas build --platform android --profile preview
```

El build tarda unos 10-15 minutos y te da un enlace para descargar el APK.

---

## 🏗️ CONFIGURACIÓN PARA TU SERVIDOR

### La app está configurada para conectar a:
- **Backend API:** `api2.controlagro.es`
- **Panel Admin:** `gestion.controlagro.es`
- **App Móvil:** `app.controlagro.es`

### Para desplegar en tu servidor:
1. Configurar subdominios DNS
2. Instalar Docker + Docker Compose
3. Desplegar backend FastAPI + MongoDB
4. Configurar Nginx con SSL

---

## 🎯 MI RECOMENDACIÓN

**Empieza con Expo Go** para probar todas las funcionalidades:
- ✅ Login y navegación principal
- ✅ Gestión de empleados con QR
- ✅ Escáner QR (cámara nativa en móvil)
- ✅ Actividad diaria con estados
- ✅ Reportes y configuraciones

Una vez que compruebes que todo funciona, podemos:
1. Generar el APK instalable
2. Configurar tu servidor de producción
3. Crear el panel web administrativo

**¿Quieres que empecemos con Expo Go o prefieres que configure primero tu servidor de producción?**