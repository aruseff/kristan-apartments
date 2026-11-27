const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:1700}});
for(const l of ['bg','en','ru']){await p.goto('file://'+process.argv[2]+'/menu-'+l+'.html');await p.waitForTimeout(500);
const ok=await p.evaluate(()=>document.fonts.check('700 40px CG'));console.log(l,'font',ok);
await p.screenshot({path:process.argv[2]+'/breakfast-menu-'+l+'.png'});}
await b.close();})();
