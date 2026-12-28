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

export const LORE_CATEGORIES = [
  {
    id: 'npc',
    label: 'Персонаж (NPC)',
    shortLabel: 'NPC',
    pluralLabel: 'NPC',
    badgeClass: 'bg-sky-500/15 text-sky-300 border border-sky-500/30',
    textClass: 'text-sky-400',
    activeTextClass: 'text-sky-300',
    dotClass: 'bg-sky-400',
    ringClass: 'border-sky-400/80 hover:border-sky-300',
    cardGradClass: 'bg-gradient-to-br from-slate-900 via-sky-950/60 to-slate-950',
    cardIconClass: 'text-sky-400/35',
    glowRgb: '56, 189, 248',
    strokeHex: '#38bdf8',
    showStatus: true,
    showEraDate: false,
    nameLabel: 'Имя и титул NPC',
    namePlaceholder: 'Напр. Лорд Дагульт Неверембер',
    originLabel: 'Откуда родом / Место',
    originPlaceholder: 'Напр. Невервинтер, Побережье Мечей',
    factionLabel: 'Фракция / Гильдия',
    factionPlaceholder: 'Напр. Альянс Лордов',
    descPlaceholder: 'Внешность, характер, мотивы, отношения с отрядом...'
  },
  {
    id: 'location',
    label: 'Локация / Город',
    shortLabel: 'Локация',
    pluralLabel: 'Локации',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
    textClass: 'text-emerald-400',
    activeTextClass: 'text-emerald-300',
    dotClass: 'bg-emerald-400',
    ringClass: 'border-emerald-400/80 hover:border-emerald-300',
    cardGradClass: 'bg-gradient-to-br from-slate-900 via-emerald-950/55 to-slate-950',
    cardIconClass: 'text-emerald-400/35',
    glowRgb: '52, 211, 153',
    strokeHex: '#34d399',
    showStatus: false,
    showEraDate: false,
    nameLabel: 'Название локации / города',
    namePlaceholder: 'Напр. Невервинтер, Таверна «Зияющий портал»',
    originLabel: 'Регион / Страна',
    originPlaceholder: 'Напр. Побережье Мечей',
    factionLabel: 'Под контролем / Фракция',
    factionPlaceholder: 'Напр. Стража города, Арфисты',
    descPlaceholder: 'Атмосфера, достопримечательности, жители, опасности...'
  },
  {
    id: 'event',
    label: 'Событие хронологии',
    shortLabel: 'Событие',
    pluralLabel: 'События',
    badgeClass: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
    textClass: 'text-amber-400',
    activeTextClass: 'text-amber-300',
    dotClass: 'bg-amber-400',
    ringClass: 'border-amber-400/80 hover:border-amber-300',
    cardGradClass: 'bg-gradient-to-br from-slate-900 via-amber-950/50 to-slate-950',
    cardIconClass: 'text-amber-400/35',
    glowRgb: '251, 191, 36',
    strokeHex: '#fbbf24',
    showStatus: false,
    showEraDate: true,
    eraDateLabel: 'Дата / Эпоха / Сессия',
    eraDatePlaceholder: 'Напр. 1492 ЛД, Сессия #4',
    nameLabel: 'Название события',
    namePlaceholder: 'Напр. Осада Гринэста, Сговор у Врат Балдура',
    originLabel: 'Место события',
    originPlaceholder: 'Напр. Гринэст, Зал Совета',
    factionLabel: 'Участники / Фракция',
    factionPlaceholder: 'Напр. Культ Дракона, Отряд героев',
    descPlaceholder: 'Что произошло, ключевые решения и последствия...'
  },
  {
    id: 'faction',
    label: 'Фракция / Гильдия',
    shortLabel: 'Фракция',
    pluralLabel: 'Фракции',
    badgeClass: 'bg-violet-500/15 text-violet-300 border border-violet-500/30',
    textClass: 'text-violet-400',
    activeTextClass: 'text-violet-300',
    dotClass: 'bg-violet-400',
    ringClass: 'border-violet-400/80 hover:border-violet-300',
    cardGradClass: 'bg-gradient-to-br from-slate-900 via-violet-950/55 to-slate-950',
    cardIconClass: 'text-violet-400/35',
    glowRgb: '167, 139, 250',
    strokeHex: '#a78bfa',
    showStatus: false,
    showEraDate: false,
    nameLabel: 'Название фракции / гильдии',
    namePlaceholder: 'Напр. Арфисты, Жентарим, Орден Латной Перчатки',
    originLabel: 'Штаб / Территория',
    originPlaceholder: 'Напр. Глубоководье, Север',
    factionLabel: 'Лидер / Влияние',
    factionPlaceholder: 'Напр. Совет старейшин, скрытая сеть',
    descPlaceholder: 'Цели, иерархия, отношение к отряду, символы и клятвы...'
  },
  {
    id: 'quest',
    label: 'Квест / Зацепка',
    shortLabel: 'Квест',
    pluralLabel: 'Квесты',
    badgeClass: 'bg-rose-500/15 text-rose-300 border border-rose-500/30',
    textClass: 'text-rose-400',
    activeTextClass: 'text-rose-300',
    dotClass: 'bg-rose-400',
    ringClass: 'border-rose-400/80 hover:border-rose-300',
    cardGradClass: 'bg-gradient-to-br from-slate-900 via-rose-950/55 to-slate-950',
    cardIconClass: 'text-rose-400/35',
    glowRgb: '251, 113, 133',
    strokeHex: '#fb7185',
    showStatus: false,
    showEraDate: true,
    eraDateLabel: 'Сессия / Срок',
    eraDatePlaceholder: 'Напр. Сессия #6, до полнолуния',
    nameLabel: 'Название квеста / зацепки',
    namePlaceholder: 'Напр. Потерянная печать дома Корвэйн',
    originLabel: 'Где получен / Регион',
    originPlaceholder: 'Напр. Трактир «Чёрный ворон»',
    factionLabel: 'Заказчик / Фракция',
    factionPlaceholder: 'Напр. Староста, Гильдия магов',
    descPlaceholder: 'Цели, улики, награда, текущий прогресс...'
  },
  {
    id: 'artifact',
    label: 'Артефакт / Предмет',
    shortLabel: 'Предмет',
    pluralLabel: 'Предметы',
    badgeClass: 'bg-orange-500/15 text-orange-300 border border-orange-500/30',
    textClass: 'text-orange-400',
    activeTextClass: 'text-orange-300',
    dotClass: 'bg-orange-400',
    ringClass: 'border-orange-400/80 hover:border-orange-300',
    cardGradClass: 'bg-gradient-to-br from-slate-900 via-orange-950/55 to-slate-950',
    cardIconClass: 'text-orange-400/35',
    glowRgb: '251, 146, 60',
    strokeHex: '#fb923c',
    showStatus: false,
    showEraDate: false,
    nameLabel: 'Название артефакта / предмета',
    namePlaceholder: 'Напр. Клинок Рассвета, Книга Мёртвых имён',
    originLabel: 'Местонахождение / Источник',
    originPlaceholder: 'Напр. Затонувшая цитадель, у отряда',
    factionLabel: 'Создатель / Владелец',
    factionPlaceholder: 'Напр. Древние эльфы, архимаг Иордан',
    descPlaceholder: 'Внешний вид, свойства, история и проклятия...'
  },
  {
    id: 'lore',
    label: 'Легенда / Знание',
    shortLabel: 'Легенда',
    pluralLabel: 'Легенды',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30',
    textClass: 'text-indigo-400',
    activeTextClass: 'text-indigo-300',
    dotClass: 'bg-indigo-400',
    ringClass: 'border-indigo-400/80 hover:border-indigo-300',
    cardGradClass: 'bg-gradient-to-br from-slate-900 via-indigo-950/55 to-slate-950',
    cardIconClass: 'text-indigo-400/35',
    glowRgb: '129, 140, 248',
    strokeHex: '#818cf8',
    showStatus: false,
    showEraDate: true,
    eraDateLabel: 'Эпоха / Период',
    eraDatePlaceholder: 'Напр. Эра Драконов, I век',
    nameLabel: 'Название легенды / мифа',
    namePlaceholder: 'Напр. Пророчество о Пепельном троне',
    originLabel: 'Регион / Источник',
    originPlaceholder: 'Напр. Архив Башни Звёзд',
    factionLabel: 'Традиция / Культ / Орден',
    factionPlaceholder: 'Напр. Жрецы Латандера',
    descPlaceholder: 'Предания, тексты пророчеств, известные факты и слухи...'
  },
  {
    id: 'creature',
    label: 'Существо / Монстр',
    shortLabel: 'Существо',
    pluralLabel: 'Существа',
    badgeClass: 'bg-red-500/15 text-red-300 border border-red-500/30',
    textClass: 'text-red-400',
    activeTextClass: 'text-red-300',
    dotClass: 'bg-red-400',
    ringClass: 'border-red-400/80 hover:border-red-300',
    cardGradClass: 'bg-gradient-to-br from-slate-900 via-red-950/55 to-slate-950',
    cardIconClass: 'text-red-400/35',
    glowRgb: '248, 113, 113',
    strokeHex: '#f87171',
    showStatus: false,
    showEraDate: false,
    nameLabel: 'Название существа / монстра',
    namePlaceholder: 'Напр. Древний пепельный дракон, Лич Валрок',
    originLabel: 'Ареал / Обитание',
    originPlaceholder: 'Напр. Пепельные пики, Подземье',
    factionLabel: 'Стая / Хозяин / Природа',
    factionPlaceholder: 'Напр. Одиночка, слуга некроманта',
    descPlaceholder: 'Повадки, слабости, слухи, заметки об охоте...'
  }
];

export function getLoreCategoryMeta(category) {
  return (
    LORE_CATEGORIES.find((c) => c.id === category) ||
    LORE_CATEGORIES.find((c) => c.id === 'location')
  );
}

export function getAtlasEntryIconComponent(iconId, category) {
  if (iconId) {
    const matched = ATLAS_ENTRY_ICONS.find((item) => item.id === iconId);
    if (matched) return matched.Icon;
  }
  if (category === 'npc') return Users;
  if (category === 'event') return Scroll;
  if (category === 'faction') return Shield;
  if (category === 'quest') return Sparkles;
  if (category === 'artifact') return Gem;
  if (category === 'lore') return BookOpen;
  if (category === 'creature') return Skull;
  return Compass;
}

export function getLoreImageFitClass(entry) {
  return entry?.imageFit === 'contain' ? 'object-contain' : 'object-cover';
}

export function getLoreImageStyle(entry) {
  const x = Number.isFinite(Number(entry?.imageX)) ? Number(entry.imageX) : 0;
  const y = Number.isFinite(Number(entry?.imageY)) ? Number(entry.imageY) : 0;
  const scale = Number.isFinite(Number(entry?.imageScale)) ? Number(entry.imageScale) : 1;
  if (x === 0 && y === 0 && scale === 1) return undefined;
  return {
    transform: `translate(${x}%, ${y}%) scale(${scale})`,
    transformOrigin: 'center center'
  };
}

