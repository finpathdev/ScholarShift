'use strict';
let promptEvent;
const installGuide = document.getElementById('installGuide');
const nativeInstall = document.getElementById('nativeInstall');
const installNote = document.getElementById('installNote');
const installLink = document.getElementById('installLink');
const installed = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function updateInstall(){
  installLink.hidden = !!installed();
  nativeInstall.hidden = !promptEvent || !!installed();
}
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  promptEvent=event;
  updateInstall();
});
window.addEventListener('appinstalled',()=>{
  promptEvent=null;
  installLink.hidden=true;
  nativeInstall.hidden=true;
  installNote.textContent='Installation requested. Look for ScholarShift in your apps.';
});
installLink.onclick=()=>installGuide.showModal();
document.getElementById('doneInstall').onclick=()=>installGuide.close();
nativeInstall.onclick=async()=>{
  if(!promptEvent) return;
  const request=promptEvent;
  promptEvent=null;
  nativeInstall.hidden=true;
  try {
    await request.prompt();
    const choice=await request.userChoice;
    installNote.textContent=choice.outcome==='accepted'?'Your browser is handling installation.':'Installation canceled. You can still use the full website.';
  } catch {
    installNote.textContent='Use the browser menu steps below instead.';
  }
};
document.getElementById('copySite').onclick=async()=>{
  const field=document.getElementById('siteAddress');
  try {
    await navigator.clipboard.writeText(field.value);
    installNote.textContent='Link copied. Open it in your regular browser.';
  } catch {
    field.select();
    installNote.textContent='Copy the selected address and open it in your regular browser.';
  }
};
updateInstall();
if('serviceWorker' in navigator && location.protocol==='https:'){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
    document.getElementById('offlineNote').textContent='Core pages cached for offline use. File scanning and external sources may need internet.';
  }).catch(()=>{document.getElementById('offlineNote').textContent='Offline setup is unavailable here. Use the site online.';});
}
