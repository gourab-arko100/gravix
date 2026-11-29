import {expect,test,type Page} from '@playwright/test';
import {actionRooms} from '../game/action-levels';
import {dailyRoom} from '../game/expedition';
import {riftLogic} from '../game/rift-logic';
import {keyActions} from '../game/rules';
import type {ActionRoom} from '../game/action-rules';

async function drive(page:Page,room:ActionRoom){
 const locator=page.locator('.action-board canvas');
 await expect(locator).toHaveAttribute('data-tick','0');
 await locator.evaluate((el,route)=>{
  const direction=(d:string)=>'Arrow'+d[0].toUpperCase()+d.slice(1);
  let index=0;
  const launch=()=>{
   if(!el.isConnected||index>=route.length)return;
   const [tick,d]=route[index];
   if(Number(el.dataset.tick)>=tick){
    index++;
    window.dispatchEvent(new KeyboardEvent('keydown',{key:direction(d),bubbles:true}));
   }
   requestAnimationFrame(launch);
  };
  requestAnimationFrame(launch);
 },room.route);
 await expect(page.getByRole('heading',{name:'Chamber cleared'}),room.name).toBeVisible({timeout:12000});
}

test('all action routes, three bosses, secret unlocks and saved records',async({page,context},info)=>{
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await context.grantPermissions(['clipboard-read','clipboard-write']);
 await page.goto('/');
 await page.getByRole('button',{name:'The Rift',exact:true}).click();
 await expect(page.getByRole('heading',{name:'The Rift.'})).toBeVisible();
 await expect(page.getByRole('button',{name:/Residual Vault/})).toHaveCount(0);
 for(const room of actionRooms){
  await page.getByRole('button',{name:new RegExp(room.name)}).click();
  if(room.id==='warden')await page.screenshot({path:info.outputPath('rift-machine.png'),fullPage:true});
  await drive(page,room);
  if(room.id==='transfer'){
   await expect(page.getByText(/Solar Flare skin/)).toBeVisible();
   await page.getByRole('button',{name:'Share result'}).click();
   await expect(page.getByRole('status')).toHaveText('Result copied');
   expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain('?rift=transfer');
   const resultCard=page.waitForEvent('download');
   await page.getByRole('button',{name:'Download result card'}).click();
   expect((await resultCard).suggestedFilename()).toBe('gravix-result.png');
   await page.getByRole('button',{name:'Next mission'}).click();
   await expect(page.getByRole('heading',{name:'Fault Atlas.'})).toBeVisible();
  }
  await page.getByRole('button',{name:'Rift map'}).click();
 }
 await page.getByRole('button',{name:'Rewards'}).click();
 await page.getByRole('button',{name:/Aurora/}).click();
 await expect(page.getByRole('button',{name:/Aurora/})).toHaveAttribute('aria-pressed','true');
 await page.screenshot({path:info.outputPath('rift-rewards.png'),fullPage:true});
 await page.reload();
 await page.getByRole('button',{name:'The Rift',exact:true}).click();
 await expect(page.getByRole('button',{name:/Slipstream/})).toContainText('3 ·');
 await page.getByRole('button',{name:'Rewards'}).click();
 await expect(page.getByRole('button',{name:/Aurora/})).toHaveAttribute('aria-pressed','true');
 expect(errors).toEqual([]);
});

test('all seven Rift logic rooms use the existing keyboard controls',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'The Rift',exact:true}).click();
 for(const level of riftLogic){
  await page.getByRole('button',{name:new RegExp(level.name)}).click();
  const readouts=page.locator('.readouts');
  await expect(readouts).toHaveAttribute('data-settled','true');
  for(const letter of level.solution){
   const action=keyActions[letter];
   if(action==='anchor'||action==='echo'){
    const button=page.getByRole('button',{name:action==='anchor'?/Anchor crate|Release crate/:/Arm echo|Cancel echo/});
    const prior=await button.getAttribute('aria-pressed');
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed',prior==='true'?'false':'true');
   }else{
    await page.keyboard.press('Arrow'+action[0].toUpperCase()+action.slice(1));
    await expect(readouts.locator('div').first().locator('strong')).toHaveText(action);
    await expect(readouts).toHaveAttribute('data-settled','true');
   }
  }
  await expect(page.getByRole('dialog',{name:'complete'}).getByLabel('3 stars')).toBeVisible();
  if(level.id==='fault'){
   await page.getByRole('button',{name:'Next mission'}).click();
   await expect(page.getByRole('heading',{name:'Glasswalk.'})).toBeVisible();
  }
  await page.getByRole('button',{name:'Rift map'}).click();
 }
});

test('daily deep link, touch shifts and pause on a phone',async({browser},info)=>{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const page=await context.newPage(),date='2026-10-01';
 await page.goto('/?daily='+date);
 await expect(page.getByRole('heading',{name:dailyRoom(date).name+'.'})).toBeVisible();
 const board=page.locator('.action-board canvas');
 await expect(board).toHaveAttribute('data-tick','0');
 await page.getByRole('button',{name:'Shift up'}).tap();
 await expect(board).not.toHaveAttribute('data-tick','0');
 await page.getByRole('button',{name:'Pause',exact:true}).tap();
 await expect(page.getByRole('heading',{name:'Paused',exact:true})).toBeVisible();
 const tick=await board.getAttribute('data-tick');
 await page.waitForTimeout(200);
 await expect(board).toHaveAttribute('data-tick',tick!);
 await page.getByRole('button',{name:'Retry'}).tap();
 await drive(page,dailyRoom(date));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
 await page.screenshot({path:info.outputPath('rift-mobile.png'),fullPage:true});
 await context.close();
});
