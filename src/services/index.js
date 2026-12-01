/**
 * Green Hive Service Layer
 * Re-exports all domain services for modular, clean, and decoupled architecture.
 */

export { authService, DEMO_CREDENTIALS } from './authService';
export { userService } from './userService';
export { itemsService } from './itemsService';
export { messagesService } from './messagesService';
export { recyclingService } from './recyclingService';
export { mapService } from './mapService';
export { learnService } from './learnService';
export { contactService } from './contactService';
export { request as apiClient } from './apiClient';

// Default export combining all services
import { authService } from './authService';
import { userService } from './userService';
import { itemsService } from './itemsService';
import { messagesService } from './messagesService';
import { recyclingService } from './recyclingService';
import { mapService } from './mapService';
import { learnService } from './learnService';
import { contactService } from './contactService';

export const api = {
  auth: authService,
  user: userService,
  leaderboard: {
    getLeaderboard: () => userService.getLeaderboard(),
  },
  items: itemsService,
  messages: messagesService,
  recycling: recyclingService,
  map: mapService,
  learn: learnService,
  contact: contactService,
};

export default api;

