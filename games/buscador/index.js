// Módulo de presentación. No requiere participantes ni guarda resultados.
export default {
  id:"buscador", name:"El buscador",
  getConfig(){return {};},
  start(){},
  render(container){
    const ticks=Array.from({length:60},(_,i)=>
      `<path transform="rotate(${6*i} 150 150)" d="M150 20v${i%5===0?10:4}" stroke="${i%5===0?"#81fbe7":"#3f7781"}" stroke-width="2"/>`).join("");
    container.innerHTML=`<section class="finder101">
      <div class="fd-head"><span>GAME 101</span><span>01 / 01</span></div>
      <svg viewBox="0 0 300 300" aria-hidden="true">
        <defs>
          <radialGradient id="fdHalo"><stop stop-color="#34ebd0" stop-opacity=".38"/><stop offset="1" stop-color="#34ebd0" stop-opacity="0"/></radialGradient>
          <linearGradient id="fdDial" x2="1" y2="1"><stop stop-color="#a8fff3"/><stop offset="1" stop-color="#00b6c8"/></linearGradient>
          <pattern id="fdGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#255961" stroke-width=".6"/></pattern>
        </defs>
        <circle cx="150" cy="150" r="118" fill="url(#fdGrid)"/>
        <circle cx="150" cy="150" r="145" fill="url(#fdHalo)"/>
        <g fill="none" stroke="#427d88">${[50,84,114,139].map(r=>`<circle cx="150" cy="150" r="${r}"/>`).join("")}
          <path d="M0 150H300M150 0V300" opacity=".7"/></g>
        ${ticks}
        <g transform="rotate(34 150 150)"><path d="M150 48l-23 102 23-10 23 10Z" fill="url(#fdDial)"/>
        <path d="M150 252l-23-102 23 10 23-10Z" fill="#8571ff"/></g>
        <circle cx="150" cy="150" r="11" fill="#081725" stroke="#affff7" stroke-width="3"/>
        <circle cx="150" cy="150" r="4" fill="white"/>
      </svg>
      <div class="fd-label">MODO EXCLUSIVO</div>
      <h1>El buscador</h1>
      <p>Interfaz en preparación</p>
      <button type="button" class="button button-full" disabled>PRÓXIMAMENTE</button>
    </section>`;
  },
  destroy(){}
};
