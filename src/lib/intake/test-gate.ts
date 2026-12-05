// Build-time guard: an opt-in must never enable a production or local build.
export function testCheckInEnabled(environment: string | undefined, optIn: string | undefined) {
  return environment === 'preview' && optIn === 'true';
}
