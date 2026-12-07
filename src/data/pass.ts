// Alfa Pass: сезонный пропуск. Бесплатный для всех; Мэтч+ (249 ₽ в месяц или кешбэком) даёт больше наград
// и вдвое больше опыта за походы с друзьями. Без игры лента, мэтч и план работают так же.

export const SEASON = { name: 'Зима', full: 'Сезон «Зима»', start: new Date(2026, 11, 1), end: new Date(2027, 1, 28) }
export const XP_PER_LEVEL = 250
export const MAX_LEVEL = 20

/** За что начисляется опыт */
export const XP = { stamp: 100, match: 30, visit: 20, want: 2 } as const

export type RewardKind = 'frame' | 'title' | 'sound' | 'perk' | 'cashback' | 'effect' | 'event' | 'poster' | 'gift'
/** art — короткая надпись на значке подарка партнёра: «КОФЕ», «−50%» */
export type Reward = { title: string; text: string; kind: RewardKind; frame?: Frame; titleText?: string; fx?: Fx; art?: string }
/** Включаемые эффекты из наград: звук мэтча, звук свайпа, салют */
export type Fx = 'bells' | 'salute' | 'tangerine' | 'snow'
export type Frame = 'none' | 'snow' | 'garland' | 'aurora' | 'gold'

// Мэтч+ даёт ощутимое: подарки и скидки у партнёров Альфы на каждом уровне. Условия — ориентир для пилота,
// конкретные заведения и пороги чека согласуются с партнёрами.
export const REWARDS: { lvl: number; free?: Reward; plus?: Reward }[] = [
  { lvl: 1, free: { kind: 'frame', frame: 'snow', title: 'Рамка «Первый снег»', text: 'Для аватара. Видна друзьям в мэтчах и планах' },
    plus: { kind: 'perk', title: 'Двойной опыт', text: 'За походы с друзьями весь сезон' } },
  { lvl: 2, free: { kind: 'title', titleText: 'Свайпер со стажем', title: 'Титул «Свайпер со стажем»', text: 'Появится под именем в профиле' },
    plus: { kind: 'gift', art: 'КОФЕ', title: 'Кофе в подарок', text: 'В кофейне-партнёре при заказе от 500 ₽' } },
  { lvl: 3, free: { kind: 'sound', fx: 'bells', title: 'Звук мэтча «Бубенцы»', text: 'Новогодний звон вместо обычного' },
    plus: { kind: 'effect', fx: 'salute', title: 'Мэтч с салютом', text: 'Большой салют на весь экран при совпадении' } },
  { lvl: 4, free: { kind: 'frame', frame: 'garland', title: 'Рамка «Гирлянда»', text: 'Мигает, когда у вас новый мэтч' },
    plus: { kind: 'gift', art: 'СЕТ', title: 'Закуска на компанию', text: 'В баре-партнёре при заказе от 2 000 ₽' } },
  { lvl: 5, free: { kind: 'perk', title: 'Золотой голос', text: 'Один раз решаете ничью в «Выбрать вместе»' },
    plus: { kind: 'cashback', title: 'Кешбэк ×2 у партнёра сезона', text: 'Неделя двойного кешбэка картой Альфы' } },
  { lvl: 6, free: { kind: 'title', titleText: 'Знает, где вкусно', title: 'Титул «Знает, где вкусно»', text: 'Друзья увидят, кого спросить про ужин' },
    plus: { kind: 'gift', art: '−50%', title: 'Второй билет за полцены', text: 'В театр или на концерт партнёра' } },
  { lvl: 7, free: { kind: 'cashback', title: 'Кешбэк +1% у партнёра недели', text: 'Начисляется при оплате картой Альфы' },
    plus: { kind: 'gift', art: 'ТОРТ', title: 'Десерт в подарок', text: 'В ресторане-партнёре при чеке от 2 500 ₽' } },
  { lvl: 8, free: { kind: 'effect', fx: 'tangerine', title: 'Мандариновый салют', text: 'Мэтч осыпает экран мандаринами' },
    plus: { kind: 'perk', title: 'Билеты на день раньше', text: 'События партнёров открываются вам первым' } },
  { lvl: 10, free: { kind: 'effect', title: 'Пуш на вашей карте', text: 'Сбежавший Пуш гуляет по карте и подсказывает места' },
    plus: { kind: 'gift', art: '1 ЧАС', title: 'Час караоке в подарок', text: 'Компании от 4 человек у партнёра' } },
  { lvl: 11, plus: { kind: 'frame', frame: 'gold', title: 'Рамка «Золото»', text: 'Только для Мэтч+' } },
  { lvl: 12, free: { kind: 'title', titleText: 'Человек-план', title: 'Титул «Человек-план»', text: 'Для тех, кто доводит «хочу» до встречи' },
    plus: { kind: 'gift', art: 'КАТОК', title: 'Прокат коньков бесплатно', text: 'На катке-партнёре, на двоих' } },
  { lvl: 14, free: { kind: 'frame', frame: 'aurora', title: 'Рамка «Северное сияние»', text: 'Переливается на аватаре' },
    plus: { kind: 'cashback', title: 'Кешбэк 10% в выходные', text: 'У всех партнёров Альфы Мэтч, до конца сезона' } },
  { lvl: 15, plus: { kind: 'event', title: 'Закрытое событие Альфы', text: 'Приглашение на двоих по списку' } },
  { lvl: 16, free: { kind: 'title', titleText: 'Знаток переулков', title: 'Титул «Знаток переулков»', text: 'За штампы в разных районах' },
    plus: { kind: 'gift', art: '−30%', title: 'Баня компанией со скидкой', text: 'В бане-партнёре, от 4 человек' } },
  { lvl: 18, free: { kind: 'sound', fx: 'snow', title: 'Звук свайпа «Хруст снега»', text: 'Для ленты до конца зимы' },
    plus: { kind: 'gift', art: 'УЖИН', title: 'Ужин на двоих', text: 'В ресторане-партнёре, каждому на 18 уровне' } },
  { lvl: 20, free: { kind: 'poster', titleText: 'Легенда зимы', title: 'Постер «Моя зима»', text: 'Ваша карта штампов и титул «Легенда зимы»' },
    plus: { kind: 'perk', title: 'Карта сезона', text: 'Дизайн карты Альфы с вашим паспортом района' } },
]

export type Stats = { stamps: number; partnerStamps: number; districts: number; matches: number; visits: number; wants: number; withCompany: number }

export type Task = {
  id: string
  kind: 'month' | 'season' | 'lore' | 'partner'
  title: string
  text: string
  goal: number
  xp: number
  of: (s: Stats) => number
  /** Для задания партнёра: кто спонсирует */
  partner?: string
  placeId?: string
}

export const TASKS: Task[] = [
  { id: 'm3', kind: 'month', title: 'Три мэтча с друзьями', text: 'До конца месяца', goal: 3, xp: 150, of: (s) => s.matches },
  { id: 'push', kind: 'lore', title: 'Найти пять следов Пуша', text: 'Метки «Пуш был здесь» ждут у партнёров Альфы. Приложите к каждой телефон', goal: 5, xp: 300, of: (s) => s.partnerStamps },
  { id: 'gum', kind: 'partner', partner: 'ГУМ-каток', placeId: 'gum_katok', title: 'Прийти на ГУМ-каток компанией', text: 'Штамп, когда вас трое и больше. Каждому кешбэк 10%', goal: 1, xp: 250, of: (s) => s.withCompany },
  { id: 'd3', kind: 'season', title: 'Штампы в трёх районах', text: 'Любые места с меткой или оплатой картой', goal: 3, xp: 200, of: (s) => s.districts },
  { id: 'r3', kind: 'season', title: 'Оценить три места после похода', text: 'Кнопка «Уже был» в ленте', goal: 3, xp: 100, of: (s) => s.visits },
]

export const TASK_KIND: Record<Task['kind'], string> = { month: 'Вызов месяца', season: 'Задание сезона', lore: 'Пуш сбежал в город', partner: 'Задание партнёра' }

export function levelOf(xp: number) {
  const lvl = Math.min(MAX_LEVEL, Math.floor(xp / XP_PER_LEVEL) + 1)
  const into = lvl >= MAX_LEVEL ? XP_PER_LEVEL : xp - (lvl - 1) * XP_PER_LEVEL
  return { lvl, into, need: XP_PER_LEVEL, pct: Math.min(1, into / XP_PER_LEVEL) }
}

export function daysLeft(d = SEASON.end) {
  return Math.max(0, Math.ceil((d.getTime() - Date.now()) / 864e5))
}

/** Титулы и рамки, открытые на уровне (Мэтч+ открывает и платную дорожку) */
export function unlocked(lvl: number, plus: boolean) {
  const r = REWARDS.filter((x) => x.lvl <= lvl).flatMap((x) => [x.free, plus ? x.plus : undefined]).filter(Boolean) as Reward[]
  return {
    fx: r.filter((x) => x.fx).map((x) => x.fx!),
    frames: ['none', ...r.filter((x) => x.frame).map((x) => x.frame!)] as Frame[],
    titles: r.filter((x) => x.titleText).map((x) => x.titleText!),
  }
}
