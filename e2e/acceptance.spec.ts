import { test,expect } from '@playwright/test';
test('public intake is closed and staff data requires sign-in',async({page})=>{
  await page.goto('/');await expect(page.getByText('Online check-in is not open yet')).toBeVisible();
  await expect(page.getByRole('button',{name:'Join intake queue'})).toHaveCount(0);
  await page.goto('/staff');await expect(page).toHaveURL(/\/staff\/login$/);
  await expect(page.getByText('Staff sign-in is not configured')).toBeVisible();await expect(page.locator('input[type=password]')).toHaveCount(0);
});
test('mobile demo creates a private-looking synthetic ticket without storage or backend traffic',async({page})=>{
  const external:string[]=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:3010'))external.push(r.url());});
  await page.goto('/demo');await expect(page.getByText('Interactive demo · Not a real queue')).toBeVisible();
  await page.getByLabel('Sample category').selectOption('PLANT_EXTRACT');
  await page.getByRole('radio',{name:'Chemical Lab',exact:true}).check();
  await page.getByRole('checkbox',{name:/Phytochemical Screening/}).check();
  await expect(page.getByText('₱487.50')).toBeVisible();
  await page.getByRole('button',{name:'Create demo ticket'}).click();
  await expect(page.getByRole('heading',{name:'#P-01'})).toBeVisible();
  await expect(page.getByText('You are 4th in the waiting queue')).toBeVisible();
  await expect(page.getByText('Estimated wait: about 15 minutes')).toBeVisible();
  expect(await page.evaluate(()=>localStorage.length)).toBe(0);expect(external).toEqual([]);
});
test('call alerts stop on acknowledgment, recall alerts anew, and cleanup releases wake lock',async({page})=>{
  await page.addInitScript(()=>{
    const signals={vibrations:[] as unknown[],locks:0,releases:0};
    Object.assign(window,{__signals:signals});
    Object.defineProperty(navigator,'vibrate',{configurable:true,value:(pattern:unknown)=>{signals.vibrations.push(pattern);return true;}});
    Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async()=>{signals.locks++;const lock=new EventTarget();Object.assign(lock,{released:false,release:async()=>{signals.releases++;Object.assign(lock,{released:true});lock.dispatchEvent(new Event('release'));}});return lock;}}});
  });
  await page.goto('/demo');await page.getByRole('radio',{name:'Microbiology Lab',exact:true}).check();await page.getByRole('checkbox',{name:/^Heterotrophic Plate Count/}).check();
  await page.getByRole('button',{name:'Create demo ticket'}).click();
  await expect(page.getByText('Screen kept awake for live alert')).toBeVisible();
  await page.getByRole('button',{name:'Enable sound & vibration',exact:true}).click();
  await page.getByRole('button',{name:'CALLED',exact:true}).click();
  await expect(page.getByRole('heading',{name:'PROCEED TO INTAKE: Counter'})).toBeVisible();
  const signals=()=>page.evaluate(()=>(window as unknown as {__signals:{vibrations:unknown[];locks:number;releases:number}}).__signals);
  await expect.poll(async()=>(await signals()).vibrations.filter(Array.isArray).length).toBeGreaterThan(0);
  await page.getByRole('button',{name:'I’m on my way'}).click();
  const stopped=(await signals()).vibrations.filter(Array.isArray).length;
  await page.waitForTimeout(4400);expect((await signals()).vibrations.filter(Array.isArray).length).toBe(stopped);
  await expect(page.getByRole('heading',{name:'PROCEED TO INTAKE: Counter'})).toBeVisible();
  await page.getByRole('button',{name:'Return to demo waiting screen'}).click();
  await page.getByRole('button',{name:'CALLED',exact:true}).click();
  await expect.poll(async()=>(await signals()).vibrations.filter(Array.isArray).length).toBeGreaterThan(stopped);
  await page.getByRole('button',{name:'Return to demo waiting screen'}).click();
  await page.getByRole('button',{name:'RECEIVED',exact:true}).click();
  await expect(page.getByText('Your samples have been received')).toBeVisible();
  await expect.poll(async()=>(await signals()).releases).toBeGreaterThan(0);
});
test('digest rejects cross-origin requests and fails closed without app configuration',async({request})=>{
  const foreign=await request.post('/api/daily-digest',{headers:{Origin:'https://foreign.example.test'}});expect(foreign.status()).toBe(403);
  const local=await request.post('/api/daily-digest',{headers:{Origin:'http://127.0.0.1:3010'}});expect(local.status()).toBe(503);
  expect(local.headers()['cache-control']).toContain('no-store');
});

test('laboratory selection filters by category and clears incompatible analyses',async({page})=>{
 await page.goto('/demo');
 await expect(page.getByRole('checkbox',{name:/^Heterotrophic/})).toHaveCount(0);
 await page.getByRole('radio',{name:'Microbiology Lab',exact:true}).check();
 await page.getByRole('checkbox',{name:/^Heterotrophic/}).check();
 await expect(page.getByRole('checkbox',{name:/^pH /})).toHaveCount(0);
 await page.getByRole('radio',{name:'Chemical Lab',exact:true}).check();
 await expect(page.getByRole('checkbox',{name:/^Heterotrophic/})).toHaveCount(0);
 await page.getByRole('radio',{name:'Both laboratories',exact:true}).check();
 await expect(page.getByRole('checkbox',{name:/^Heterotrophic/})).not.toBeChecked();
 await page.getByLabel('Sample category').selectOption('PLANT_EXTRACT');
 await expect(page.getByRole('checkbox',{name:/Phytochemical Screening/})).toBeVisible();
 await expect(page.getByRole('checkbox',{name:/Antimicrobial Susceptibility Test/})).toHaveCount(5);
 await expect(page.getByRole('checkbox',{name:/^Heterotrophic/})).toHaveCount(0);
});
