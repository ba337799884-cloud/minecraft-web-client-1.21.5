import fs from 'node:fs'
import path from 'node:path'

const appRoot = process.argv[2] || '/app'
const overrideDir = process.argv[3] || path.dirname(new URL(import.meta.url).pathname)
const reactDir = path.join(appRoot, 'src', 'react')

const read = (file) => fs.readFileSync(file, 'utf8')
const write = (file, value) => fs.writeFileSync(file, value)

const replaceOnce = (source, oldValue, newValue, label) => {
  const first = source.indexOf(oldValue)
  if (first < 0 || source.indexOf(oldValue, first + oldValue.length) >= 0) {
    throw new Error(`UI patch expected one occurrence of ${label || oldValue.slice(0, 80)}`)
  }
  return source.slice(0, first) + newValue + source.slice(first + oldValue.length)
}

fs.copyFileSync(path.join(overrideDir, 'CharacterPicker.tsx'), path.join(reactDir, 'CharacterPicker.tsx'))
fs.copyFileSync(path.join(overrideDir, 'characterPicker.module.css'), path.join(reactDir, 'characterPicker.module.css'))
fs.copyFileSync(path.join(overrideDir, 'mainMenu.module.css'), path.join(reactDir, 'mainMenu.module.css'))
fs.copyFileSync(path.join(overrideDir, 'livePlayerSkin.ts'), path.join(appRoot, 'src', 'livePlayerSkin.ts'))

// Register the saved-character hook after the app's global event emitter is initialized.
const indexPath = path.join(appRoot, 'src', 'index.ts')
let indexSource = read(indexPath)
indexSource = replaceOnce(
  indexSource,
  "import './globals'\n",
  "import './globals'\nimport './livePlayerSkin'\n",
  'live player skin runtime import'
)
write(indexPath, indexSource)

// Add an arm-model control to the existing shared 3D player preview.
const viewerPath = path.join(reactDir, 'OverlayModelViewer.tsx')
let viewer = read(viewerPath)
viewer = replaceOnce(
  viewer,
  "  followCursor = true,\n  computeNormalized,\n}: {",
  "  followCursor = true,\n  computeNormalized,\n  modelType = 'default',\n}: {",
  'PlayerModelCanvas props'
)
viewer = replaceOnce(
  viewer,
  "  computeNormalized?: (clientX: number, clientY: number) => { normalizedX: number; normalizedY: number }\n}) => {",
  "  computeNormalized?: (clientX: number, clientY: number) => { normalizedX: number; normalizedY: number }\n  modelType?: 'default' | 'slim'\n}) => {",
  'PlayerModelCanvas model type'
)
viewer = replaceOnce(
  viewer,
  "    const { playerObject, wrapper } = createPlayerObject({ scale: 1 })\n    playerObject.ears.visible = false",
  "    const { playerObject, wrapper } = createPlayerObject({ scale: 1 })\n    playerObject.skin.modelType = modelType\n    playerObject.ears.visible = false",
  'player model initialization'
)
viewer = replaceOnce(
  viewer,
  "  // Reactively re-apply skin whenever the skinUrl prop changes (including initial mount)",
  "  // Keep Steve's wide arms and Alex's slim arms accurate when the selection changes.\n  useEffect(() => {\n    const playerObject = playerObjectRef.current\n    const scene = sceneRef.current\n    if (!playerObject || !scene) return\n    playerObject.skin.modelType = modelType\n    scene.render()\n  }, [modelType])\n\n  // Reactively re-apply skin whenever the skinUrl prop changes (including initial mount)",
  'player model type update effect'
)
write(viewerPath, viewer)

// Re-layout the existing title screen around the same live panorama and Minecraft logo.
const menuPath = path.join(reactDir, 'MainMenu.tsx')
let menu = read(menuPath)
menu = replaceOnce(
  menu,
  "import React, { useEffect, useMemo } from 'react'",
  "import React, { useEffect, useMemo, useState } from 'react'",
  'React imports'
)
for (const [oldValue, label] of [
  ["import { openURL } from 'minecraft-renderer/src/lib/simpleUtils'\n", 'unused openURL import'],
  ["import { haveDirectoryPicker } from '../utils'\n", 'unused directory picker import'],
  ["import { ConnectOptions } from '../connect'\n", 'unused ConnectOptions import'],
  ["import PauseLinkButtons from './PauseLinkButtons'\n", 'old pause links import'],
  ["import CreditsBookButton from './CreditsBookButton'\n", 'old credits button import'],
]) {
  menu = replaceOnce(menu, oldValue, '', label)
}
const menuLines = menu.split('\n')
const mapsRegexLine = menuLines.findIndex(line => line.startsWith('const httpsRegex ='))
if (mapsRegexLine < 0) throw new Error('UI patch could not find the old maps URL regex')
menuLines.splice(mapsRegexLine, 1)
if (menuLines[mapsRegexLine] === '') menuLines.splice(mapsRegexLine, 1)
menu = menuLines.join('\n')
menu = replaceOnce(
  menu,
  "import Button from './Button'\n",
  "import Button from './Button'\nimport CharacterPicker from './CharacterPicker'\n",
  'character picker import'
)
for (const oldValue of ["  mapsProvider,\n", "  githubAction,\n", "  openFileAction,\n"]) {
  menu = replaceOnce(menu, oldValue, '', `unused ${oldValue.trim()} prop destructuring`)
}
menu = replaceOnce(
  menu,
  "  const { appConfig } = useSnapshot(miscUiState)\n",
  "  const { appConfig } = useSnapshot(miscUiState)\n  const [characterPickerOpen, setCharacterPickerOpen] = useState(false)\n  const [characterName, setCharacterName] = useState(() => {\n    try {\n      const saved = localStorage.getItem('mwc-selected-character-v1')\n      return saved ? JSON.parse(saved)?.name || 'Steve' : 'Steve'\n    } catch {\n      return 'Steve'\n    }\n  })\n",
  'main menu state'
)

const connectStart = menu.indexOf('  const connectToServerLongPress = useLongPress(')
if (connectStart < 0) throw new Error('UI patch could not find the old Connect to Server long-press handler')
const returnStart = menu.indexOf('\n\n  return (', connectStart)
if (returnStart < 0) throw new Error('UI patch could not find the main menu JSX after the old connect handler')
menu = menu.slice(0, connectStart) + menu.slice(returnStart + 2)

const menuStart = menu.indexOf('      <div className={styles.menu}>')
const bottomInfoStart = menu.indexOf("\n\n      <div className={styles['bottom-info']}>", menuStart)
if (menuStart < 0 || bottomInfoStart < 0) {
  throw new Error('UI patch could not locate the existing menu and bottom-info sections')
}
const menuReplacement = `      <div className={styles.menu}>
        <ButtonWithTooltip
          className={styles.mainButton}
          {...singleplayerLongPress}
          data-test-id='singleplayer-button'
          disabled={!singleplayerAvailable}
          initialTooltip={{
            content: 'Create worlds and play offline',
            placement: 'top',
          }}
        >
          Singleplayer
        </ButtonWithTooltip>
        <Button
          className={styles.mainButton}
          data-test-id='servers-screen-button'
          onClick={() => connectToServerAction?.(null as any)}
        >
          Multiplayer
        </Button>
        <Button
          className={styles.mainButton}
          title='Open your self-hosted Paper survival world from the server list'
          onClick={() => connectToServerAction?.(null as any)}
        >
          Private Survival
        </Button>
      </div>

      <div className={styles.bottomActions}>
        <Button
          className={styles.languageButton}
          title='Open language settings in Options'
          onClick={optionsAction}
        >
          EN
        </Button>
        <Button className={styles.bottomAction} onClick={optionsAction}>Options...</Button>
        <Button
          className={styles.bottomAction}
          onClick={() => {
            window.close()
            if (!window.closed) {
              window.alert('Close this browser tab to quit the game.')
            }
          }}
        >
          Quit Game
        </Button>
        <ButtonWithTooltip
          className={styles.characterButton}
          style={{ width: 38 }}
          icon={pixelartIcons.user}
          data-test-id='character-screen-button'
          initialTooltip={{
            content: 'Choose character (' + characterName + ')',
            placement: 'top',
          }}
          onClick={() => setCharacterPickerOpen(true)}
        />
      </div>

      {characterPickerOpen && (
        <CharacterPicker
          onClose={() => setCharacterPickerOpen(false)}
          onApply={setCharacterName}
        />
      )}`
menu = menu.slice(0, menuStart) + menuReplacement + menu.slice(bottomInfoStart)
menu = replaceOnce(
  menu,
  "style={{ fontSize: 10, color: 'gray' }}",
  "style={{ fontSize: 6, color: 'gray' }}",
  'footer build-version label size'
)
menu = replaceOnce(
  menu,
  "fontSize: 8,",
  "fontSize: 6,",
  'footer product-link label size'
)
write(menuPath, menu)

console.log('Applied Minecraft-style home screen and character picker overrides.')
