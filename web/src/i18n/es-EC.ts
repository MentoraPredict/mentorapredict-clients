/** Message catalogue (DOC-UXD-03, section 8). Content rules: DOC-UXD-02, section 10. */
export const messages = {
  appName: 'MentoraPredict',
  skipToContent: 'Saltar al contenido',
  offline: 'Sin conexión. Algunas acciones no estarán disponibles hasta que vuelva la red.',
  signIn: {
    title: 'Portal de gestión escolar',
    lead: 'Ingrese con su cuenta institucional para acceder a sus aplicaciones.',
    action: 'Iniciar sesión',
    footer: 'Acceso institucional seguro',
  },
  loading: { session: 'Verificando su sesión…', page: 'Cargando…' },
  signedOut: {
    title: 'Sesión cerrada',
    body: 'Salió de MentoraPredict en este navegador. Si el equipo es compartido, cierre también la ventana.',
    action: 'Volver a iniciar sesión',
  },
  expired: {
    title: 'Su sesión ha vencido',
    body: 'Por seguridad, debe ingresar de nuevo para continuar.',
    action: 'Iniciar sesión de nuevo',
  },
  signInError: {
    title: 'No pudimos iniciar su sesión',
    body: 'Revise su conexión e intente de nuevo. Si el problema continúa, consulte con el administrador de su institución.',
    action: 'Reintentar',
  },
  configError: {
    title: 'La aplicación no está configurada',
    body: 'Faltan las variables VITE_OIDC_ISSUER y VITE_OIDC_CLIENT_ID. Copie .env.example a .env.local en la raíz del repositorio.',
  },
  platformAccount: {
    title: 'Su cuenta es de la plataforma',
    body: 'Las consolas de plataforma y soporte son una aplicación separada de la de las instituciones.',
  },
  noAccess: {
    title: 'Su cuenta no tiene acceso',
    body: 'No tiene una institución y un rol asignados. Consulte con el administrador de su institución.',
  },
  forbidden: {
    title: 'No tiene permiso para esta sección',
    body: 'Su rol no incluye esta sección. Consulte con el administrador de su institución.',
    otherRole: 'Puede abrirla si cambia a otro de sus roles en el menú de usuario.',
  },
  notFound: { title: 'No encontramos esta página', body: 'Revise la dirección o vuelva al inicio.' },
  comingSoon: {
    badge: 'Próximamente',
    body: 'Esta sección estará disponible en una próxima versión.',
  },
  home: {
    title: 'Inicio',
    activeRole: 'Rol activo',
    apps: 'Aplicaciones',
    empty: 'Su rol aún no tiene aplicaciones disponibles.',
  },
  profile: {
    title: 'Mi perfil',
    lead: 'Datos de su sesión actual.',
    roles: 'Roles de su cuenta',
    method: 'Método de acceso',
    ownAccount: 'Cuenta propia de la institución',
    externalAccount: 'Proveedor externo',
    userId: 'Identificador de usuario',
    changeEmail: 'Cambiar el correo',
  },
  nav: {
    apps: 'Aplicaciones',
    /** Followed by the name of the application. */
    options: 'Opciones de',
    more: 'Más',
    collapse: 'Contraer menú',
    expand: 'Expandir menú',
    preview: 'Preliminar',
  },
  notifications: {
    title: 'Notificaciones',
    lead: 'Las novedades que requieren su atención.',
    body: 'Todavía no puede recibir notificaciones.',
  },
  userMenu: {
    open: 'Abrir el menú de usuario',
    changeRole: 'Cambiar de rol',
    profile: 'Mi perfil',
    signOut: 'Cerrar sesión',
  },
  actions: { goHome: 'Volver al inicio', signOut: 'Cerrar sesión' },
} as const
