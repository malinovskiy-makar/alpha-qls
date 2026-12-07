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
  /** Аватарка (рисованная, public/avatars) */
  photo?: string
}

export const DEMO_FRIENDS: Friend[] = [
  { id: 'anya', photo: 'avatars/anya.svg', name: 'Аня', color: '#FF8A3D', since: 'с ноября', area: 'Басманный', likes: ['active', 'coffee', 'banya'] },
  { id: 'yan', photo: 'avatars/yan.svg', name: 'Ян', color: '#3DA9FF', since: 'с октября', area: 'Красносельский', likes: ['bar', 'active', 'show'] },
  { id: 'ksyusha', photo: 'avatars/ksyusha.svg', name: 'Ксюша', color: '#B57BFF', since: 'с сентября', area: 'Мещанский', likes: ['culture', 'coffee', 'workshop'] },
  { id: 'vera', photo: 'avatars/vera.svg', name: 'Вера', color: '#2FD39A', since: 'с ноября', area: 'Таганский', likes: ['banya', 'karaoke', 'walk'] },
  { id: 'gosha', photo: 'avatars/gosha.svg', name: 'Гоша', color: '#FFCF99', since: 'с декабря', area: 'Тверской', likes: ['food', 'bar', 'karaoke'] },
  { id: 'sasha', photo: 'avatars/sasha.svg', name: 'Саша', color: '#9EDFFF', since: 'с октября', area: 'Хамовники', likes: ['show', 'culture', 'walk'] },
]

export type Company = {
  id: string
  name: string
  members: string[]
  meta: string
  color: string
}

export const DEMO_COMPANIES: Company[] = [
  { id: 'qls', name: 'Финал QLS', members: ['gosha', 'sasha', 'yan'], meta: 'вместе 4 раза', color: '#DFBFFF' },
  { id: 'fri', name: 'После работы', members: ['yan', 'vera', 'gosha', 'anya'], meta: 'вместе 7 раз', color: '#FFCF99' },
  { id: 'uni', name: 'Однокурсники', members: ['ksyusha', 'sasha', 'anya', 'vera', 'yan'], meta: 'вместе 2 раза', color: '#9EDFFF' },
]
