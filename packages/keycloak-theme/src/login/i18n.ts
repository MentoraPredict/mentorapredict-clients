import { i18nBuilder } from 'keycloakify/login'
import type { ThemeName } from '../kc.gen'

// Keycloak ships Spanish messages that mix "tú" and "usted". These replace the ones the realm
// can show before a person is signed in, so the platform speaks to everyone in "usted".
// The errors for a wrong user or password stay generic on purpose: they must not tell whether
// the account exists.
export const { useI18n, ofTypeI18n } = i18nBuilder
  .withThemeName<ThemeName>()
  // The argument must be a literal: Keycloakify reads it while it builds the theme.
  .withCustomTranslations({
    es: {
      loginAccountTitle: 'Acceder a su cuenta',
      loginTitle: 'Acceder a {0}',
      usernameOrEmail: 'Usuario o correo electrónico',
      username: 'Usuario',
      email: 'Correo electrónico',
      password: 'Contraseña',
      passwordNew: 'Nueva contraseña',
      passwordConfirm: 'Confirme la contraseña',
      rememberMe: 'Mantener la sesión iniciada',
      doLogIn: 'Iniciar sesión',
      doForgotPassword: '¿Olvidó su contraseña?',
      doSubmit: 'Enviar',
      doCancel: 'Cancelar',
      doContinue: 'Continuar',
      doLogout: 'Cerrar sesión',
      doBack: 'Atrás',
      doClickHere: 'Haga clic aquí',
      'identity-provider-login-label': 'O ingrese con',
      showPassword: 'Mostrar contraseña',
      hidePassword: 'Ocultar contraseña',
      requiredFields: 'Campos obligatorios',

      // Wrong credentials, locked or disabled accounts: one message, never the reason.
      invalidUserMessage: 'El usuario o la contraseña no son correctos.',
      invalidPasswordMessage: 'El usuario o la contraseña no son correctos.',
      invalidUsernameMessage: 'El usuario o la contraseña no son correctos.',
      accountDisabledMessage: 'No fue posible iniciar sesión. Comuníquese con el administrador de su institución.',
      accountTemporarilyDisabledMessage: 'No fue posible iniciar sesión. Inténtelo de nuevo más tarde.',
      missingUsernameMessage: 'Ingrese su usuario.',
      missingPasswordMessage: 'Ingrese su contraseña.',
      expiredCodeMessage: 'Se agotó el tiempo para iniciar sesión. Inténtelo de nuevo.',
      expiredActionMessage: 'La acción caducó. Continúe con el inicio de sesión.',

      emailForgotTitle: 'Recuperar la contraseña',
      emailInstruction:
        'Escriba su usuario o correo electrónico. Si existe una cuenta, le enviaremos un enlace para crear una contraseña nueva. El enlace es válido por 30 minutos.',
      emailSendMessage: 'Si existe una cuenta con esos datos, le enviamos un correo con las instrucciones.',
      backToLogin: '« Volver al inicio de sesión',
      backToApplication: '« Volver a la aplicación',

      updatePasswordTitle: 'Cree una contraseña nueva',
      emailVerifyInstruction1: 'Le enviamos un correo con las instrucciones para verificar su dirección.',

      loginOtpOneTime: 'Código de un solo uso',
      loginTotpTitle: 'Configure su aplicación de autenticación',
      loginTotpIntro: 'Para acceder a esta cuenta debe configurar un generador de códigos de un solo uso.',
      invalidTotpMessage: 'El código de autenticación no es válido.',

      logoutConfirmTitle: 'Cerrar sesión',
      logoutConfirmHeader: '¿Desea cerrar sesión?',
      pageExpiredTitle: 'La página caducó',
      errorTitle: 'Algo salió mal',
      noAccount: '¿No tiene una cuenta?',
      doRegister: 'Regístrese',
    },
  })
  .build()

export type I18n = typeof ofTypeI18n
