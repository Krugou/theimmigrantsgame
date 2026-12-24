import { PolicyCard, PolicyId, GameState } from '../models/types';

// defined policy cards and their effects on immigration multiplier
export const policyCatalog: Record<PolicyId, PolicyCard> = {
  [PolicyId.openBorders]: {
    id: PolicyId.openBorders,
    name: 'Open Borders',
    description: 'More people arrive, but slightly more leave.',
    immigrationMultiplier: 1.2,
    emigrationMultiplier: 1.1,
  },
  [PolicyId.closedBorders]: {
    id: PolicyId.closedBorders,
    name: 'Closed Borders',
    description: 'Fewer people arrive, but far fewer leave.',
    immigrationMultiplier: 0.5,
    emigrationMultiplier: 0.25,
  },
};

export class PolicyService {
  static getActivePolicies(state: GameState): PolicyCard[] {
    return state.policies.map((id) => policyCatalog[id]).filter(Boolean);
  }

  static immigrationMultiplier(state: GameState): number {
    return this.getActivePolicies(state).reduce((m, p) => m * p.immigrationMultiplier, 1);
  }

  static emigrationMultiplier(state: GameState): number {
    return this.getActivePolicies(state).reduce((m, p) => m * p.emigrationMultiplier, 1);
  }

  /** Policies are mutually exclusive: enabling one replaces the current one. */
  static togglePolicy(state: GameState, id: PolicyId): GameState {
    return { ...state, policies: state.policies.includes(id) ? [] : [id] };
  }
}
