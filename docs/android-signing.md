# Cómo crear la firma de la aplicación Android

Guía paso a paso para crear la llave con la que se firman los APK de QA y de producción, y guardarla
en GitHub. La usa la persona del equipo responsable de la llave (MPC-637).

## Qué es la firma

Android solo instala una actualización si está firmada con **la misma llave** que la versión ya
instalada. Por eso la llave se crea **una sola vez** y sirve para QA y para producción.

No tiene relación con Expo Go. Expo Go es una aplicación para probar durante el desarrollo y la firma
Expo; el APK del equipo se firma con la llave del equipo.

| Se obtiene | Para qué |
| --- | --- |
| Un archivo `mentorapredict-release.jks` | Contiene la llave |
| Una contraseña, elegida por ti | Abre el archivo |
| Un alias: `mentorapredict` | Nombre de la llave dentro del archivo |

## Antes de empezar

- Necesitas `keytool`, que viene con el JDK. Compruébalo con `keytool -help`.
- Si PowerShell no lo reconoce, usa la ruta completa, por ejemplo
  `& "C:\Program Files\Java\jdk-21\bin\keytool.exe"` en lugar de `keytool`.
- Elige la contraseña y guárdala en un gestor de contraseñas **antes** de crear la llave:
  - mínimo 6 caracteres (se recomiendan 16 o más);
  - letras, números y símbolos, sin tildes ni `ñ`.

## Paso 1. Crear la llave

En PowerShell, desde cualquier carpeta:

```powershell
keytool -genkeypair -v -keystore "$HOME\mentorapredict-release.jks" -alias mentorapredict -keyalg RSA -keysize 2048 -validity 10000
```

El archivo queda en tu carpeta de usuario, fuera del repositorio. `-validity 10000` son los días de
validez, unos 27 años.

### Preguntas y respuestas

`keytool` pregunta en inglés. Al escribir la contraseña no se ve nada en la pantalla: es normal.

| Pregunta | Qué significa | Qué responder |
| --- | --- | --- |
| `Enter keystore password:` | Contraseña nueva | La que guardaste en el gestor |
| `Re-enter new password:` | Repetirla | La misma |
| `What is your first and last name?` | Nombre del firmante | `MentoraPredict` |
| `What is the name of your organizational unit?` | Área o equipo | `Desarrollo` |
| `What is the name of your organization?` | Organización | `MentoraPredict` |
| `What is the name of your City or Locality?` | Ciudad | La ciudad del equipo, por ejemplo `Quito` |
| `What is the name of your State or Province?` | Provincia | La provincia, por ejemplo `Pichincha` |
| `What is the two-letter country code for this unit?` | Código del país, dos letras | `EC` |
| `Is CN=..., C=EC correct?` | Confirmación | `yes` |

Los datos del nombre, la organización y la ubicación:

- solo identifican al firmante; nadie los verifica y no cambian cómo funciona la aplicación;
- **son visibles** para cualquiera que revise el APK: no pongas direcciones, teléfonos ni datos
  personales.

La llave usa el formato PKCS12, así que **la contraseña de la llave es la misma que la del archivo** y
no se pregunta por separado.

### Alternativa sin preguntas

Los mismos datos en el comando; solo pide la contraseña:

```powershell
keytool -genkeypair -v -keystore "$HOME\mentorapredict-release.jks" -alias mentorapredict -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=MentoraPredict, OU=Desarrollo, O=MentoraPredict, L=Quito, ST=Pichincha, C=EC"
```

## Paso 2. Comprobar la llave

```powershell
keytool -list -v -keystore "$HOME\mentorapredict-release.jks"
```

Pide la contraseña. Debe mostrar `Alias name: mentorapredict` y `Entry type: PrivateKeyEntry`.

## Paso 3. Copiar el archivo como texto

GitHub guarda texto, no archivos. Este comando convierte la llave a base64 y la deja en el
portapapeles, sin mostrar nada:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\mentorapredict-release.jks")) | Set-Clipboard
```

## Paso 4. Guardar los secretos en GitHub

En el repositorio: **Settings → Environments → `MOVIL-QA` → Environment secrets → Add environment
secret**. Crea los cuatro, con el nombre exacto:

| Name | Secret |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Pegar con `Ctrl+V` lo copiado en el paso 3 (hazlo primero) |
| `ANDROID_KEYSTORE_PASSWORD` | La contraseña |
| `ANDROID_KEY_ALIAS` | `mentorapredict` |
| `ANDROID_KEY_PASSWORD` | La misma contraseña |

Después repite los pasos 3 y 4 en `MOVIL-PROD`, con la misma llave. **No crees otra.**

`MOVIL-QA` solo debe permitir la rama `qa`, y `MOVIL-PROD` solo `main`
(*Deployment branches and tags*).

## Paso 5. Respaldar

- Guarda el archivo y la contraseña en el gestor de contraseñas, y una segunda copia en otro lugar.
- Los secretos de GitHub **no se pueden volver a leer**: no sirven como respaldo.
- Nunca subas el archivo, el texto en base64 ni la contraseña al repositorio, que es público. Tampoco
  los envíes por chat o correo.
- Copia otra cosa al portapapeles al terminar, para no dejar la llave ahí.

## Paso 6. Comprobar la firma

Los secretos se usan cuando un cambio de la aplicación móvil se integra en `qa` (flujo
**CD**, trabajo «3 · Móvil / APK firmado»). Una ejecución manual crea un APK de prueba con la llave de
depuración y **no** comprueba los secretos.

## Si algo sale mal

| Problema | Qué hacer |
| --- | --- |
| Olvidaste la contraseña o perdiste el archivo | No se puede recuperar. Si nadie instaló todavía un APK firmado, crea otra llave y reemplaza los secretos. Si ya se instaló, además hay que desinstalar e instalar de nuevo en cada teléfono |
| La llave se filtró | Crea una nueva, reemplaza los secretos en los dos ambientes y reinstala |
| `keytool` dice que el alias ya existe | La llave ya está creada: compruébala con el paso 2 |
| `Keystore password is too short` | Usa al menos 6 caracteres |

## Referencias

- [Firma de aplicaciones Android](https://developer.android.com/studio/publish/app-signing)
- [Distribución del APK](../mobile/README.md#distribution)
