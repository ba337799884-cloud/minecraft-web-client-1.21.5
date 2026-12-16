import { stevePngUrl } from 'minecraft-renderer/src/lib/utils/skins'
import alexPngUrl from 'mc-assets/dist/other-textures/latest/entity/player/slim/alex.png'

const STORAGE_KEY = 'mwc-selected-character-v1'
const MAX_RETRIES = 24
const RETRY_DELAY_MS = 250

type SavedCharacter = {
  kind: 'steve' | 'alex' | 'custom'
  name?: string
  modelType?: 'default' | 'slim'
  dataUrl?: string
}

type Runtime = {
  appViewer?: {
    backend?: {
      id?: string
      backendMethods?: {
        applyTemporaryPlayerSkinOverride?: (
          skinUrl: string,
          entityId: string | number,
          username?: string,
          uuid?: string
        ) => Promise<unknown> | unknown
      }
    }
    playerState?: { reactive?: { playerSkin?: string } }
  }
  bot?: {
    entity?: { id?: string | number; uuid?: string }
    username?: string
    on?: (event: string, handler: () => void) => void
  }
  customEvents?: {
    on?: (event: string, handler: () => void) => void
  }
}

const runtime = globalThis as unknown as Runtime

const readSavedCharacter = (): SavedCharacter | undefined => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return undefined
    const value = JSON.parse(raw) as SavedCharacter
    if (!value || !['steve', 'alex', 'custom'].includes(value.kind)) return undefined
    if (value.kind === 'custom' && !value.dataUrl?.startsWith('data:image/png;base64,')) return undefined
    return value
  } catch {
    return undefined
  }
}

const getSkinUrl = (selection: SavedCharacter): string | undefined => {
  if (selection.kind === 'steve') return stevePngUrl
  if (selection.kind === 'alex') return alexPngUrl
  if (selection.kind === 'custom') return selection.dataUrl
  return undefined
}

let requestSequence = 0
const appliedByBot = new WeakMap<object, string>()

export async function applySavedCharacterSkin(): Promise<boolean> {
  const selection = readSavedCharacter()
  const skinUrl = selection && getSkinUrl(selection)
  const bot = runtime.bot
  const appViewer = runtime.appViewer
  if (!skinUrl || !bot?.entity || bot.entity.id == null || !appViewer?.backend) return false

  const backendMethods = appViewer.backend.backendMethods
  const applySkin = backendMethods?.applyTemporaryPlayerSkinOverride
  if (typeof applySkin !== 'function') return false

  const botKey = bot as object
  const selectionKey = `${selection.kind}:${selection.name ?? ''}:${skinUrl}`
  if (appliedByBot.get(botKey) === selectionKey) return true

  try {
    await applySkin(skinUrl, bot.entity.id, bot.username, bot.entity.uuid)
    appliedByBot.set(botKey, selectionKey)
    console.info('[character] Applied saved skin to the local in-game player:', selection.name ?? selection.kind)
    return true
  } catch (error) {
    console.warn('[character] Could not apply saved skin yet:', error)
    return false
  }
}

const scheduleSkinApply = () => {
  const sequence = ++requestSequence
  let attempt = 0

  const run = async () => {
    if (sequence !== requestSequence) return
    attempt++
    const applied = await applySavedCharacterSkin()
    if (!applied && attempt < MAX_RETRIES) {
      window.setTimeout(run, RETRY_DELAY_MS)
    } else if (!applied) {
      console.warn('[character] Skin was not applied. Rejoin the world and check the browser console for errors.')
    }
  }

  window.setTimeout(run, 100)
}

// gameLoaded fires after the browser client has loaded the world and chunks.
runtime.customEvents?.on?.('gameLoaded', scheduleSkinApply)

// Reapply after respawn because the renderer may recreate the local player model.
runtime.customEvents?.on?.('mineflayerBotCreated', () => {
  const bot = runtime.bot
  bot?.on?.('respawn', scheduleSkinApply)
})

// Allow the picker to apply immediately when a bot is already connected.
;(globalThis as any).applySavedCharacterSkin = applySavedCharacterSkin
