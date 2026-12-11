/**
 * Sidebar PC dan tablet: tetap tampil sebagai panel penuh atau mini bar ikon.
 * Menu tidak pernah menutup sidebar; tombol header hanya mengubah lebarnya.
 */
const SIDEBAR_STORAGE_KEY = 'berasn_sidebar_open_v1';
const SIDEBAR_MIN_WIDTH = 768;
function sidebarSavedPreference() {
  try { const v=localStorage.getItem(SIDEBAR_STORAGE_KEY); return v==='1'?true:v==='0'?false:null; }
  catch (_) { return null; }
}
function applySidebarState(expanded) {
  const available=window.innerWidth>=SIDEBAR_MIN_WIDTH;
  document.body.classList.toggle('sidebar-open',!!expanded&&available);
  document.body.classList.toggle('sidebar-collapsed',!expanded&&available);
  const btn=document.getElementById('sidebar-close-btn');
  if(btn){
    btn.title=expanded?'Perkecil menu':'Perbesar menu';
    btn.setAttribute('aria-label',btn.title);
    btn.innerHTML=expanded
      ? '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7"/></svg>'
      : '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 5l7 7-7 7M5 5l7 7-7 7"/></svg>';
  }
}
function setSidebarOpen(expanded,persist=true){
  applySidebarState(expanded);
  if(persist)try{localStorage.setItem(SIDEBAR_STORAGE_KEY,expanded?'1':'0');}catch(_){}
}
function isSidebarOpen(){return document.body.classList.contains('sidebar-open');}
function initSidebar(){
  const saved=sidebarSavedPreference();
  applySidebarState(saved===null?true:saved);
  window.addEventListener('resize',()=>{
    const pref=sidebarSavedPreference();
    applySidebarState(pref===null?true:pref);
  });
}
initSidebar();
