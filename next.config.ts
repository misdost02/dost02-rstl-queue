import type { NextConfig } from 'next';
import { testCheckInEnabled } from './src/lib/intake/test-gate';
const config: NextConfig = { allowedDevOrigins: ['*.e2b.app'], env: { NEXT_PUBLIC_QUEUE_TEST_CHECK_IN: String(testCheckInEnabled(process.env.VERCEL_ENV, process.env.QUEUE_TEST_CHECK_IN, process.env.QUEUE_PRODUCTION_TEST_WINDOW)) } };
export default config;
