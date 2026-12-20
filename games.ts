export type GameId = 'detective' | 'escape' | 'quiz' | 'survival';
export type Game = { id: GameId; title: string; category: string; icon: string; description: string; accent: string; players: string; difficulty: string; reward: number };
export const games: Game[] = [
  { id:'detective', title:'Detective Mystery', category:'Investigation', icon:'🕵️', description:'Interrogate suspects, connect evidence and solve a case.', accent:'violet', players:'Solo', difficulty:'Medium', reward:250 },
  { id:'escape', title:'Escape Room', category:'Puzzle', icon:'🚪', description:'Decode clues, unlock rooms and find your way out.', accent:'cyan', players:'Solo', difficulty:'Easy', reward:180 },
  { id:'quiz', title:'Brain Quiz', category:'Knowledge', icon:'🧠', description:'Test your knowledge with quick, adaptive rounds.', accent:'amber', players:'Solo', difficulty:'Mixed', reward:150 },
  { id:'survival', title:'Survival Challenge', category:'Adventure', icon:'🏝️', description:'Make smart choices, manage resources and survive.', accent:'green', players:'Solo', difficulty:'Hard', reward:220 },
];
export const gameById = (id: string) => games.find(g => g.id === id);
export const initialPrompt = (id: GameId) => ({
  detective: 'A prototype has disappeared from a small technology office. Three people were present: Alex (engineer), Sara (manager), and Daniel (security officer). A door log, a partial login record and an unplugged camera are available. Start the investigation with a concise case briefing and one initial clue. Do not reveal the culprit until the player explicitly asks to reveal the solution.',
  escape: 'The player wakes in a quiet observatory. The exit is locked with a four-digit keypad. There is a star chart, a desk drawer and a note reading “count what never moves”. Start with a vivid room description and one discoverable clue. Keep the puzzle logically solvable; do not reveal the code until asked.',
  quiz: 'Start a five-question general knowledge challenge. Ask one question at a time with four options labelled A-D. Vary topics and difficulty. Explain the answer after the player responds. Track correct answers.',
  survival: 'The player is stranded on a fictional island after a storm. They have one water bottle, a small first-aid kit and a damaged radio. Start with the situation and offer three meaningful, safe choices. Track health, water and progress. Keep it fictional and non-graphic.'
} as Record<GameId,string>)[id];
