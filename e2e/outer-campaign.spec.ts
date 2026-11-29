import {expect,test} from '@playwright/test';
import {campaignAction,outerOrder} from '../game/campaign';
import {outerLogic} from '../game/outer-logic';
import {keyActions} from '../game/rules';

test('clears chambers 31–60 in order across all three new worlds',async({page},info)=>{
 test.setTimeout(240000);
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/');
 await page.getByRole('button',{name:'Campaign',exact:true}).click();
 await expect(page.getByRole('button',{name:/Rime Drift/})).toBeDisabled();
 await page.getByRole('button',{name:/Calving Shelf/}).click();
 for(const [index,id] of outerOrder.entries()){
  const logic=outerLogic.find(room=>room.id===id);
  const action=campaignAction.find(room=>room.id===id);
  await expect(page.getByRole('heading',{name:(logic?.name??action!.name)+'.',exact:true})).toBeVisible();
  if(logic){
   const readouts=page.locator('.readouts');
   await expect(readouts).toHaveAttribute('data-settled','true');
   for(const command of logic.solution){
    const input=keyActions[command];
    if(input==='anchor'||input==='echo'){
     const button=page.getByRole('button',{name:input==='echo'?/Arm echo|Cancel echo/:/Anchor crate|Release crate/});
     const prior=await button.getAttribute('aria-pressed');
     await button.click();
     await expect(button).toHaveAttribute('aria-pressed',prior==='true'?'false':'true');
    }else{
     await page.keyboard.press('Arrow'+input[0].toUpperCase()+input.slice(1));
     await expect(readouts.locator('div').first().locator('strong')).toHaveText(input);
     await expect(readouts).toHaveAttribute('data-settled','true');
    }
   }
   await expect(page.getByRole('dialog',{name:'complete'}).getByLabel('3 stars')).toBeVisible();
  }else{
   if(!action)throw new Error('Missing action chamber '+id);
   const canvas=page.locator('.action-board canvas');
   await expect(canvas).toHaveAttribute('data-tick','0');
   if(action.intro){
    await expect(page.locator('.boss-intro')).toContainText(action.intro);
    await expect(page.locator('.boss-intro')).toHaveCSS('opacity','1');
    await page.screenshot({path:info.outputPath(id+'.png'),fullPage:true});
   }
   await canvas.evaluate((el,route)=>{
    let i=0;
    const send=()=>{
     if(!el.isConnected||i===route.length)return;
     const [tick,direction]=route[i];
     if(Number(el.dataset.tick)>=tick){
      i++;
      window.dispatchEvent(new KeyboardEvent('keydown',{key:'Arrow'+direction[0].toUpperCase()+direction.slice(1)}));
     }
     requestAnimationFrame(send);
    };
    requestAnimationFrame(send);
   },action.route);
   await expect(page.getByRole('heading',{name:'Chamber cleared',exact:true})).toBeVisible({timeout:12500});
   if(action.intro)await expect(page.getByText('Machine offline',{exact:true})).toBeVisible();
  }
  if(index<outerOrder.length-1)await page.getByRole('button',{name:'Next mission',exact:true}).click();
 }
 await page.reload();
 await page.getByRole('button',{name:'Campaign',exact:true}).click();
 await expect(page.getByRole('button',{name:/The Gravity Core/})).toBeEnabled();
 expect(errors).toEqual([]);
});
