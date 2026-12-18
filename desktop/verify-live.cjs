const assert = require("node:assert/strict");
module.exports = async (w, checks) => {
  const result = await w.webContents.executeJavaScript(`(async()=>{
 for(let i=0;i<100;i++){
 const status=document.querySelector('#link-state')?.textContent
 const count=parseInt(document.querySelector('#sample-count')?.textContent)
 if(document.querySelector('aside,.shell')) throw Error("Unexpected simulation view")
 if(status==="Live"&&count>=3)return {status,count,values:[...document.querySelectorAll('.metric strong')].map(e=>e.innerText)}
 await new Promise(resolve=>setTimeout(resolve,300))
 }
 throw Error(document.querySelector('#link-state')?.textContent||'No live view')
 })()`);
  assert.equal(checks.unexpected, undefined);
  assert(checks.ipc >= 3);
  console.log(
    "PASS: live startup, only mac-link calls",
    JSON.stringify(result),
  );
};
