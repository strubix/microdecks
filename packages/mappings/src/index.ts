import type { MidiDeviceMapping } from '@microdecks/core'

import { traktorX1Mk3 } from './traktor-x1-mk3'
import { xone96 } from './xone-96'
import { xoneK3 } from './xone-k3'

export { traktorX1Mk3, xone96, xoneK3 }

export const allMappings: readonly MidiDeviceMapping[] = [xoneK3, xone96, traktorX1Mk3]
