import { EventEmitter } from 'events';

// Create a global event emitter instance that persists across Next.js hot-reloads
if (!global.productEvents) {
  global.productEvents = new EventEmitter();
  global.productEvents.setMaxListeners(100);
}

export const productEvents = global.productEvents;
