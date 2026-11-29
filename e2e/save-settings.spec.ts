import {expect,test} from '@playwright/test';
import {blank} from '../game/save';

test('remaps inputs, saves accessibility and audio preferences, exports, imports and confirms reset',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 await page.getByLabel('Music volume').fill('32');
 await page.getByLabel('Reduce motion').check();
 await page.getByLabel('High-contrast controls').check();
 await page.getByText('Remap direction keys',{exact:true}).click();
 await page.getByLabel('up letter',{exact:true}).press('i');
 await expect(page.getByLabel('up letter',{exact:true})).toHaveValue('I');
 const exported=page.waitForEvent('download');
 await page.getByRole('button',{name:'Export save',exact:true}).click();
 expect((await exported).suggestedFilename()).toBe('gravix-save.json');
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.reload();
 await expect(page.locator('html')).toHaveAttribute('data-gravix-contrast','high');
 await expect(page.locator('html')).toHaveAttribute('data-gravix-motion','reduce');
 await page.getByRole('button',{name:'Play',exact:true}).click();
 await expect(page.locator('.readouts')).toHaveAttribute('data-settled','true');
 await page.keyboard.press('i');
 await expect(page.getByRole('dialog',{name:'complete'})).toBeVisible();
 await page.getByRole('button',{name:'GRAVIX main menu'}).click();
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 await expect(page.getByLabel('Music volume')).toHaveValue('32');
 await page.locator('input[type=file]').setInputFiles({name:'save.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...blank,deaths:9}))});
 await page.getByRole('button',{name:'Confirm import',exact:true}).click();
 await expect(page.getByText('Save imported.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Reset campaign save',exact:true}).click();
 await page.getByRole('button',{name:'Confirm reset',exact:true}).click();
 await expect(page.getByText('Campaign save reset.',{exact:true})).toBeVisible();
 await expect(page.locator('html')).toHaveAttribute('data-gravix-motion','system');
});

test('serves original social preview, favicon and robots policy from production',async({page})=>{
 await page.goto('/');
 await expect(page).toHaveTitle(/GRAVIX/);
 const preview=await page.locator('meta[property="og:image"]').getAttribute('content');
 expect(preview).toBeTruthy();
 const parsed=new URL(preview!,page.url());
 expect((await page.request.get(new URL(parsed.pathname+parsed.search,page.url()).href)).headers()['content-type']).toContain('image/png');
 expect((await page.request.get('/icon.svg')).headers()['content-type']).toContain('image/svg+xml');
 expect(await (await page.request.get('/robots.txt')).text()).toContain('Allow: /');
});
