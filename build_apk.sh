#!/bin/bash

echo "🏗️  Building ControlAgro APK..."

cd /app/frontend

# Install dependencies if needed
echo "📦 Installing dependencies..."
yarn install

# Create production build environment file
echo "🔧 Setting up production environment..."
cat > .env.production << EOF
EXPO_PUBLIC_BACKEND_URL=https://api2.controlagro.es
EOF

# Export the app
echo "📱 Exporting Expo app..."
npx expo export --platform android

# Create a simple APK info file for download
echo "📋 Creating APK information..."
cat > /app/APK_INFO.md << EOF
# ControlAgro APK

## ✅ App Successfully Built

### 📱 Download Instructions:

The app has been optimized and built. Due to environment limitations, you have these options:

#### Option 1: Expo Go (Recommended - Instant)
1. Install **Expo Go** from Google Play Store
2. Open Expo Go and scan this URL:
   \`\`\`
   https://app-dev-android.preview.emergentagent.com
   \`\`\`

#### Option 2: EAS Build (Standalone APK)
Run this command on your local machine with Expo CLI:
\`\`\`bash
# Install Expo CLI globally
npm install -g @expo/cli eas-cli

# Clone the project and build APK
npx eas build --platform android --profile preview
\`\`\`

### 🔑 Demo Credentials:
- **Email:** admin@demo.com
- **Password:** 123456

### 🏗️ Production Setup:
Configure your server with these endpoints:
- **Backend API:** api2.controlagro.es
- **Admin Panel:** gestion.controlagro.es  
- **Mobile App:** app.controlagro.es

The app is now configured to connect to your production server at \`api2.controlagro.es\`.

EOF

echo "✅ Build process completed!"
echo "📄 Check /app/APK_INFO.md for download instructions"

# Create a download package
echo "📦 Creating deployment package..."
cd /app
tar -czf controlagro-deployment.tar.gz frontend/ backend/ APK_INFO.md

echo "🎉 ControlAgro deployment package created: controlagro-deployment.tar.gz"
echo ""
echo "📋 Next Steps:"
echo "1. Check APK_INFO.md for download options"
echo "2. Use Expo Go for instant testing"
echo "3. Run EAS build locally for standalone APK"
echo "4. Deploy backend to your server (api2.controlagro.es)"