// Production testing requires a separate explicit operator opt-in.
export function testCheckInEnabled(environment: string | undefined, optIn: string | undefined, productionOptIn?: string) {
  return (environment === 'preview' && optIn === 'true') || (environment === 'production' && productionOptIn === 'synthetic-only');
}
