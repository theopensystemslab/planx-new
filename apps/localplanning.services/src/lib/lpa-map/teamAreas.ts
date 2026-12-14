/**
 * Maps PlanX team slugs to the local planning authority (LPA) references they
 * cover, so teams can be coloured on the homepage map.
 *
 * References are planning.data.gov.uk `local-planning-authority` codes
 * (E60000xxx), matching `reference` in ./boundaries.geojson. Find one at
 * https://www.planning.data.gov.uk/dataset/local-planning-authority
 *
 * Teams' `boundary_url` can't be used for this: it points to a mix of LPA and
 * district datasets, and not every shared service lists all its areas.
 *
 * When a new LPA team is onboarded, add it here; the build logs a warning
 * for any team that's missing.
 * - A shared planning service lists every LPA it covers
 * - An empty array marks a team intentionally left off the map
 *   (e.g. one with no single geographic area)
 */
export const TEAM_AREAS: Record<string, string[]> = {
  "barking-and-dagenham": ["E60000202"],
  barnet: ["E60000203"],
  birmingham: ["E60000130"],
  brent: ["E60000205"],
  buckinghamshire: ["E60000331"],
  camden: ["E60000188"],
  canterbury: ["E60000254"],
  coventry: ["E60000131"],
  doncaster: ["E60000065"],
  "east-riding-of-yorkshire": ["E60000052"],
  "epsom-and-ewell": ["E60000271"],
  gateshead: ["E60000008"],
  gloucester: ["E60000311"],
  "greater-cambridge-shared-planning": ["E60000149", "E60000153"],
  horsham: ["E60000285"],
  kingston: ["E60000215"],
  lambeth: ["E60000195"],
  liverpool: ["E60000048"],
  maidstone: ["E60000259"],
  "malvern-hills": ["E60000138"],
  medway: ["E60000224"],
  newcastle: ["E60000009"],
  "north-tyneside": ["E60000010"],
  northumberland: ["E60000005"],
  plymouth: ["E60000295"],
  "south-gloucestershire": ["E60000296"],
  "south-staffordshire": ["E60000121"],
  southwark: ["E60000198"],
  "st-albans": ["E60000171"],
  stockport: ["E60000031"],
  "stoke-on-trent": ["E60000115"],
  "strategic-and-local-plan": [],
  tewkesbury: ["E60000313"],
  "west-berkshire": ["E60000230"],
  westminster: ["E60000201"],
  worcester: ["E60000140"],
  wychavon: ["E60000141"],
};
