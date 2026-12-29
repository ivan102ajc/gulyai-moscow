import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const cloud=process.env.CLOUD_TEST;
const chrome=cloud?(await import('@sparticuz/chromium')).default:null;
const browser=await chromium.launch(chrome?{args:chrome.args,executablePath:await chrome.executablePath()}:{});
try{
 const page=await browser.newPage({viewport:{width:320,height:640},geolocation:{latitude:55.752,longitude:37.601},permissions:['geolocation']});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
 await page.addInitScript(()=>{window.calls=[];Object.defineProperty(window,'speechSynthesis',{value:{cancel(){window.calls.push('stop')},speak(u){window.calls.push(u.text)}}});window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}});
 const click=name=>page.getByRole('button',{name,exact:true}).first().click();
 await page.goto(process.argv[2]||'http://localhost:5173',{waitUntil:'domcontentloaded'});
 await click('Шуша');await page.locator('.quests').waitFor();await page.locator('.quests button').first().click();await page.locator('article').first().waitFor();await click('Главная');await page.locator('.story').first().click();await click('Начать навигацию');await page.locator('.my-location, .gps').first().waitFor();assert.deepEqual(await page.evaluate(()=>window.calls),[]);await click('Включить голос');await page.waitForFunction(()=>window.calls.some(s=>s.includes('метр')));await click('Выключить голос');assert.equal(await page.evaluate(()=>window.calls.at(-1)),'stop');await click('Завершить навигацию');await click('Я на месте');await click('Шуша');await page.getByText('Первый след',{exact:true}).waitFor();assert.equal(await page.locator('.quests progress').first().evaluate(e=>e.value),1);await page.reload();await click('Шуша');assert.equal(await page.locator('.quests progress').first().evaluate(e=>e.value),1);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=320));assert.deepEqual(errors,[]);console.log('PASS collections, suggestions, speech events, progress, mobile');
}finally{await browser.close()}
