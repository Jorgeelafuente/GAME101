// El cambio de pantalla requiere una pulsación y conserva la vista actual.
const toggle=document.querySelector("#screen-toggle");
const doc=document.documentElement;
const enter=doc.requestFullscreen||doc.webkitRequestFullscreen;
const leave=document.exitFullscreen||document.webkitExitFullscreen;
const active=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
function update(){
  const full=active();
  toggle.setAttribute("aria-pressed",String(full));
  toggle.title=full?"Salir de pantalla completa":"Pantalla completa";
  toggle.setAttribute("aria-label",toggle.title);
  toggle.querySelector("path").setAttribute("d",full?
    "M8 3V8H3M16 3V8H21M3 16H8V21M21 16H16V21":
    "M3 9V3H9M15 3H21V9M3 15V21H9M21 15V21H15");
}
if(toggle&&enter&&leave&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true)){
  toggle.hidden=false;update();
  for(const name of ["fullscreenchange","webkitfullscreenchange"])document.addEventListener(name,update);
  toggle.addEventListener("click",async()=>{
    try{
      if(active())await leave.call(document);
      else await enter.call(doc);
    }catch{
      const toast=document.createElement("div");
      toast.className="toast";
      toast.textContent="El navegador no ha permitido cambiar la pantalla completa.";
      document.getElementById("toast-container")?.append(toast);
      setTimeout(()=>toast.remove(),3000);
    }
    update();
  });
}
