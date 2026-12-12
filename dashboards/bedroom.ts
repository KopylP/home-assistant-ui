import { mdi } from '../assets/mdi'
import { chandelier } from '../components/chandelier'
import { discoCard } from '../components/disco-card'
import { mediaTile } from '../components/media-tile'
import { PANEL_TEMPLATE, panelTemplate } from '../components/panel'
import { printerTile } from '../components/printer-tile'
import { switchTile } from '../components/switch-tile'
import type { DashboardConfig } from './types'
import workroomView from './workroom.live.json'

const FREESTYLE = 'media_player.the_freestyle_sp_lff3claxxxh'
const DISCO_EFFECTS = ['Хвиля', 'Веселка', 'Диско', 'Вогонь', 'Пульс', 'Поліція']

export const bedroomView = {
  title: 'Спальня',
  path: 'bedroom',
  icon: mdi.bedroom,
  type: 'sections',
  // Phones stack the sections in this order; tablets and desktops place them side by side.
  max_columns: 3,
  theme: 'nocturne-brass',
  sections: [
    {
      type: 'grid',
      cards: [
        {
          type: 'grid',
          columns: 2,
          square: false,
          cards: [
            switchTile({ entity: 'switch.smart_plug_mini', name: 'Торшер' }),
            mediaTile({ entity: FREESTYLE, name: 'Freestyle', icon: mdi.projector }),
          ],
        },
        // Under the tiles, so on a tablet the first column is about as tall as the chandelier next to it.
        printerTile({ entity: 'sensor.canon_ts3700_series', name: 'Принтер' }),
      ],
    },
    { type: 'grid', cards: [chandelier({ group: 'light.liustra_spalnia' })] },
    { type: 'grid', cards: [discoCard({ effects: DISCO_EFFECTS })] },
  ],
}

export const bedroom: DashboardConfig = {
  views: [bedroomView],
  button_card_templates: { [PANEL_TEMPLATE]: panelTemplate() },
}

// The default "Overview" dashboard: the bedroom view built from components plus the work room view captured
// as is from the live HA (legacy inline card, not yet componentized). No icons, so the tabs show their titles.
const { icon: _icon, ...bedroomTab } = bedroomView

export const overview: DashboardConfig = {
  views: [bedroomTab, workroomView],
  button_card_templates: { [PANEL_TEMPLATE]: panelTemplate() },
}

export function buildDashboards(): Record<string, DashboardConfig> {
  return { 'bedroom-room': bedroom, lovelace: overview }
}
