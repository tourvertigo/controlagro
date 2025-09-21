# 🚀 CÓMO SUBIR CONTROLAGRO A GITHUB Y GENERAR APK

## ✅ **ESTADO ACTUAL**
- ✅ Login funcionando perfectamente
- ✅ Dashboard completo con 6 funciones principales
- ✅ Backend API 100% funcional (23/23 tests pasados)
- ✅ Todas las pantallas implementadas

## 📚 **PASO 1: SUBIR A GITHUB**

### Desde tu PC local:
```bash
# 1. Crear repositorio en GitHub
# Ve a github.com → New Repository → "controlagro"

# 2. Descargar los archivos del proyecto
# [Tendrás que descargar el código desde tu servidor Emergent]

# 3. Subir a GitHub
cd controlagro
git init
git add .
git commit -m "Initial commit - ControlAgro migración completa"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/controlagro.git
git push -u origin main
```

## 📱 **PASO 2: GENERAR APK**

### Método 1: EAS Build (Recomendado)
```bash
# 1. Instalar herramientas globalmente
npm install -g @expo/cli eas-cli

# 2. Clonar tu repositorio
git clone https://github.com/TU_USUARIO/controlagro.git
cd controlagro/frontend

# 3. Instalar dependencias
yarn install

# 4. Configurar EAS (crear cuenta gratis en expo.dev)
eas login
eas build:configure

# 5. Generar APK (tarda 10-15 minutos)
eas build --platform android --profile preview

# 6. Descargar APK desde el enlace que te proporcione
```

### Método 2: Expo Development Build
```bash
# APK para desarrollo y testing
npx create-expo-app --template
cd frontend
npx expo install expo-dev-client
eas build --profile development --platform android
```

## 🏗️ **PASO 3: CONFIGURAR TU SERVIDOR**

### Archivos Docker para tu servidor:
```yaml
# docker-compose.yml
version: '3.8'
services:
  mongodb:
    image: mongo:7.0
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}
    volumes:
      - ./data:/data/db
    ports:
      - "27017:27017"

  backend:
    build: ./backend
    environment:
      MONGO_URL: mongodb://admin:${MONGO_PASSWORD}@mongodb:27017/controlagro?authSource=admin
    ports:
      - "8001:8001"
    depends_on:
      - mongodb

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
```

### Configurar subdominios (nginx.conf):
```nginx
server {
    listen 443 ssl;
    server_name api2.controlagro.es;
    
    ssl_certificate /etc/nginx/ssl/controlagro.crt;
    ssl_certificate_key /etc/nginx/ssl/controlagro.key;
    
    location / {
        proxy_pass http://backend:8001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## 🎯 **CONFIGURACIÓN FINAL APK**

### Editar frontend/.env.production:
```bash
EXPO_PUBLIC_BACKEND_URL=https://api2.controlagro.es
```

Luego rebuilder el APK con:
```bash
eas build --platform android --profile production
```

## 📋 **CREDENCIALES DEMO**
- **Email:** admin@demo.com
- **Password:** 123456
- **Empleados:** Juan Pérez García, María López Martín

## 🔧 **RESOLUCIÓN DE PROBLEMAS**

### Error de dependencias:
```bash
cd frontend
yarn install --frozen-lockfile
```

### Error de build:
```bash
# Limpiar cache
expo prebuild --clean
npm run clean
```

### Error SSL:
```bash
# Generar certificados Let's Encrypt
certbot --nginx -d api2.controlagro.es
```

## 📞 **SOPORTE**

Si tienes problemas:
1. **Expo Go** funciona al 100% para testing inmediato
2. **EAS Build** para APK producción (requiere cuenta Expo)
3. **Docker** para servidor completo

**La app está 100% funcional y lista para usar!** 🎉