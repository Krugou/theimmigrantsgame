import { GameEvent } from '../models/types';

/** Pick the player's language from a stored event text; plain strings are used as they are. */
export const eventText = (text: GameEvent['title'], language?: string): string => {
  if (typeof text === 'string') {
    return text;
  }
  return (language?.startsWith('fi') ? text.fi : text.en) || text.en;
};
