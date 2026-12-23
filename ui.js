import {
  BookOpen,
  Volume2,
  VolumeX,
  Plus,
  RotateCw,
  Maximize,
  Minimize,
  X,
  History,
  UsersRound,
  Flag,
  ChevronRight,
  ArrowRight,
  KeyRound,
  Hotel,
  Dices,
  Trophy,
  Star,
  Pencil,
  MapPin,
  Sparkles,
  ArrowUp,
  CircleDollarSign,
  Gavel,
  ScrollText,
  Check,
  Landmark,
  Moon,
  ChevronDown,
  Crown,
  Info,
  ArrowLeft,
} from 'lucide'
const icons = {
  BookOpen,
  Volume2,
  VolumeX,
  Plus,
  RotateCw,
  Maximize,
  Minimize,
  X,
  History,
  UsersRound,
  Flag,
  ChevronRight,
  ArrowRight,
  KeyRound,
  Hotel,
  Dices,
  Trophy,
  Star,
  Pencil,
  MapPin,
  Sparkles,
  ArrowUp,
  CircleDollarSign,
  Gavel,
  ScrollText,
  Check,
  Landmark,
  Moon,
  ChevronDown,
  Crown,
  Info,
  ArrowLeft,
}
export function icon(name, size = 20) {
  const body = icons[name]
    .map(
      ([tag, attrs]) =>
        `<${tag} ${Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ')}/>`,
    )
    .join('')
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.25" aria-hidden="true">${body}</svg>`
}
export const img = (key, cls = '') => `<img class="${cls}" src="${art[key]}" alt="" draggable="false">`
export const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const number = (n) => n.toLocaleString('de-DE')
export const money = (n) => number(n) + ' $'
export const btn = (action, label, cls = '', title = '') =>
  `<button type="button" data-do="${action}" class="${cls}" ${title ? `title="${esc(title)}" aria-label="${esc(title)}"` : ''}>${label}</button>`
export const colors = ['#f34745', '#2488ef', '#22b86b', '#9851eb', '#f6a316', '#ee539b']
export const colorNames = ['Rot', 'Blau', 'Grün', 'Violett', 'Gold', 'Pink']
export const pawn = (color) => `<span aria-hidden="true" class="pawn" style="--paint:${color}"><i></i></span>`
export const coin = '<i class="coin" aria-hidden="true">$</i>'
export const fields = {
  buy: 'Grundstück',
  build: 'Bauantrag',
  freeBuild: 'Gratisbau',
  freeEntry: 'Gratiseingang',
  start: 'Start',
}
export const hotelAt = [4, 1, 3, 5, 6, 2, 0, 7]
export const pips = (n) =>
  `<span aria-label="Wurf ${n}" class="pips">${[1, 2, 3, 4, 5, 6, 7, 8, 9]
    .map(
      (i) =>
        '<i class="' +
        (['', '5', '19', '159', '1379', '13579', '134679'][n].includes(i) ? 'dot' : '') +
        '"></i>',
    )
    .join('')}</span>`
