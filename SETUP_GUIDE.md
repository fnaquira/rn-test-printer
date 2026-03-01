# BluetoothPrinterApp — Guía de Setup

## 1. Requisitos de Entorno

### Node.js 22.x
```bash
node -v   # Debe mostrar v22.x
# Tu versión actual: v24.14.0 — funciona, pero la spec pide 22.x
# Si necesitas 22.x exacto: nvm install 22 && nvm use 22
```

### JDK 17 (REQUERIDO para React Native 0.84)
```bash
java -version   # Debe mostrar openjdk 17.x
# Tu versión actual: JDK 20 — React Native 0.84 requiere JDK 17
```

**Instalar JDK 17 en Windows:**
```bash
# Opción 1: Descargar de https://adoptium.net/temurin/releases/?version=17
# Opción 2: Con winget
winget install EclipseAdoptium.Temurin.17.JDK
# Opción 3: Con Chocolatey
choco install temurin17
```

### Variables de Entorno (Windows)
Agregar a las Variables de Entorno del sistema:

```
JAVA_HOME = C:\Program Files\Eclipse Adoptium\jdk-17.x.x-hotspot
ANDROID_HOME = C:\Users\favio\AppData\Local\Android\Sdk
```

Agregar al PATH:
```
%ANDROID_HOME%\platform-tools
%ANDROID_HOME%\cmdline-tools\latest\bin
%ANDROID_HOME%\emulator
%JAVA_HOME%\bin
```

**En PowerShell (sesión actual):**
```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-17.0.x-hotspot"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:PATH += ";$env:ANDROID_HOME\platform-tools;$env:JAVA_HOME\bin"
```

**En Git Bash (sesión actual):**
```bash
export JAVA_HOME="/c/Program Files/Eclipse Adoptium/jdk-17.0.x-hotspot"
export ANDROID_HOME="$LOCALAPPDATA/Android/Sdk"
export PATH="$ANDROID_HOME/platform-tools:$JAVA_HOME/bin:$PATH"
```

### Android Studio — Componentes requeridos
- SDK Platform API 35 y 36 ✅ (ya instalados)
- Android SDK Platform-Tools ✅
- Android SDK Command-line Tools ✅
- Android SDK Build-Tools (35.0.0+)

### Verificación completa
```bash
node -v          # v22.x
java -version    # openjdk 17.x
echo $ANDROID_HOME   # debe apuntar al SDK
adb --version    # debe responder
npx react-native doctor   # diagnóstico completo
```

## 2. Inicialización del Proyecto
```bash
npx @react-native-community/cli init BluetoothPrinterApp --version 0.84.0
cd BluetoothPrinterApp
npm install @ccdilan/react-native-bluetooth-escpos-printer
```

## 5. Ejecución y Debug

### Compilar y ejecutar
```bash
# Terminal 1: Metro bundler
npx react-native start

# Terminal 2: Build Android
npx react-native run-android
```

### Debug con Logcat
```bash
adb logcat | grep ReactNative
adb logcat *:E | grep -i bluetooth
```

### Herramientas de Debug
- **Fast Refresh**: Activado por defecto. Cambios en JS se reflejan al instante.
- **React DevTools**: `npx react-devtools` en terminal separada.
- **Flipper**: Descarga de https://fbflipper.com/ para inspeccionar network, layout, logs.
- **Logcat en Android Studio**: View → Tool Windows → Logcat. Filtra por `ReactNative`.
- **Chrome DevTools**: Shake device → "Debug with Chrome" → chrome://inspect.

### Troubleshooting común
- **"SDK location not found"**: Crear `android/local.properties` con `sdk.dir=C:\\Users\\favio\\AppData\\Local\\Android\\Sdk`
- **JDK incorrecto**: Verificar `java -version` muestra 17, no 20.
- **Bluetooth no funciona en emulador**: Usar dispositivo físico. Bluetooth no está disponible en emuladores.
- **Permisos denegados**: En Android 12+, los permisos Bluetooth se piden en runtime (ya implementado en App.tsx).
