import { Storage } from "./storage.js";

import {palette, extraColors, icons} from "./avatars.js";

function profile(input,index) {
  return {
    avatar:icons.includes(input.avatar)?input.avatar:"Inicial",
    frame:Number.isInteger(input.frame)&&input.frame>=0&&input.frame<=5?input.frame:0,
    color:[...palette,...extraColors].includes(input.color)?input.color:palette[index%palette.length]
  };
}

function createId() {
  return "player_" +
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8);
}

export const Players = {
  getAll() {
    return Storage.getPlayers();
  },

  add(name,options={}) {
    const cleanName = String(name || "").trim();

    if (!cleanName) {
      return {
        success: false,
        message: "Escribe un nombre."
      };
    }

    if (cleanName.length > 22) {
      return {
        success: false,
        message: "El nombre no puede superar 22 caracteres."
      };
    }

    const players = Storage.getPlayers();

    const duplicate = players.some(
      player =>
        player.name.toLowerCase() === cleanName.toLowerCase()
    );

    if (duplicate) {
      return {
        success: false,
        message: "Ese jugador ya existe."
      };
    }

    const player = {
      id: createId(),
      name: cleanName,
      ...profile(options,players.length),
      createdAt: new Date().toISOString()
    };

    players.push(player);

    if(!Storage.setPlayers(players))return {success:false,message:'No se pudo guardar en este navegador.'};

    return {
      success: true,
      player
    };
  },

  rename(id,name) {
    return this.update(id,{name}).success;
  },

  update(id,changes) {
    const players=Storage.getPlayers();
    const i=players.findIndex(p=>p.id===id);
    if(i<0)return {success:false,message:"No se ha encontrado el jugador."};
    const name=String(changes.name??players[i].name).trim();
    if(!name || name.length>22)return {success:false,message:"Escribe entre 1 y 22 caracteres."};
    if(players.some(p=>p.id!==id && p.name.toLowerCase()===name.toLowerCase()))
      return {success:false,message:"Ese jugador ya existe."};
    Object.assign(players[i],{name},profile({...players[i],...changes},i));
    if(!Storage.setPlayers(players))return {success:false,message:"No se pudo guardar el perfil."};
    return {success:true,player:players[i]};
  },

  remove(id) {
    const players = Storage.getPlayers();

    const updated = players.filter(
      player => player.id !== id
    );

    if (updated.length === players.length) {
      return false;
    }

    return Storage.setPlayers(updated);
  }
};
