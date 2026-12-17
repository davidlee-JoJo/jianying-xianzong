import type { Element, SkillDef } from './types';

const ELEMENT_ICON: Record<Element, string> = {
  metal: 'skl_metal',
  wood: 'skl_wood',
  water: 'skl_water',
  fire: 'skl_fire',
  earth: 'skl_earth',
  none: 'skl_focus',
};

/** 技能圖示：優先用技能專屬 skl_*，否則依五行挑元素圖示 */
export function skillIcon(sk: SkillDef): string {
  return sk.icon ?? ELEMENT_ICON[sk.element] ?? 'skl_focus';
}
