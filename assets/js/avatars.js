// Sprites originales. Cada fila representa la mitad izquierda de un lienzo de 16 píxeles.
export const palette = ["#00D9FF","#A855F7","#FF9B42","#35D39A","#FF5577","#FFD166","#5B8CFF","#F472B6"];
export const extraColors=["#9FFFE4","#FF81BD","#CBFF58","#FFF1BA","#F0F6FF"];
const sprites = {
  Zorro: [
    ".kk.....",".kak....",".kawk..k",".kawwkaa",".kaaaaaa","..kaaaas","..kaaaaa",
    ".kaaakaa",".kswakwa","kkwwwwwk","..kwwwwk","...kkwww",".....kkk"
  ],
  Órbita: [
    "......kk","....kkww","...kwwaa","..kwwaaa",".kwwasss",".kwaskkk","kkaskkkk",
    "kakkkcww","kakkkccc","kskkkkkk",".kskaaaa","..kssaaa","...kkkkk","....kaww"
  ],
  Oni: [
    ".kk.....",".kwk....",".kawkkkk","..kaaaas","..ksaaaa",".kaakkas",".kskwwkk",
    "..kakkka",".kasaaka","..kskkka","..kawakk","...kawkw","....kssk",".....kkk"
  ],
  Kiwi: [
    ".....kkk","...kkaaa","..kaawwa",".kaawwaw",".kaaaakw",".kaaaakk","..kaaaaw",
    "..kassso","...kaaaa","..kaaskk",".kaasakk",".ksskkao","..kk.kkk"
  ],
  Gato: [
    "..k.....","..kk....","..kak...","..kawk.k","..kaakaa","..kaaaaa",".kaakkka",
    ".kakwwka","kkskkkka",".kaaaawo","kkswwwwk","..kwwwww","...kkkkk"
  ],
  Fantasma: [
    ".....kkk","...kkwwa","..kwwaaa",".kwaaaaa",".kawkmka",".kaakcka",".kaakkka",
    ".kaaaaaa",".ksaaakk",".kasaaaa",".kaassss","kasakasa","kskk.kak",".k....k."
  ],
  Píxel: [
    ".......k",".......o","...kkkkk","..kaawww","..kakkkk",".kskkccc","kakkkwcc",
    "kakkkccc","kskakkkk",".kkssaaa","..kakkkk","..kaakak","...kkkkk"
  ],
  Astro: [
    "....kkkk","...kwwwa","..kwakka",".kwakkkk",".kakwwkk",".kakwwkk",".kakkkkc",
    ".kskcccc",".ksakkkk",".kkaasak","kwakkakk","kwskaaka","kaskaaaa",".kk.kkkk"
  ],
  Rayo: [
    "......kk","....kkao","...kaaoa","kkkaaoaa","kwwkaaaa",".kskaakk","..kkakww",
    ".kssakkk","..kkasaa","...kaswk","....kask",".....kkw","......kk"
  ],
  Calavera: [
    ".....kkk","...kkwww","..kwwwww",".kwwwwww",".kawwwww",".kawkkkw",".kakkkck",
    ".kakkkkw","..kwwwwk","..kaawka","...kkwww","....kwkw","....kaka",".....kkk"
  ],
  Oso: [
    "..kkk...",".kwwwkkk",".kwkaaaa",".kakaaaa","..kaaaaa",".kaaakka",".kaawkka",
    ".kaawwwk",".ksawwwk","..kswwwk","..ksawww","...kkkkk"
  ],
  Alien: [
    "...kk...", "....ka..",".....kkk","..kkkaaa",".kaaaawa","kaakaaaa","kakkkkaa",
    "kaksckka",".kakkkka","..kaaaak","...kssaa","....kkka","......kk"
  ]
};
Object.assign(sprites,{
  Cometa:["......kk","....kkwa","...kawaa","..kawaaa",".kaaaakk","kaakakww","kaakakkk",".kskaaaa","..kasssa","...kakwa","...kkakw","....kksk"],
  Lince:["k.......","kak..kkk","kwakaaas","kaawkaaa",".kaaakka","..kakkww","..kakkkk",".kaawwwk","..ksswwk","...kkaww",".....kkk"],
  Prisma:[".....kkk","...kkwaa","..kwawaa",".kwawaaa","kwwaaaaa","kaakkkkk","kakkkccc",".kakkcww","..kakkkk","...kawaa","....kass",".....kkk"],
  Dragón:["..k.....","..kak...","k.kawk.k","kakaakaa",".kssaaaa","..kaakka",".kakkkww","kaakkkkk","ksakaaka",".kakaaao","..kkwkkk","....kwwa",".....kkk"],
  Corona:[".......o","...o..kk","k..kk.ka","ka.kaaka","kaakawka",".kaaaaaa",".koaaaoo",".kkkkkkk","..kaakcc","..ksakkk","...kaaww","....kass",".....kkk"]
});
export const icons = ["Inicial", ...Object.keys(sprites)];
export const escapeHTML = value => String(value).replace(/[&<>"']/g,c=>({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
})[c]);
const paths = new Map();
for (const [name,rows] of Object.entries(sprites)) {
  const tiles = {};
  rows.forEach((row,y)=>[...row].forEach((symbol,x)=>{
    if (symbol === ".") return;
    tiles[symbol]=(tiles[symbol]||"")+`M${x} ${y}h1v1h-1zM${15-x} ${y}h1v1h-1z`;
  }));
  const colors={k:"#090c20",w:"#fff9ef",a:"currentColor",s:"#444376",o:"#ffc263",c:"#62fff1",m:"#fff"};
  paths.set(name,`<svg viewBox="0 -1 16 ${rows.length+2}" shape-rendering="crispEdges" aria-hidden="true">${
    Object.entries(tiles).map(([key,path])=>`<path fill="${colors[key]}" d="${path}"/>`).join("")
  }</svg>`);
}
export function avatar(p,size=44) {
  const color=[...palette,...extraColors].includes(p.color)?p.color:palette[0];
  const frame=Number.isInteger(p.frame)&&p.frame>=1&&p.frame<=5?p.frame:0;
  const art=paths.get(p.avatar);
  const initial=Array.from((p.name||"?").trim())[0] || "?";
  return `<span class="g101-face frame-${frame}" style="--face:${color};--size:${size}px" aria-hidden="true">${art||`<b>${escapeHTML(initial.toUpperCase())}</b>`}</span>`;
}
