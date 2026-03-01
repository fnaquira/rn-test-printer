# Parches y Configuración — React Native + Bluetooth ESC/POS

Referencia de todos los parches aplicados para hacer funcionar
`@ccdilan/react-native-bluetooth-escpos-printer@0.2.0` con React Native 0.84.0,
Gradle moderno y Android SDK 36.

---

## 1. JDK — Gradle no encuentra JVM compatible

**Error:**
```
Gradle requires JVM 17 or later to run. Your build is currently configured to use JVM 8.
```

**Causa:** Gradle toma el primer `java` del PATH del sistema. Si tienes múltiples JDKs
(ej. JDK 8, 17, 20), puede agarrar el incorrecto.

**Solución:** Forzar el JDK en `android/gradle.properties`:
```properties
# Apuntar Gradle al JDK correcto (17 o superior)
org.gradle.java.home=C:\\Program Files\\OpenJDK\\jdk-20.0.2
```

**Versiones compatibles:** JDK 17, 20, 21. React Native 0.84 recomienda JDK 17 pero
funciona con 20+.

**Alternativa por variable de entorno (bash):**
```bash
export JAVA_HOME="/c/Program Files/OpenJDK/jdk-20.0.2"
```

---

## 2. Android SDK no encontrado

**Error:**
```
SDK location not found. Define a valid SDK location with an ANDROID_HOME
environment variable or by setting the sdk.dir path in local.properties.
```

**Solución:** Crear `android/local.properties`:
```properties
sdk.dir=C:\\Users\\TU_USUARIO\\AppData\\Local\\Android\\Sdk
```

**Nota:** Este archivo NO se commitea (está en `.gitignore`). Cada desarrollador
crea el suyo con su ruta local.

---

## 3. jcenter() eliminado en Gradle moderno

**Error:**
```
Could not find method jcenter() for arguments [...] on repository container
```

**Causa:** `jcenter()` fue descontinuado (Bintray cerró en febrero 2021).
Gradle 8+ lo eliminó completamente. La librería `@ccdilan/react-native-bluetooth-escpos-printer`
lo usa en su `android/build.gradle`.

**Solución con patch-package:**

```bash
npm install patch-package --save-dev
```

Editar `node_modules/@ccdilan/react-native-bluetooth-escpos-printer/android/build.gradle`:

**Antes (original de la librería):**
```groovy
buildscript {
    repositories {
        jcenter { url "https://jcenter.bintray.com/" }
        maven {url "https://repo.spring.io/plugins-release/"}
        mavenCentral()
        maven {
            url "$rootDir/../node_modules/react-native/android"
        }
        maven {
            url 'https://maven.google.com'
        }
    }
    dependencies {
        classpath 'com.android.tools.build:gradle:3.1.4'
    }
}

apply plugin: 'com.android.library'

android {
    compileSdkVersion 30
    buildToolsVersion "28.0.3"

    defaultConfig {
        minSdkVersion 16
        targetSdkVersion 30
    }
}

repositories {
    google()
    jcenter { url "https://jcenter.bintray.com/" }
    maven {url "https://repo.spring.io/plugins-release/"}
    mavenCentral()
    maven {
        url "$rootDir/../node_modules/react-native/android"
    }
    maven {
        url 'https://maven.google.com'
    }
}
```

**Después (parcheado):**
```groovy
buildscript {
    repositories {
        google()
        mavenCentral()
    }
}

apply plugin: 'com.android.library'

android {
    compileSdkVersion 36
    buildToolsVersion "36.0.0"

    defaultConfig {
        minSdkVersion 24
        targetSdkVersion 36
    }
}

repositories {
    google()
    mavenCentral()
}
```

**Cambios clave:**
| Qué se cambió | Por qué |
|---|---|
| `jcenter { url ... }` → eliminado | Bintray/jcenter cerró, ya no resuelve dependencias |
| `maven { url "spring.io/..." }` → eliminado | No es necesario, las deps están en mavenCentral |
| `maven { url "react-native/android" }` → eliminado | RN 0.84 publica en mavenCentral, no necesita repo local |
| `maven { url "maven.google.com" }` → `google()` | `google()` es el shorthand oficial |
| `classpath gradle:3.1.4` → eliminado | El plugin gradle lo gestiona el proyecto raíz, no la librería |
| `compileSdkVersion 30` → `36` | Alinear con el SDK del proyecto host |
| `buildToolsVersion "28.0.3"` → `"36.0.0"` | Alinear con build-tools instalados |
| `minSdkVersion 16` → `24` | RN 0.84 requiere mínimo API 24 |
| `targetSdkVersion 30` → `36` | Google Play requiere target 33+ (usamos 36) |

**Generar el patch persistente:**
```bash
npx patch-package @ccdilan/react-native-bluetooth-escpos-printer
```

Esto crea `patches/@ccdilan+react-native-bluetooth-escpos-printer+0.2.0.patch`.

**Aplicar automáticamente en cada `npm install`** — agregar en `package.json`:
```json
"scripts": {
  "postinstall": "npx patch-package"
}
```

---

## 4. Permisos Bluetooth en AndroidManifest.xml

**Contexto:** Android 12 (API 31) cambió el modelo de permisos Bluetooth.
Ya no se usa `ACCESS_FINE_LOCATION` para BT, sino permisos específicos.

**Permisos necesarios en `android/app/src/main/AndroidManifest.xml`:**
```xml
<!-- Legacy (API < 31) -->
<uses-permission android:name="android.permission.BLUETOOTH"
    android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN"
    android:maxSdkVersion="30" />

<!-- API 31+ -->
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN"
    android:usesPermissionFlags="neverForLocation" />

<!-- Ubicación para scan BT en API < 31 -->
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
```

**En runtime (TypeScript):**
```typescript
if (Platform.Version >= 31) {
  await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  ]);
} else {
  await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  );
}
```

---

## 5. Sonatype Snapshots hace timeout — dependencias no resuelven

**Error:**
```
Could not resolve com.facebook.react:react-android:0.84.0.
> Repository maven is disabled due to earlier error below:
  > Could not GET 'https://central.sonatype.com/repository/maven-snapshots/...'
  > Connect to central.sonatype.com:443 [...] failed: Read timed out
```

**Causa:** El plugin `com.facebook.react.rootproject` de React Native agrega
automáticamente `https://central.sonatype.com/repository/maven-snapshots/` como
repositorio Maven (para usuarios de nightlies). Si ese servidor hace timeout en tu
red, Gradle falla al resolver **todas** las dependencias de React Native, incluso
las que están en Maven Central.

Esto ocurre en el archivo del plugin de RN:
`node_modules/@react-native/gradle-plugin/.../DependencyUtils.kt` línea 71:
```kotlin
mavenRepoFromUrl("https://central.sonatype.com/repository/maven-snapshots/")
```

**Solución:** Agregar en `android/build.gradle` (después del `apply plugin`):
```groovy
apply plugin: "com.facebook.react.rootproject"

// Desactivar el repo de snapshots de Sonatype que hace timeout
// El plugin de RN lo agrega automáticamente para nightlies, pero no es necesario
// en builds con versiones estables (0.84.0)
allprojects {
    repositories.configureEach { repo ->
        if (repo instanceof MavenArtifactRepository &&
            repo.url.toString().contains("central.sonatype.com/repository/maven-snapshots")) {
            // Restringir a un grupo inexistente para que nunca intente resolver desde ahí
            repo.content { it.includeGroup("___disabled___") }
        }
    }
}
```

**Por qué funciona:** `includeGroup("___disabled___")` le dice a Gradle que ese
repositorio solo contiene el grupo `___disabled___` (que no existe). Gradle nunca
intentará resolver paquetes reales desde ahí, eliminando el timeout.

**No es un patch-package** porque no se modifica `node_modules`. Es una configuración
a nivel de proyecto en `android/build.gradle`.

**Cómo diagnosticar:** Verificar conectividad a los repos Maven:
```bash
# Maven Central (debe responder 200 rápido)
curl -s -o /dev/null -w "%{http_code} %{time_total}s" \
  "https://repo1.maven.org/maven2/com/facebook/react/react-android/0.84.0/react-android-0.84.0.pom"

# Sonatype Snapshots (si hace timeout, este es el problema)
curl -s -o /dev/null -w "%{http_code} %{time_total}s" --connect-timeout 10 \
  "https://central.sonatype.com/repository/maven-snapshots/"
```

---

## Resumen rápido de archivos modificados

| Archivo | Cambio |
|---|---|
| `android/gradle.properties` | `org.gradle.java.home` → JDK 17/20 |
| `android/local.properties` | `sdk.dir` → ruta al Android SDK |
| `node_modules/.../build.gradle` | Reemplazar jcenter, actualizar SDK versions |
| `patches/@ccdilan+...+0.2.0.patch` | Patch persistente del build.gradle |
| `package.json` | `postinstall: "npx patch-package"` |
| `android/build.gradle` | Desactivar repo Sonatype snapshots (timeout) |
| `android/app/src/main/AndroidManifest.xml` | Permisos Bluetooth legacy + API 31+ |

---

## Aplicable a otras librerías con el mismo problema

Cualquier librería RN nativa que use `jcenter()` fallará igual en Gradle 8+.
El proceso es siempre:

1. Abrir `node_modules/<libreria>/android/build.gradle`
2. Reemplazar `jcenter()` por `mavenCentral()` + `google()`
3. Remover `classpath` de gradle plugin (ya lo maneja el proyecto raíz)
4. Actualizar `compileSdkVersion` / `targetSdkVersion` para alinear con tu proyecto
5. `npx patch-package <libreria>`
