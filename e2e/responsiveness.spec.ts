import {expect,test} from '@playwright/test';

test('menu background fills desktop, ultrawide, tablet and phone viewports',async({page},info)=>{
 for(const [width,height] of [[1920,1080],[2560,1440],[3440,1440],[1536,864],[1366,768],[820,1180],[390,844],[360,640]]){
  await page.setViewportSize({width,height});
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Play',exact:true})).toBeVisible();
  await expect(page.locator('.title-copy')).toHaveCSS('opacity','1');
  const sizes=await page.evaluate(()=>{
   const layer=document.querySelector('.reactor-art')!.getBoundingClientRect();
   return {x:layer.x,y:layer.y,w:layer.width,h:layer.height,scroll:document.documentElement.scrollWidth,tall:document.documentElement.scrollHeight};
  });
  expect(sizes).toEqual({x:0,y:0,w:width,h:height,scroll:width,tall:height});
  await page.screenshot({path:info.outputPath('menu-'+width+'x'+height+'.png')});
 }
 await page.getByRole('button',{name:'Enter fullscreen'}).click();
 await expect(page.getByRole('button',{name:'Exit fullscreen'})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Exit fullscreen'}).click();
 await expect(page.getByRole('button',{name:'Enter fullscreen'})).toHaveAttribute('aria-pressed','false');
});

test('action direction changes, ignores repeat, clears pending input on restart and accepts touch',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 try{
  const page=await context.newPage();
  await page.goto('/?rift=transfer');
  const board=page.locator('.action-board canvas'),gravity=page.getByLabel('Current gravity');
  await expect(board).toHaveAttribute('data-tick','0');
  await expect(page.getByText(/ACTION MODE/)).toBeVisible();
  await page.getByRole('button',{name:'Shift right'}).tap();
  await expect(gravity).toHaveText('right');
  await page.keyboard.press('ArrowUp');
  await expect(gravity).toHaveText('up');
  await page.evaluate(()=>{
   for(const key of ['ArrowLeft','ArrowDown'])window.dispatchEvent(new KeyboardEvent('keydown',{key}));
  });
  await expect(gravity).toHaveText('down');
  await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',repeat:true})));
  await page.waitForTimeout(80);
  await expect(gravity).toHaveText('down');
  await page.evaluate(()=>{
   for(const key of ['ArrowLeft','ArrowRight','r'])window.dispatchEvent(new KeyboardEvent('keydown',{key}));
  });
  await expect(board).toHaveAttribute('data-tick','0');
  await page.waitForTimeout(120);
  await expect(board).toHaveAttribute('data-tick','0');
 }finally{await context.close()}
});

test('logic keeps the committed slide and cancels a stale follow-up',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Play',exact:true}).click();
 const hud=page.locator('.readouts'),direction=hud.locator('div').first().locator('strong');
 await expect(hud).toHaveAttribute('data-settled','true');
 await expect(page.getByText(/LOGIC MODE/)).toBeVisible();
 await page.evaluate(()=>{
  for(const key of ['ArrowRight','ArrowUp','ArrowRight'])window.dispatchEvent(new KeyboardEvent('keydown',{key}));
 });
 await expect(direction).toHaveText('right');
 await expect(hud).toHaveAttribute('data-settled','true');
 await expect(hud.locator('div').nth(2).locator('strong')).toHaveText(/^1\s/);
});
