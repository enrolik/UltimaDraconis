import {
  Anchor,
  BookOpen,
  Building2,
  Castle,
  Compass,
  Crown,
  Eye,
  Flame,
  Gem,
  Home,
  Landmark,
  Mountain,
  Scroll,
  Shield,
  Ship,
  Skull,
  Sparkles,
  Sword,
  Swords,
  Tent,
  TowerControl,
  Trees,
  User,
  Users,
  Wand2
} from 'lucide-react';
import MultiMonsterIcon from '../components/MultiMonsterIcon.jsx';

export const ATLAS_ARCHIVE_IMAGE_ICON_ID = 'archive-image';

export const ATLAS_ENTRY_ICONS = [
  { id: 'mountain', label: 'Горы', Icon: Mountain },
  { id: 'castle', label: 'Замок', Icon: Castle },
  { id: 'city', label: 'Город', Icon: Building2 },
  { id: 'village', label: 'Деревня', Icon: Home },
  { id: 'tower', label: 'Башня', Icon: TowerControl },
  { id: 'temple', label: 'Храм / Руины', Icon: Landmark },
  { id: 'forest', label: 'Лес', Icon: Trees },
  { id: 'camp', label: 'Лагерь', Icon: Tent },
  { id: 'port', label: 'Порт', Icon: Anchor },
  { id: 'ship', label: 'Корабль', Icon: Ship },
  { id: 'npc', label: 'Персонаж', Icon: User },
  { id: 'group', label: 'Отряд / Люди', Icon: Users },
  { id: 'monster', label: 'Монстр', Icon: Skull },
  { id: 'monsters', label: 'Много монстров', Icon: MultiMonsterIcon },
  { id: 'sword', label: 'Меч', Icon: Sword },
  { id: 'battle', label: 'Сражение', Icon: Swords },
  { id: 'shield', label: 'Щит / Фракция', Icon: Shield },
  { id: 'crown', label: 'Корона / Знать', Icon: Crown },
  { id: 'book', label: 'Книга', Icon: BookOpen },
  { id: 'scroll', label: 'Свиток', Icon: Scroll },
  { id: 'compass', label: 'Компас', Icon: Compass },
  { id: 'magic', label: 'Магия', Icon: Wand2 },
  { id: 'arcane', label: 'Искра / Аркана', Icon: Sparkles },
  { id: 'flame', label: 'Пламя', Icon: Flame },
  { id: 'gem', label: 'Сокровище', Icon: Gem },
  { id: 'eye', label: 'Тайна / Обзор', Icon: Eye }
];

export function getAtlasEntryIconComponent(iconId, category) {
  if (iconId) {
    const matched = ATLAS_ENTRY_ICONS.find((item) => item.id === iconId);
    if (matched) return matched.Icon;
  }
  if (category === 'npc') return Users;
  if (category === 'event') return Scroll;
  return Compass;
}
