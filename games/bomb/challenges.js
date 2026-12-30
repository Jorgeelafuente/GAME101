// Cada línea es una consigna para toda una ronda.
const topics = `Cosas que llevarías a una isla
Objetos que hay en una cocina
Animales que ponen huevos
Ciudades de España
Cosas que puedes encontrar en un bolsillo
Alimentos que crujen
Profesiones con uniforme
Objetos que tienen ruedas
Cosas que suelen ser rojas
Lugares donde se hace cola
Países de Europa
Animales que nadan
Objetos que funcionan con pilas
Ingredientes para una pizza
Cosas que se rompen al caer
Objetos de una mochila escolar
Deportes que usan pelota
Cosas que llevarías a la playa
Nombres de persona de cinco letras
Cosas que se pueden alquilar
Instrumentos musicales
Sitios donde se duerme
Cosas que dan miedo
Platos que se comen con cuchara
Objetos que tienen botones
Personajes de cuentos
Cosas que llevarías de acampada
Animales con cuatro patas
Algo que encontrarías en un hospital
Cosas que huelen bien
Juegos de mesa
Objetos que se pueden inflar
Cosas que hacen ruido de noche
Frutas y verduras verdes
Capitales del mundo
Cosas que verías en una boda
Objetos de un cuarto de baño
Cosas que vuelan
Marcas de coches
Prendas para el invierno
Objetos que se pueden doblar
Nombres de grupos musicales
Cosas que manchan la ropa
Algo que nunca prestarías
Excusas para llegar tarde
Cosas que se compran en una farmacia
Animales más pequeños que un gato
Lugares donde conviene guardar silencio
Cosas que caben en una caja de zapatos
Sabores de helado
Regalos de cumpleaños
Cosas que encuentras en un parque
Objetos que dan luz
Profesiones que empiezan por C
Cosas que puedes hacer sin internet
Objetos que se usan para limpiar
Cosas que te llevarías en una mudanza
Tipos de calzado
Destinos para unas vacaciones
Cosas que verías en un estadio
Animales con alas
Cosas que puedes desayunar
Objetos que se pierden con facilidad
Cosas que necesitas para una fiesta
Títulos de películas
Cosas que compras por kilos
Objetos de madera
Cosas que encontrarías en un hotel
Medios de transporte
Cosas que puedes hacer bajo la lluvia
Nombres para una mascota
Cosas que se pueden coleccionar
Comidas que se pueden comer con las manos
Cosas que sirven para medir
Cosas que encontrarías en un aeropuerto
Objetos con cremallera
Profesiones al aire libre
Cosas que se guardan en la nevera
Objetos de una caja de herramientas
Cosas que se pueden reciclar`.split("\n");

const letters = [
  ...Array.from("ABCDEFGHIJLMNOPRSTUV", l => "Empieza por " + l),
  ..."CA MA PA CO PE MO SA TE BO LA RE TI DA RA LI TA DE TO NA DO".split(" ")
    .map(pair => "Contiene " + pair)
];

export const decks = { topics, letters, mix: [...topics, ...letters] };
