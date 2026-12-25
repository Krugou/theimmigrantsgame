import {
  Building,
  Building2,
  Fence,
  Home,
  LucideIcon,
  Moon,
  Mountain,
  Orbit,
  Pickaxe,
  Rocket,
  Satellite,
  Signpost,
  Snowflake,
  Sun,
  Trees,
  Waves,
} from 'lucide-react';
import { TerritoryType } from '../models/types';

export interface TerritoryVisual {
  icon: LucideIcon;
  color: string;
}

export const territoryVisuals: Record<TerritoryType, TerritoryVisual> = {
  [TerritoryType.rural]: { icon: Trees, color: '#8fce7a' },
  [TerritoryType.suburbs]: { icon: Home, color: '#f0b46a' },
  [TerritoryType.urban]: { icon: Building2, color: '#7db4ff' },
  [TerritoryType.metropolis]: { icon: Building, color: '#f59ac0' },
  [TerritoryType.border]: { icon: Signpost, color: '#ff9b7a' },
  [TerritoryType.coastal]: { icon: Waves, color: '#5cc8ee' },
  [TerritoryType.caves]: { icon: Pickaxe, color: '#c9a987' },
  [TerritoryType.underground]: { icon: Fence, color: '#d8b95c' },
  [TerritoryType.mountains]: { icon: Mountain, color: '#a9bccf' },
  [TerritoryType.desert]: { icon: Sun, color: '#ffc95e' },
  [TerritoryType.arctic]: { icon: Snowflake, color: '#a5e4f5' },
  [TerritoryType.moon]: { icon: Moon, color: '#dcdff0' },
  [TerritoryType.orbital]: { icon: Orbit, color: '#8fb0ff' },
  [TerritoryType.spaceStation]: { icon: Satellite, color: '#7fe0cb' },
  [TerritoryType.interstellar]: { icon: Rocket, color: '#c3a6ff' },
};
