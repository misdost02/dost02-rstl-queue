import { defineConfig,devices } from '@playwright/test';
import chromium,{inflate,setupLambdaEnvironment} from '@sparticuz/chromium';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// Package-supplied NSS/NSPR libraries are needed in this minimal Linux sandbox.
if(process.platform==='linux'){await inflate(fileURLToPath(new URL('./node_modules/@sparticuz/chromium/bin/al2023.tar.br',import.meta.url)));setupLambdaEnvironment(join(tmpdir(),'al2023','lib'));}
const args=chromium.args.filter(arg=>!['--disable-web-security','--allow-running-insecure-content','--disable-site-isolation-trials'].includes(arg)&&!arg.includes('IsolateOrigins'));
const executablePath=await chromium.executablePath();
export default defineConfig({
  testDir:'./e2e',fullyParallel:false,workers:1,timeout:30000,
  reporter:[['list']],use:{baseURL:'http://127.0.0.1:3010',headless:true,launchOptions:{executablePath,args},trace:'retain-on-failure'},
  projects:[{name:'mobile-chromium',use:{...devices['Pixel 7']}}],
  webServer:{command:'npm run start -- --port 3010',url:'http://127.0.0.1:3010',reuseExistingServer:false,timeout:60000,env:{NEXT_PUBLIC_SUPABASE_URL:'',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'',DIGEST_AI_ENABLED:'false',OPENAI_API_KEY:''}},
});
