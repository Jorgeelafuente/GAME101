# ==========================================
# GAME 101
# Instalador V0.9 -> V1.0 Arcade & Club
# ==========================================

from pathlib import Path
import re
import subprocess


files = {}


def load(name):

    files[name] = Path(name).read_text(
        encoding='utf-8'
    )


def pattern(s):

    # Permitir diferencias de indentación
    # y saltos de línea.

    return re.compile(
        r'\s*'.join(
            re.escape(c)
            for c in s
            if not c.isspace()
        )
    )


def replace(name, old, new, count=1):

    p = pattern(old)

    matches = list(
        p.finditer(files[name])
    )

    if len(matches) != count:

        raise ValueError(
            f'{name}: se esperaban {count} '
            f'coincidencias de {old[:90]!r}; '
            f'encontradas {len(matches)}'
        )

    files[name] = p.sub(
        lambda _: new,
        files[name]
    )


def cut(
    name,
    start,
    end,
    new='',
    inclusive=False
):

    a = list(
        pattern(start).finditer(files[name])
    )

    if len(a) != 1:

        raise ValueError(
            f'{name}: inicio ambiguo: {start}'
        )

    b = pattern(end).search(
        files[name],
        a[0].end()
    )

    if b is None:

        raise ValueError(
            f'{name}: final no encontrado: {end}'
        )

    files[name] = (

        files[name][:a[0].start()]

        + new

        + '\n    '

        + files[name][
            b.end() if inclusive else b.start():
        ]
    )


# CARGAR LOS ARCHIVOS EXISTENTES

for n in (

    'index.html',

    'scene04.js',

    'room07.js',

    'room08.js',

    'world.js',

    'sw.js',

    'club10.js'

):

    load(n)


# ==========================================
# ESCENARIO PRINCIPAL
# ==========================================

n = 'scene04.js'


replace(

    n,

    "B(0,-.15,0,18,.30,18,'#31535e');",

    "B(0,-.15,0,18,.30,18,'#344d53');"
)


# Entrada y salida de los visitantes.

replace(

    n,

    "B(0,2.4,9,18.3,4.8,.22,'#393442');",

    """
    B(-5.325,2.4,9,7.65,4.8,.22,'#363e43');

    B(5.325,2.4,9,7.65,4.8,.22,'#363e43');

    B(0,3.8,9,3,2,.22,'#363e43');

    B(0,-.12,9.3,3.2,.24,1.3,'#33474a');
    """
)


replace(

    n,

    "B(s*8.83,2.2,v,.13,3.8,1.8,'#292e40');",

    "B(s*8.83,2.2,v,.13,3.8,1.8,'#3c474b');"
)


replace(

    n,

    "B(v,2.2,s*8.83,1.8,3.8,.13,'#303346');",

    """
    if(s<0||Math.abs(v)>2.45)
        B(v,2.2,s*8.83,1.8,3.8,.13,'#3a4247');
    """
)


replace(

    n,

    "B(v+.94,2.2,s*8.72,.12,4.4,.17,'#5d6070');",

    """
    if(s<0||Math.abs(v+.94)>1.65)
        B(v+.94,2.2,s*8.72,.12,4.4,.17,'#555b5e');
    """
)


replace(

    n,

    "B(0,y,s*8.61,17.2,.05,.05,'#ad83fa',1);",

    """
    if(s<0||y>2.8){

        B(0,y,s*8.61,17.2,.045,.05,'#79a7aa',.7);

    }else{

        for(const side of [-1,1])

            B(
                side*5.15,y,8.61,
                6.9,.045,.05,'#79a7aa',.7
            );
    }
    """
)


# Retirar la antigua puerta fija.

cut(

    n,

    "B(0,1.35,8.75,3,2.65,.18,'#172331');",

    'g.layer=3;'
)


# ==========================================
# NUEVAS MÁQUINAS RECREATIVAS
# ==========================================

cut(

    n,

    'g.cabinet(w,',

    "m.screen=texture(m,0,2.04,.617,w-.30,.88,'','',col);",

    """
    const dark='#22292c';

    const trim='#454d50';

    const metal='#879398';

    g.cabinet(

        w,

        [
            [0,-.62],
            [0,.66],
            [1.08,.66],
            [1.23,.99],
            [1.39,.99],
            [1.50,.47],
            [2.43,.47],
            [2.60,.69],
            [2.98,.69],
            [3.10,.48],
            [3.10,-.62]
        ],

        dark,

        '#303c40'
    );

    B(0,.12,.02,w-.06,.16,1.38,'#171c1f');

    B(0,.62,.685,w-.23,.88,.065,'#353f43');

    B(0,.62,.733,w*.47,.55,.055,'#151c20');

    B(0,.64,.768,w*.42,.47,.026,'#232a2d');

    // Monedero físico.

    for(const x of [-w*.12,w*.12]){

        B(x,.71,.790,.13,.115,.025,metal);

        B(x,.73,.806,.058,.018,.012,'#0c1012');

        B(x,.48,.795,.035,.035,.012,'#a8b0ad');
    }

    // Molduras laterales.

    for(const side of [-1,1]){

        B(
            side*(w/2-.035),1.98,.52,
            .06,1.18,.12,trim
        );

        B(
            side*(w/2-.035),.65,.69,
            .06,1.07,.08,metal
        );

        B(
            side*(w/2-.035),2.82,.73,
            .06,.47,.12,metal
        );

        B(
            side*(w/2+.009),1.75,-.10,
            .025,2.25,.78,col,.12
        );

        for(let j=0;j<5;j++){

            B(
                side*(w/2-.20),
                2.53+j*.025,
                .64,
                .19,.012,.02,
                '#141a1d'
            );
        }
    }

    // Monitor y marco.

    B(
        0,2.04,.49,
        w-.14,1.14,.20,'#4a5458'
    );

    B(
        0,2.04,.61,
        w-.25,1.02,.08,'#0d1418'
    );

    B(
        0,2.83,.71,
        w-.13,.46,.12,'#20272b'
    );

    B(
        0,3.09,.29,
        w-.05,.055,.65,'#424d50'
    );

    // Panel de mandos único.

    B(
        0,1.35,.76,
        w-.08,.10,.46,'#232e33'
    );

    B(
        0,1.30,1.00,
        w-.08,.06,.04,metal
    );

    C(
        -w*.32,1.50,.77,
        .026,.18,'#afb6b6',0,16
    );

    oval(
        g,-w*.32,1.62,.77,
        .074,.074,.074,col,16,8
    );

    m.buttons=[

        [-w*.10,'#4e8ea9','prev'],

        [w*.07,'#c59b57','next'],

        [w*.24,'#c75d5d','start'],

        [w*.39,'#77aa83','back']
    ];

    for(const [x,c] of m.buttons){

        C(
            x,1.415,.79,
            .087,.033,'#12191c',0,18
        );

        C(
            x,1.444,.79,
            .068,.035,c,.12,18
        );
    }

    g.place=null;

    // Rótulos proporcionados.

    texture(
        m,0,2.83,.78,
        w-.22,.35,
        m.tag+' '+m.name,
        'GAME 101 · 1 € / PARTIDA',
        col
    );

    texture(
        m,0,.26,.73,
        w-.28,.16,
        'GAME 101',
        'ARCADE SERIES',
        '#a1bfc2'
    );

    for(const side of [-1,1]){

        const q=transform(
            [side*(w/2+.025),0,-.10],
            m
        );

        texture(

            {
                x:q[0],
                z:q[2],
                rot:m.rot+side*Math.PI/2
            },

            0,1.75,0,

            .69,1.34,

            m.tag,

            m.name,

            col
        );
    }

    m.screen=texture(
        m,0,2.04,.657,
        w-.32,.91,
        '','',col
    );
    """,

    True
)


# ==========================================
# ELIMINAR GEOMETRÍAS DUPLICADAS
# ==========================================

n = 'room07.js'


replace(

    n,

    "box(g,0,1.35,8.85,3.05,2.7,.05,'#060910');",

    """
    box(
        g,0,1.35,9.65,
        3.05,2.7,.05,'#11171b'
    );

    box(
        g,-1.62,1.35,9.15,
        .12,2.7,1.05,'#323b40'
    );

    box(
        g,1.62,1.35,9.15,
        .12,2.7,1.05,'#323b40'
    );

    box(
        g,0,2.72,9.15,
        3.2,.12,1.05,'#323b40'
    );
    """
)


cut(

    n,

    'for(const m of machines){g.place=m;',

    'g.place=null;'
)


# ==========================================
# ECONOMÍA DEL JUGADOR
# ==========================================

n = 'room08.js'


# Permitir acumular más de 14 euros.

replace(

    n,

    'a.balance<=14',

    'Number.isSafeInteger(a.balance)'
)


# Monedero compartido con CLUB 101.

cut(

    n,

    'function pay()',

    'function buy(id)',

    """
    function spend(amount){

        if(

            !Number.isSafeInteger(amount)||

            amount<1||

            state.balance<amount
        ){

            toast('Saldo insuficiente');

            return false;
        }

        state.balance-=amount;

        save();

        return true;
    }

    function pay(){

        return spend(1);
    }

    function credit(amount){

        if(

            Number.isSafeInteger(amount)&&

            amount>0
        ){

            state.balance=Math.min(

                Number.MAX_SAFE_INTEGER,

                state.balance+amount
            );

            save();
        }
    }

    function refund(){

        credit(1);
    }
    """
)


# Experiencia por comprar bebidas.

replace(

    n,

    'state.pending=id;save();',

    """
    state.pending=id;

    save();

    window.PROGRESS10?.add(15,'compra');
    """
)


replace(

    n,

    'pay, refund, getDrink',

    'pay, spend, credit, refund, getDrink'
)


# Retirar la decoración superpuesta.

cut(

    n,

    'for(const m of machines){g.place=m;',

    'g.place=null;'
)


# ==========================================
# ILUMINACIÓN MÁS NATURAL
# ==========================================

replace(

    n,

    'vec3 ambient=mix(vec3(.39,.42,.55),vec3(.73,.77,.85),sky);',

    'vec3 ambient=mix(vec3(.29,.31,.34),vec3(.60,.62,.65),sky);'
)


replace(

    n,

    'vec3(.72,.86,1.),2.2',

    'vec3(.90,.94,1.),2.2'
)


replace(

    n,

    'vec3(1.,.72,.86),2.2',

    'vec3(1.,.88,.82),2.2'
)


replace(

    n,

    'vec3(.23,.77,.92),1.5',

    'vec3(.23,.77,.92),.75'
)


replace(

    n,

    'vec3(.85,.28,.66),1.5',

    'vec3(.85,.28,.66),.75'
)


replace(

    n,

    'c=mix(vec3(luma),c,1.09);',

    'c=mix(vec3(luma),c,1.02);'
)


# ==========================================
# INTEGRACIÓN CON WORLD.JS
# ==========================================

n = 'world.js'


replace(

    n,

    'const upgraded=ROOM08.upgradeRenderer(R);',

    """
    const upgraded=ROOM08.upgradeRenderer(R);

    AVATAR09.setSmooth(!!R.gl);
    """
)


# Añadir puerta CLUB 101.

replace(

    n,

    'R.mesh(geo);',

    """
    CLUB10.decorate(geo,texture);

    R.mesh(geo);
    """
)


# Activar nuevo sistema de visitantes.

replace(

    n,

    'const crowd09=AVATAR09.createCrowd(canWalk);',

    """
    const crowd09=VISITORS10.create(
        canWalk,machines,LIFE.zones
    );

    let gameRewarded=false;

    let realLast=0;
    """
)


# Experiencia por consumir bebidas.

replace(

    n,

    'sipColor=d.color;',

    """
    PROGRESS10.add(25,'bebida');

    sipColor=d.color;
    """
)


# Recompensa única por partida.

replace(

    n,

    'playing=next;',

    """
    playing=next;

    gameRewarded=false;
    """
)


# Entrar a la sala independiente.

replace(

    n,

    'activity=z;',

    """
    if(z===CLUB10.door){

        CLUB10.open();

        refresh();

        return;
    }

    activity=z;
    """
)


# Permitir seleccionar la puerta.

replace(

    n,

    '[...LIFE.zones,ROOM08.vending,AVATAR09.shop]',

    """
    [
        ...LIFE.zones,

        ROOM08.vending,

        AVATAR09.shop,

        CLUB10.door
    ]
    """,

    2
)


# Pausar el salón al entrar al club.

replace(

    n,

    'function animate(t){',

    """
    function animate(t){

        if(CLUB10.isOpen()){

            last=0;

            realLast=0;

            requestAnimationFrame(animate);

            return;
        }
    """
)


# Experiencia mientras estamos sentados.

replace(

    n,

    'last=t;',

    """
    last=t;

    const elapsed=realLast

        ?Math.min(2,(t-realLast)/1000)

        :0;

    realLast=t;

    PROGRESS10.tick(

        elapsed,

        activity?.kind==='seat'&&

        mode==='zone'&&

        !menuOpen&&

        !dirOpen
    );

    PROGRESS10.hud.hidden=

        mode==='cinema'||

        (!!playing&&!cabinet);
    """
)


# Experiencia de futuros videojuegos.

replace(

    n,

    'spec().update(playing,dt,k,beep);',

    """
    spec().update(playing,dt,k,beep);

    if(playing.end&&!gameRewarded){

        gameRewarded=true;

        PROGRESS10.add(
            50,
            'partida completada'
        );
    }
    """
)


# Animaciones y tiempo de los visitantes.

replace(

    n,

    'stride+=dist*6;',

    'stride+=dist*7.2;'
)


replace(

    n,

    'crowdClock+=dt;',

    'crowdClock+=elapsed;'
)


replace(

    n,

    'crowd09.update(g,crowdClock,walk.pos);',

    """
    crowd09.update(

        g,

        crowdClock,

        walk.pos,

        activity?.kind==='seat'

            ?activity.id

            :null
    );
    """
)


# Apertura de las puertas por los NPC.

replace(

    n,

    'secret.draw(dt,exploring(),cinema?.door||0);',

    """
    secret.draw(

        dt,

        exploring(),

        mode==='cinema'

            ?(cinema?.door||0)

            :crowd09.door()
    );
    """
)


files[n] = files[n].replace(

    'V0.9',

    'V1.0'
)


# ==========================================
# INDEX.HTML
# ==========================================

n = 'index.html'


replace(

    n,

    '</head>',

    """
    <link rel="stylesheet" href="life10.css">

    </head>
    """
)


replace(

    n,

    '<script src="avatar09.js" defer></script>',

    """
    <script src="progress10.js" defer></script>

    <script src="fashion10.js" defer></script>

    <script src="avatar10.js" defer></script>

    <script src="visitors10.js" defer></script>

    <script src="club10.js" defer></script>
    """
)


# ==========================================
# ACTUALIZAR LA CACHÉ OFFLINE
# ==========================================

n = 'sw.js'


replace(

    n,

    "const CACHE='game101-v09-1';",

    "const CACHE='game101-v10-club1';"
)


replace(

    n,

    "'./avatar09.js'",

    """
    './avatar09.js',

    './avatar10.js',

    './life10.css',

    './progress10.js',

    './fashion10.js',

    './visitors10.js',

    './club10.js'
    """
)


# ==========================================
# COMPROBACIÓN DE FORMATO DEL CLUB
# ==========================================

files['club10.js'] = re.sub(

    r'return[ \t]*\r?\n\s*(?=Math\.abs\(p\[0\]\))',

    'return ',

    files['club10.js']
)


# ==========================================
# VALIDAR ANTES DE GUARDAR
# ==========================================

for name, source in files.items():

    if name.endswith('.js'):

        subprocess.run(

            [
                'node',
                '--check',
                '--input-type=commonjs'
            ],

            input=source,

            text=True,

            check=True
        )


for name in (

    'progress10.js',

    'fashion10.js',

    'avatar10.js',

    'visitors10.js'

):

    subprocess.run(

        ['node', '--check', name],

        check=True
    )


assert Path('life10.css').is_file()


# Solo guardar cuando todas las
# comprobaciones anteriores hayan pasado.

for name, source in files.items():

    Path(name).write_text(

        source,

        encoding='utf-8'
    )


print(

    'V1.0 instalada. '

    'Los archivos originales se conservan '

    'en el historial Git.'
)
