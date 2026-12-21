import { identityModels } from '@mentorapredict/core/identity/userViews'
import type { ModelDef } from '@mentorapredict/core/orm/model'
import type { Slot } from '@/components/organisms/FormFields'
import type { FieldWidget } from '@/components/molecules/FieldWidget'

/**
 * The code that the views of any module can name, as the widget registry of Odoo: a module registers a field
 * widget or a slot (a piece of a sheet) by name when it loads, and a view that uses the name draws it. The
 * screens that have logic of their own add theirs on top of these.
 */
const slots = new Map<string, Slot>()
const widgets = new Map<string, FieldWidget>()
const models = new Map<string, ModelDef>(identityModels.map((model) => [model.name, model]))

/** A module tells the application which models it has and where each operation goes. */
export const registerModel = (model: ModelDef) => void models.set(model.name, model)
export const unregisterModel = (name: string) => void models.delete(name)
export const registeredModels = (): ModelDef[] => [...models.values()]

export const registerSlot = (name: string, slot: Slot) => void slots.set(name, slot)
export const unregisterSlot = (name: string) => void slots.delete(name)
export const registerWidget = (name: string, widget: FieldWidget) => void widgets.set(name, widget)
export const unregisterWidget = (name: string) => void widgets.delete(name)

export const registeredSlots = (): Record<string, Slot> => Object.fromEntries(slots)
export const registeredWidgets = (): Record<string, FieldWidget> => Object.fromEntries(widgets)
