import { Alert } from '@/components/molecules/Alert'

/** For a screen whose server contract does not exist yet: it never pretends to save anything. */
export function PreviewNotice() {
  return (
    <Alert tone="info" title="Vista preliminar: todavía no está disponible">
      <p>La pantalla muestra cómo funcionará. Los controles están desactivados y no se envía ni se guarda nada.</p>
    </Alert>
  )
}
