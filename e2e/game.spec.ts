import {expect,test,type Page} from '@playwright/test';
import {levels} from '../game/levels';
import {campaignLogic} from '../game/campaign';
import {keyActions} from '../game/rules';

async function ready(page:Page){await expect(page.locator('.readouts')).toHaveAttribute('data-settled','true')}
async function tilt(page:Page,command:string){
 const action=keyActions[command];
 if(action==='anchor'||action==='echo'){
  const button=page.getByRole('button',{name:action==='anchor'?/Anchor crate|Release crate/:/Arm echo|Cancel echo/});
  const before=await button.getAttribute('aria-pressed');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed',before==='true'?'false':'true');
 }else{
  const label=action[0].toUpperCase()+action.slice(1);
  await page.keyboard.press('Arrow'+label);
  await expect(page.locator('.readouts > div').first().locator('strong')).toHaveText(action);
  await ready(page);
 }
}

test('plays every authored route in production and restores all clear records',async({page},info)=>{
 const errors:Error[]=[];
 page.on('pageerror',error=>errors.push(error));
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'GRAVIX',exact:true})).toBeVisible();
 await expect(page.locator('canvas')).toHaveCount(0);
 await expect(page.locator('.title-copy')).toHaveCSS('opacity','1');
 await page.screenshot({path:info.outputPath('menu.png'),fullPage:true});
 await page.getByRole('button',{name:'Play',exact:true}).click();
 for(const [i,level] of levels.entries()){
  await ready(page);
  if(level.id==='core')await page.screenshot({path:info.outputPath('interlock.png'),fullPage:true});
  for(const action of level.solution)await tilt(page,action);
  const dialog=page.getByRole('dialog',{name:'complete'});
  await expect(dialog,level.name).toBeVisible();
  await expect(dialog.getByLabel('3 stars')).toBeVisible();
  if(i<levels.length-1)await dialog.getByRole('button',{name:'Next chamber'}).click();
 }
 await page.reload();
 await expect(page.locator('.title-progress')).toContainText('39 / '+campaignLogic.length*3);
 await page.getByRole('button',{name:'Campaign',exact:true}).click();
 await expect(page.getByRole('button',{name:/The Interlock/})).toBeEnabled();
 expect(errors).toEqual([]);
});

test('hints are opt-in, settings persist, locked exits hold, and restart clears a failed turn',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Settings'}).click();
 await page.getByRole('button',{name:'Sound on'}).click();
 await page.getByRole('button',{name:'Close'}).click();
 await page.getByRole('button',{name:'Play',exact:true}).click();
 await ready(page);
 await expect(page.getByText(levels[0].hints[0],{exact:true})).toBeHidden();
 await page.getByRole('button',{name:'Reveal hint'}).click();
 await expect(page.getByText(levels[0].hints[0],{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Show stronger hint'}).click();
 await expect(page.getByText(levels[0].hints[1],{exact:true})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('heading',{name:'Game paused'})).toBeVisible();
 await page.getByRole('button',{name:'Resume'}).click();
 for(const room of levels.slice(0,3)){
  for(const command of room.solution)await tilt(page,command);
  await page.getByRole('button',{name:'Next chamber'}).click();
  await ready(page);
 }
 await tilt(page,'L');
 await expect(page.getByRole('heading',{name:'Robot offline'})).toBeVisible();
 await page.keyboard.press('r');
 await ready(page);
 await expect(page.getByText('Dock locked',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Audio off'})).toBeVisible();
 await page.reload();
 await page.getByRole('button',{name:/Continue/}).click();
 await expect(page.getByRole('heading',{name:'Switchback.'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Audio off'})).toBeVisible();
});

test('touch buttons and swipe work in a phone viewport',async({browser},info)=>{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const page=await context.newPage();
 await page.goto('/');
 await page.getByRole('button',{name:'Play',exact:true}).tap();
 await ready(page);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
 await page.screenshot({path:info.outputPath('mobile.png'),fullPage:true});
 await page.getByRole('button',{name:'Gravity up'}).tap();
 await expect(page.getByRole('heading',{name:'Chamber cleared'})).toBeVisible();
 await page.getByRole('button',{name:'Replay chamber'}).tap();
 await ready(page);
 const client=await context.newCDPSession(page),board=(await page.locator('.arena').boundingBox())!;
 const x=Math.round(board.x+board.width*.4),y=Math.round(board.y+board.height*.55);
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-60}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await expect(page.getByRole('heading',{name:'Chamber cleared'})).toBeVisible();
 await context.close();
});
