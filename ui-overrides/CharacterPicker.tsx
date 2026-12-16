import React, { useEffect, useState } from 'react'
import { isLikelySkinImageSize, stevePngUrl } from 'minecraft-renderer/src/lib/utils/skins'
import alexPngUrl from 'mc-assets/dist/other-textures/latest/entity/player/slim/alex.png'
import { PlayerModelCanvas } from './OverlayModelViewer'
import Button from './Button'
import styles from './characterPicker.module.css'

type SkinModel = 'default' | 'slim'
type CharacterKind = 'steve' | 'alex' | 'custom'

interface CharacterSelection {
  kind: CharacterKind
  name: string
  modelType: SkinModel
  dataUrl?: string
}

const STORAGE_KEY = 'mwc-selected-character-v1'
const defaultSelection: CharacterSelection = {
  kind: 'steve',
  name: 'Steve',
  modelType: 'default',
}

const loadSavedSelection = (): CharacterSelection => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultSelection
    const value = JSON.parse(raw) as CharacterSelection
    if (!value || !['steve', 'alex', 'custom'].includes(value.kind)) return defaultSelection
    if (value.kind === 'custom' && !value.dataUrl?.startsWith('data:image/png;base64,')) return defaultSelection
    return {
      kind: value.kind,
      name: typeof value.name === 'string' ? value.name.slice(0, 32) : 'Steve',
      modelType: value.modelType === 'slim' ? 'slim' : 'default',
      dataUrl: value.kind === 'custom' ? value.dataUrl : undefined,
    }
  } catch {
    return defaultSelection
  }
}

export default function CharacterPicker({
  onClose,
  onApply,
}: {
  onClose: () => void
  onApply?: (name: string) => void
}) {
  const [selection, setSelection] = useState<CharacterSelection>(loadSavedSelection)
  const [fileError, setFileError] = useState('')
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  const skinUrl = selection.kind === 'steve'
    ? stevePngUrl
    : selection.kind === 'alex'
      ? alexPngUrl
      : selection.dataUrl || stevePngUrl

  const choosePreset = (kind: 'steve' | 'alex') => {
    setFileError('')
    setSaveError('')
    setSelection(kind === 'steve'
      ? { kind: 'steve', name: 'Steve', modelType: 'default' }
      : { kind: 'alex', name: 'Alex', modelType: 'slim' })
  }

  const handleUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return

    if (file.type !== 'image/png') {
      setFileError('Choose a PNG skin file.')
      return
    }
    if (file.size > 1_500_000) {
      setFileError('This PNG is too large. Choose a skin under 1.5 MB.')
      return
    }

    const reader = new FileReader()
    reader.onerror = () => setFileError('The skin file could not be read.')
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '')
      const image = new Image()
      image.onerror = () => setFileError('That file is not a readable PNG image.')
      image.onload = () => {
        if (!isLikelySkinImageSize(image.naturalWidth, image.naturalHeight)) {
          setFileError('Skin must be 64×64 or 64×32 pixels (larger 2× sizes are supported).')
          return
        }
        const name = file.name.replace(/\.png$/i, '').slice(0, 32) || 'Custom skin'
        setSelection({ kind: 'custom', name, modelType: 'default', dataUrl })
        setFileError('')
        setSaveError('')
      }
      image.src = dataUrl
    }
    reader.readAsDataURL(file)
  }

  const saveSelection = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selection))
      onApply?.(selection.name)
      const applySavedSkin = (globalThis as any).applySavedCharacterSkin
      if (typeof applySavedSkin === 'function') {
        void applySavedSkin()
      }
      onClose()
    } catch {
      setSaveError('The browser could not save this skin. Try a smaller PNG.')
    }
  }

  return (
    <div
      className={styles.overlay}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className={styles.panel} role='dialog' aria-modal='true' aria-labelledby='character-picker-title'>
        <header className={styles.header}>
          <div>
            <h1 id='character-picker-title'>Choose Character</h1>
            <p>Pick Steve, Alex, or upload your own skin.</p>
          </div>
          <button type='button' className={styles.closeButton} onClick={onClose} aria-label='Close character picker'>×</button>
        </header>

        <div className={styles.content}>
          <div className={styles.previewCard}>
            <div className={styles.previewStage}>
              <PlayerModelCanvas
                width={150}
                height={180}
                skinUrl={skinUrl}
                modelType={selection.modelType}
                followCursor
              />
            </div>
            <div className={styles.previewName}>{selection.name}</div>
            <div className={styles.previewSubtext}>
              {selection.modelType === 'slim' ? 'Slim arms' : 'Classic arms'}
            </div>
          </div>

          <div className={styles.controls}>
            <div className={styles.sectionLabel}>Default characters</div>
            <div className={styles.choiceGrid}>
              <button
                type='button'
                className={`${styles.choice} ${selection.kind === 'steve' ? styles.selectedChoice : ''}`}
                onClick={() => choosePreset('steve')}
              >
                <strong>Steve</strong>
                <span>Classic arms</span>
              </button>
              <button
                type='button'
                className={`${styles.choice} ${selection.kind === 'alex' ? styles.selectedChoice : ''}`}
                onClick={() => choosePreset('alex')}
              >
                <strong>Alex</strong>
                <span>Slim arms</span>
              </button>
            </div>

            <div className={styles.sectionLabel}>Your own character</div>
            <label className={styles.uploadButton}>
              Upload PNG skin
              <input type='file' accept='image/png,.png' onChange={handleUpload} />
            </label>

            {selection.kind === 'custom' && (
              <div className={styles.modelPicker}>
                <span>Arm style</span>
                <div className={styles.modelButtons}>
                  <button
                    type='button'
                    className={selection.modelType === 'default' ? styles.modelSelected : ''}
                    onClick={() => setSelection({ ...selection, modelType: 'default' })}
                  >
                    Classic
                  </button>
                  <button
                    type='button'
                    className={selection.modelType === 'slim' ? styles.modelSelected : ''}
                    onClick={() => setSelection({ ...selection, modelType: 'slim' })}
                  >
                    Slim
                  </button>
                </div>
              </div>
            )}

            {fileError && <p className={styles.error}>{fileError}</p>}
            {saveError && <p className={styles.error}>{saveError}</p>}
            <p className={styles.helper}>
              PNG skins must be 64×64 or 64×32 pixels. Classic and Slim arm styles are available for custom skins.
            </p>
          </div>
        </div>

        <p className={styles.accountNote}>
          This skin will also be applied to your in-game player in this browser. To show it to friends, apply it to the Java account you use to sign in.
          <a href='https://www.minecraft.net/en-us/article/what-is-minecraft-skin' target='_blank' rel='noopener noreferrer'>
            Skin instructions
          </a>
        </p>

        <footer className={styles.footer}>
          <Button onClick={onClose}>Cancel</Button>
          <Button onClick={saveSelection}>Done</Button>
        </footer>
      </section>
    </div>
  )
}
