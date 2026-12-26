import type { StepId, SubnetId } from '@shared/types'

export const SUBNETS: Record<SubnetId, { netuid: number; name: string; team: string; role: string; does: string; url: string }> = {
  sn22: {
    netuid: 22,
    name: 'Desearch',
    team: 'Desearch',
    role: 'Search & reading',
    does: 'Reads articles and posts, searches the open web and X for who else is reporting the claim.',
    url: 'https://desearch.ai',
  },
  sn13: {
    netuid: 13,
    name: 'Data Universe',
    team: 'Macrocosmos',
    role: 'Social spread',
    does: 'Pulls live X and Reddit posts to see how fast it is spreading, who started it and who is pushing it.',
    url: 'https://www.macrocosmos.ai',
  },
  sn32: {
    netuid: 32,
    name: 'It’s AI',
    team: 'It’s AI',
    role: 'AI-text detection',
    does: 'Scores how much of an article or caption reads as machine-written.',
    url: 'https://its-ai.org',
  },
  sn64: {
    netuid: 64,
    name: 'Chutes',
    team: 'Rayon Labs',
    role: 'Reasoning & vision',
    does: 'Open models on decentralized GPUs read screenshots, pull out the claim and weigh the evidence into a verdict.',
    url: 'https://chutes.ai',
  },
}

export const STEPS: { id: StepId; label: string; subnet?: SubnetId }[] = [
  { id: 'read', label: 'Reading what you sent' },
  { id: 'claim', label: 'Pulling out the claim', subnet: 'sn64' },
  { id: 'web', label: 'Searching the open web', subnet: 'sn22' },
  { id: 'x', label: 'Searching posts on X', subnet: 'sn22' },
  { id: 'spread', label: 'Tracing the spread on X & Reddit', subnet: 'sn13' },
  { id: 'aitext', label: 'Testing for AI-written text', subnet: 'sn32' },
  { id: 'verdict', label: 'Weighing the evidence', subnet: 'sn64' },
]
