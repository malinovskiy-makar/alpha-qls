// Демо-друзья и компании, пока нет общего бэкенда.
// «Хочу» друзей не заданы списком: они считаются из вкуса каждого друга (см. backend.ts),
// поэтому работают для любого числа мест и мэтч выпадает не на каждое «хочу».
import type { Category } from './places'

export type Friend = {
  id: string
  name: string
  color: string
  /** С какого месяца в сервисе и район — для профиля друга */
  since: string
  area: string
  /** Любимые категории: в них друг лайкает чаще */
  likes: Category[]
}

export const DEMO_FRIENDS: Friend[] = [
  { id: 'anya', name: 'Аня', color: '#FF8A3D', since: 'с ноября', area: 'Басманный', likes: ['active', 'coffee', 'banya'] },
  { id: 'yan', name: 'Ян', color: '#3DA9FF', since: 'с октября', area: 'Красносельский', likes: ['bar', 'active', 'show'] },
  { id: 'ksyusha', name: 'Ксюша', color: '#B57BFF', since: 'с сентября', area: 'Мещанский', likes: ['culture', 'coffee', 'workshop'] },
  { id: 'vera', name: 'Вера', color: '#2FD39A', since: 'с ноября', area: 'Таганский', likes: ['banya', 'karaoke', 'walk'] },
  { id: 'gosha', name: 'Гоша', color: '#FFCF99', since: 'с декабря', area: 'Тверской', likes: ['food', 'bar', 'karaoke'] },
  { id: 'sasha', name: 'Саша', color: '#9EDFFF', since: 'с октября', area: 'Хамовники', likes: ['show', 'culture', 'walk'] },
]

export type Company = {
  id: string
  name: string
  members: string[]
  meta: string
  color: string
}

export const DEMO_COMPANIES: Company[] = [
  { id: 'jury', name: 'Жюри финала', members: ['anya', 'yan', 'ksyusha', 'vera', 'gosha', 'sasha'], meta: 'новая компания', color: '#A0FAC6' },
  { id: 'qls', name: 'Финал QLS', members: ['gosha', 'sasha', 'yan'], meta: 'вместе 4 раза', color: '#DFBFFF' },
  { id: 'fri', name: 'Пятничные', members: ['yan', 'vera', 'gosha', 'anya'], meta: 'вместе 7 раз', color: '#FFCF99' },
]
