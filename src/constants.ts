export enum Side {
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
}

export interface Branch {
  id: number;
  side: Side;
  heightOffset: number;
}

export type GameState = 'START' | 'PLAYING' | 'GAME_OVER';

export const TREE_WIDTH = 80;
export const BRANCH_SPACING = 200;
export const PLAYER_SIZE = 60;
export const GAME_SPEED = 10;
