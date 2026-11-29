import {expect,test} from '@playwright/test';
import {challengeLevel} from '../game/challenge-gen';
import {keyActions} from '../game/rules';

test('validates, playtests, saves and opens a shareable custom level',async({page,context})=>{
 await context.grantPermissions(['clipboard-read','clipboard-write']);
 await page.goto('/');
 await page.getByRole('button',{name:'Challenge Lab',exact:true}).click();
 await page.getByRole('button',{name:/Level Editor/}).click();
 await page.getByLabel('Level name').fill('Portfolio Test Chamber');
 await page.getByRole('button',{name:'Row 1 column 5 empty',exact:true}).click();
 await page.getByRole('button',{name:'Undo',exact:true}).click();
 await expect(page.getByRole('button',{name:'Row 1 column 5 empty',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Redo',exact:true}).click();
 await expect(page.getByRole('button',{name:'Row 1 column 5 wall',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Validate',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('Verified clear in 1');
 await page.getByRole('button',{name:'Save locally',exact:true}).click();
 await page.getByRole('button',{name:'Playtest',exact:true}).click();
 await expect(page.locator('.action-status')).toContainText('Ready');
 await page.locator('canvas').waitFor();
 await page.getByRole('button',{name:'Tilt up',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Chamber cleared',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Back to editor'}).click();
 await expect(page.getByLabel('Level name')).toHaveValue('Portfolio Test Chamber');
 await page.getByRole('button',{name:'Share level',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('Level link copied');
 const link=await page.evaluate(()=>navigator.clipboard.readText());
 await page.goto(link);
 await expect(page.getByLabel('Level name')).toHaveValue('Portfolio Test Chamber');
 await expect(page.getByRole('button',{name:'Row 1 column 5 wall',exact:true})).toBeVisible();
});

test('plays a seeded Endless round, enforces a move budget and expires Hardcore lives',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Challenge Lab',exact:true}).click();
 await page.getByRole('button',{name:/Endless Seeded/}).click();
 await page.locator('canvas').waitFor();
 for(const command of challengeLevel('endless',0,104729).solution){
  const action=keyActions[command];
  if(action==='anchor'||action==='echo')await page.getByRole('button',{name:action==='anchor'?'Anchor crate':'Arm Echo'}).click();
  else await page.getByRole('button',{name:'Tilt '+action,exact:true}).click();
  await page.waitForTimeout(430);
 }
 await expect(page.getByRole('heading',{name:'Chamber cleared',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Next chamber',exact:true}).click();
 await expect(page.getByText('Round 2',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Challenge Lab',exact:true}).click();
 await page.getByRole('button',{name:/Limited Moves Five/}).click();
 await expect(page.locator('.action-status')).toContainText(/\d+ charge/);
 await page.getByRole('button',{name:'Challenge Lab',exact:true}).click();
 await page.getByRole('button',{name:/Hardcore Six/}).click();
 await expect(page.getByText('Round 1 / 6 · 3 lives',{exact:true})).toBeVisible();
 for(let i=0;i<3;i++)await page.getByRole('button',{name:'Restart',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Run ended',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Retry chamber',exact:true})).toHaveCount(0);
});
