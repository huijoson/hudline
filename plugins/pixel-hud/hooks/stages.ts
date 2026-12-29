import { MASTERS_STAGE } from './masters'
import { QUEST_STAGE } from './quest'
import { SLIME_STAGE } from './slime'
import type { Stage } from './stage'

export function selectStage(option: unknown): Stage {
  if (option === 'quest') return QUEST_STAGE
  return option === 'masters' ? MASTERS_STAGE : SLIME_STAGE
}
