import * as DBModels from './models/index.js';

(async () => {
  try {
    const modelsToSync = [
      DBModels.User
    ];

    for (const mdl of modelsToSync) {
      await mdl.sync({ alter: true });
      console.log(`${mdl.name} synced successfully`);
    }
  } catch (err) {
    console.error('Error during DB sync:', err);
  }
})();