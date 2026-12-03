// Демо-друзья, пока нет бэкенда. Их «хочу» заданы заранее, чтобы совпадения появлялись сразу.
import type { User } from '../lib/backend'

export const DEMO_FRIENDS: User[] = [
  { id: 'anya', name: 'Аня', color: '#FF8A3D' },
  { id: 'yan', name: 'Ян', color: '#3DA9FF' },
  { id: 'ksyusha', name: 'Ксюша', color: '#B57BFF' },
  { id: 'vera', name: 'Вера', color: '#2FD39A' },
]

export const DEMO_WANTS: Record<string, string[]> = {
  anya: ['katok', 'kochegar', 'dali', 'cofan'],
  yan: ['kochegar', 'tu15', 'brass', 'standup'],
  ksyusha: ['dali', 'sovr', 'surf', 'winzavod'],
  vera: ['katok', 'zhivica', 'fillary', 'pixel'],
}
