import { Storage } from "./storage.js";

const DEFAULT_SETTINGS = {
  sound: true,
  vibration: true,
  animations: true
};

export const Settings = {
  getAll() {
    return {
      ...DEFAULT_SETTINGS,
      ...Storage.getSettings()
    };
  },

  get(key) {
    return this.getAll()[key];
  },

  set(key, value) {
    if (!Object.hasOwn(DEFAULT_SETTINGS, key)) {
      return false;
    }

    return Storage.setSetting(key, Boolean(value));
  },

  reset() {
    Object.entries(DEFAULT_SETTINGS).forEach(
      ([key, value]) => {
        Storage.setSetting(key, value);
      }
    );

    return true;
  }
};
