'use client'

import { useState, useCallback, useEffect } from 'react'
import { ClothParams, DEFAULT_PARAMS, ClothPreset, CLOTH_PRESETS, FlagPosition, FlagPositionCommand } from '@/lib/cloth-simulation'
import {
  saveSettings,
  loadSettings,
  saveImage,
  loadImage,
  clearImage,
  saveUserPresets,
  loadUserPresets
} from '@/lib/storage'
import { createPlaceholderTexture, getImageDimensions, ProcessedImage } from '@/lib/image-utils'

const MIN_FLAG_SCALE = 0.5
const MAX_FLAG_SCALE = 1.25

function clampFlagScale(scale: number): number {
  return Math.min(MAX_FLAG_SCALE, Math.max(MIN_FLAG_SCALE, scale))
}

/**
 * Custom hook to manage all flag simulation state
 * Handles persistence to localStorage
 */
export function useFlagSimulation() {
  const [params, setParams] = useState<ClothParams>(DEFAULT_PARAMS)
  const [textureUrl, setTextureUrl] = useState<string | null>(null)
  const [secondTextureUrl, setSecondTextureUrl] = useState<string | null>(null)
  const [thirdTextureUrl, setThirdTextureUrl] = useState<string | null>(null)
  const [fourthTextureUrl, setFourthTextureUrl] = useState<string | null>(null)
  const [fifthTextureUrl, setFifthTextureUrl] = useState<string | null>(null)
  const [sixthTextureUrl, setSixthTextureUrl] = useState<string | null>(null)
  // Independent aspect ratio for the secondary flag (width / height).
  // null means "fall back to the primary flag's width" so behaviour is
  // unchanged when no secondary image has been picked.
  const [secondaryAspect, setSecondaryAspect] = useState<number | null>(null)
  const [tertiaryAspect, setTertiaryAspect] = useState<number | null>(null)
  const [fourthAspect, setFourthAspect] = useState<number | null>(null)
  const [fifthAspect, setFifthAspect] = useState<number | null>(null)
  const [sixthAspect, setSixthAspect] = useState<number | null>(null)
  const [isPaused, setIsPaused] = useState(false)
  const [resetTrigger, setResetTrigger] = useState(0)
  const [selectedPreset, setSelectedPreset] = useState<string | null>('Nylon')
  const [userPresets, setUserPresets] = useState<ClothPreset[]>([])
  const [isInitialized, setIsInitialized] = useState(false)
  const [isSecondPoleEnabled, setIsSecondPoleEnabled] = useState(false)
  const [isThirdPoleEnabled, setIsThirdPoleEnabled] = useState(false)
  const [isFourthPoleEnabled, setIsFourthPoleEnabled] = useState(false)
  const [isFifthPoleEnabled, setIsFifthPoleEnabled] = useState(false)
  const [isSixthPoleEnabled, setIsSixthPoleEnabled] = useState(false)
  const [secondPoleDistance, setSecondPoleDistance] = useState(2)
  // Per-flag size scale (0.5..1). Reduces width and height while keeping
  // the cloth's top edge at the same world Y as the full-size flag.
  const [primaryScale, setPrimaryScale] = useState(1)
  const [secondaryScale, setSecondaryScale] = useState(1)
  const [tertiaryScale, setTertiaryScale] = useState(1)
  const [fourthScale, setFourthScale] = useState(1)
  const [fifthScale, setFifthScale] = useState(1)
  const [sixthScale, setSixthScale] = useState(1)
  
  // Flag raising state
  const [primaryFlagPosition, setPrimaryFlagPosition] = useState<FlagPosition>('raised')
  const [secondaryFlagPosition, setSecondaryFlagPosition] = useState<FlagPosition>('raised')
  const [tertiaryFlagPosition, setTertiaryFlagPosition] = useState<FlagPosition>('raised')
  const [fourthFlagPosition, setFourthFlagPosition] = useState<FlagPosition>('raised')
  const [fifthFlagPosition, setFifthFlagPosition] = useState<FlagPosition>('raised')
  const [sixthFlagPosition, setSixthFlagPosition] = useState<FlagPosition>('raised')
  const [raiseDuration, setRaiseDuration] = useState(6) // seconds
  const [primaryRaiseCommand, setPrimaryRaiseCommand] = useState<FlagPositionCommand | null>(null)
  const [secondaryRaiseCommand, setSecondaryRaiseCommand] = useState<FlagPositionCommand | null>(null)
  const [tertiaryRaiseCommand, setTertiaryRaiseCommand] = useState<FlagPositionCommand | null>(null)
  const [fourthRaiseCommand, setFourthRaiseCommand] = useState<FlagPositionCommand | null>(null)
  const [fifthRaiseCommand, setFifthRaiseCommand] = useState<FlagPositionCommand | null>(null)
  const [sixthRaiseCommand, setSixthRaiseCommand] = useState<FlagPositionCommand | null>(null)

  const applyImageAspectRatio = useCallback((width: number, height: number) => {
    if (height <= 0) return

    const aspectRatio = width / height
    const clampedAspect = Math.min(3, Math.max(0.5, aspectRatio))

    setParams(prev => ({
      ...prev,
      width: Number((prev.height * clampedAspect).toFixed(3))
    }))
  }, [])

  // Compute a clamped aspect for the secondary flag without touching shared
  // params. Stored separately so it survives height changes.
  const recordSecondaryAspect = useCallback((width: number, height: number) => {
    if (height <= 0) return
    const aspect = width / height
    setSecondaryAspect(Math.min(3, Math.max(0.5, aspect)))
  }, [])

  const recordTertiaryAspect = useCallback((width: number, height: number) => {
    if (height <= 0) return
    const aspect = width / height
    setTertiaryAspect(Math.min(3, Math.max(0.5, aspect)))
  }, [])

  const recordFourthAspect = useCallback((width: number, height: number) => {
    if (height <= 0) return
    const aspect = width / height
    setFourthAspect(Math.min(3, Math.max(0.5, aspect)))
  }, [])

  const recordFifthAspect = useCallback((width: number, height: number) => {
    if (height <= 0) return
    const aspect = width / height
    setFifthAspect(Math.min(3, Math.max(0.5, aspect)))
  }, [])

  const recordSixthAspect = useCallback((width: number, height: number) => {
    if (height <= 0) return
    const aspect = width / height
    setSixthAspect(Math.min(3, Math.max(0.5, aspect)))
  }, [])

  // Load saved state on mount
  useEffect(() => {
    // Load settings
    const savedSettings = loadSettings()
    if (savedSettings) {
      setParams(savedSettings.params)
      setSelectedPreset(savedSettings.presetName)
      setIsSecondPoleEnabled(savedSettings.secondPoleEnabled ?? false)
      setIsThirdPoleEnabled(savedSettings.thirdPoleEnabled ?? false)
      setIsFourthPoleEnabled(savedSettings.fourthPoleEnabled ?? false)
      setIsFifthPoleEnabled(savedSettings.fifthPoleEnabled ?? false)
      setIsSixthPoleEnabled(savedSettings.sixthPoleEnabled ?? false)
      setSecondPoleDistance(savedSettings.secondPoleDistance ?? 2)
      setPrimaryScale(savedSettings.primaryScale ?? 1)
      setSecondaryScale(savedSettings.secondaryScale ?? 1)
      setTertiaryScale(savedSettings.tertiaryScale ?? 1)
      setFourthScale(savedSettings.fourthScale ?? 1)
      setFifthScale(savedSettings.fifthScale ?? 1)
      setSixthScale(savedSettings.sixthScale ?? 1)
    } else {
      // Apply default preset
      const defaultPreset = CLOTH_PRESETS.find(p => p.name === 'Nylon')
      if (defaultPreset) {
        setParams(prev => ({ ...prev, ...defaultPreset.params }))
      }
    }

    // Load saved image
    const savedImage = loadImage()
    if (savedImage) {
      setTextureUrl(savedImage)
      getImageDimensions(savedImage)
        .then(({ width, height }) => applyImageAspectRatio(width, height))
        .catch(() => {
          // Keep current ratio if dimensions cannot be read.
        })
    } else {
      // Create placeholder texture (only on client)
      const placeholder = createPlaceholderTexture()
      if (placeholder) {
        setTextureUrl(placeholder)
        applyImageAspectRatio(3, 2)
      }
    }

    // Load optional secondary flag image
    const savedSecondImage = loadImage('secondary')
    if (savedSecondImage) {
      setSecondTextureUrl(savedSecondImage)
      getImageDimensions(savedSecondImage)
        .then(({ width, height }) => recordSecondaryAspect(width, height))
        .catch(() => {
          // Keep null aspect (falls back to primary width) if unreadable.
        })
    }

    // Load optional tertiary flag image
    const savedThirdImage = loadImage('tertiary')
    if (savedThirdImage) {
      setThirdTextureUrl(savedThirdImage)
      getImageDimensions(savedThirdImage)
        .then(({ width, height }) => recordTertiaryAspect(width, height))
        .catch(() => {
          // Keep null aspect (falls back to primary width) if unreadable.
        })
    }

    const savedFourthImage = loadImage('fourth')
    if (savedFourthImage) {
      setFourthTextureUrl(savedFourthImage)
      getImageDimensions(savedFourthImage)
        .then(({ width, height }) => recordFourthAspect(width, height))
        .catch(() => {})
    }

    const savedFifthImage = loadImage('fifth')
    if (savedFifthImage) {
      setFifthTextureUrl(savedFifthImage)
      getImageDimensions(savedFifthImage)
        .then(({ width, height }) => recordFifthAspect(width, height))
        .catch(() => {})
    }

    const savedSixthImage = loadImage('sixth')
    if (savedSixthImage) {
      setSixthTextureUrl(savedSixthImage)
      getImageDimensions(savedSixthImage)
        .then(({ width, height }) => recordSixthAspect(width, height))
        .catch(() => {})
    }

    // Load user presets
    const savedUserPresets = loadUserPresets()
    if (savedUserPresets.length > 0) {
      setUserPresets(savedUserPresets)
    }

    setIsInitialized(true)
  }, [applyImageAspectRatio, recordSecondaryAspect, recordTertiaryAspect, recordFourthAspect, recordFifthAspect, recordSixthAspect])

  // Save settings when params or preset changes
  useEffect(() => {
    if (isInitialized) {
      saveSettings(params, selectedPreset, {
        secondPoleEnabled: isSecondPoleEnabled,
        secondPoleDistance,
        primaryScale,
        secondaryScale,
        thirdPoleEnabled: isThirdPoleEnabled,
        tertiaryScale,
        fourthPoleEnabled: isFourthPoleEnabled,
        fourthScale,
        fifthPoleEnabled: isFifthPoleEnabled,
        fifthScale,
        sixthPoleEnabled: isSixthPoleEnabled,
        sixthScale
      })
    }
  }, [params, selectedPreset, isSecondPoleEnabled, secondPoleDistance, primaryScale, secondaryScale, isThirdPoleEnabled, tertiaryScale, isFourthPoleEnabled, fourthScale, isFifthPoleEnabled, fifthScale, isSixthPoleEnabled, sixthScale, isInitialized])

  // Update params
  const updateParams = useCallback((newParams: Partial<ClothParams>) => {
    setParams(prev => ({ ...prev, ...newParams }))
    // Clear preset selection when manually changing params
    setSelectedPreset(null)
  }, [])

  // Handle image change
  const handleImageChange = useCallback((image: ProcessedImage | null) => {
    if (image) {
      setTextureUrl(image.dataUrl)
      applyImageAspectRatio(image.width, image.height)
      const saved = saveImage(image.dataUrl)
      if (!saved) {
        console.warn('Image too large to save to localStorage')
      }
    } else {
      clearImage()
      setTextureUrl(null)
      applyImageAspectRatio(3, 2)
    }
  }, [applyImageAspectRatio])

  // Handle secondary image change. The secondary flag tracks its own aspect
  // ratio so its width is independent of the primary flag.
  const handleSecondImageChange = useCallback((image: ProcessedImage | null) => {
    if (image) {
      setSecondTextureUrl(image.dataUrl)
      recordSecondaryAspect(image.width, image.height)
      const saved = saveImage(image.dataUrl, 'secondary')
      if (!saved) {
        console.warn('Image too large to save to localStorage')
      }
    } else {
      clearImage('secondary')
      setSecondTextureUrl(null)
      setSecondaryAspect(null)
    }
  }, [recordSecondaryAspect])

  // Handle tertiary image change.
  const handleThirdImageChange = useCallback((image: ProcessedImage | null) => {
    if (image) {
      setThirdTextureUrl(image.dataUrl)
      recordTertiaryAspect(image.width, image.height)
      const saved = saveImage(image.dataUrl, 'tertiary')
      if (!saved) {
        console.warn('Image too large to save to localStorage')
      }
    } else {
      clearImage('tertiary')
      setThirdTextureUrl(null)
      setTertiaryAspect(null)
    }
  }, [recordTertiaryAspect])

  const handleFourthImageChange = useCallback((image: ProcessedImage | null) => {
    if (image) {
      setFourthTextureUrl(image.dataUrl)
      recordFourthAspect(image.width, image.height)
      const saved = saveImage(image.dataUrl, 'fourth')
      if (!saved) console.warn('Image too large to save to localStorage')
    } else {
      clearImage('fourth')
      setFourthTextureUrl(null)
      setFourthAspect(null)
    }
  }, [recordFourthAspect])

  const handleFifthImageChange = useCallback((image: ProcessedImage | null) => {
    if (image) {
      setFifthTextureUrl(image.dataUrl)
      recordFifthAspect(image.width, image.height)
      const saved = saveImage(image.dataUrl, 'fifth')
      if (!saved) console.warn('Image too large to save to localStorage')
    } else {
      clearImage('fifth')
      setFifthTextureUrl(null)
      setFifthAspect(null)
    }
  }, [recordFifthAspect])

  const handleSixthImageChange = useCallback((image: ProcessedImage | null) => {
    if (image) {
      setSixthTextureUrl(image.dataUrl)
      recordSixthAspect(image.width, image.height)
      const saved = saveImage(image.dataUrl, 'sixth')
      if (!saved) console.warn('Image too large to save to localStorage')
    } else {
      clearImage('sixth')
      setSixthTextureUrl(null)
      setSixthAspect(null)
    }
  }, [recordSixthAspect])

  // Toggle pause
  const togglePause = useCallback(() => {
    setIsPaused(prev => !prev)
  }, [])

  // Reset simulation
  const reset = useCallback(() => {
    setResetTrigger(prev => prev + 1)
    setPrimaryFlagPosition('raised')
    setSecondaryFlagPosition('raised')
    setTertiaryFlagPosition('raised')
    setFourthFlagPosition('raised')
    setFifthFlagPosition('raised')
    setSixthFlagPosition('raised')
  }, [])

  // Select preset
  const selectPreset = useCallback((preset: ClothPreset) => {
    setParams(prev => ({ ...prev, ...preset.params }))
    setSelectedPreset(preset.name)
    // Reset simulation when changing preset
    setResetTrigger(prev => prev + 1)
  }, [])

  // Save user preset
  const savePreset = useCallback((name: string) => {
    const newPreset: ClothPreset = {
      name,
      params: {
        mass: params.mass,
        stretchStiffness: params.stretchStiffness,
        bendStiffness: params.bendStiffness,
        damping: params.damping,
        drag: params.drag
      }
    }
    
    // Check if preset with same name exists
    const existingIndex = userPresets.findIndex(p => p.name === name)
    let updatedPresets: ClothPreset[]
    
    if (existingIndex >= 0) {
      // Update existing preset
      updatedPresets = [...userPresets]
      updatedPresets[existingIndex] = newPreset
    } else {
      // Add new preset
      updatedPresets = [...userPresets, newPreset]
    }
    
    setUserPresets(updatedPresets)
    setSelectedPreset(name)
    saveUserPresets(updatedPresets)
  }, [params, userPresets])

  // Load user preset
  const loadPreset = useCallback((preset: ClothPreset) => {
    selectPreset(preset)
  }, [selectPreset])

  const setPrimaryFlagPositionAndRaise = useCallback((position: FlagPosition) => {
    setPrimaryFlagPosition(position)
    setPrimaryRaiseCommand({ position, duration: raiseDuration, trigger: Date.now() })
  }, [raiseDuration])

  const setSecondaryFlagPositionAndRaise = useCallback((position: FlagPosition) => {
    setSecondaryFlagPosition(position)
    setSecondaryRaiseCommand({ position, duration: raiseDuration, trigger: Date.now() })
  }, [raiseDuration])

  const setTertiaryFlagPositionAndRaise = useCallback((position: FlagPosition) => {
    setTertiaryFlagPosition(position)
    setTertiaryRaiseCommand({ position, duration: raiseDuration, trigger: Date.now() })
  }, [raiseDuration])

  const setFourthFlagPositionAndRaise = useCallback((position: FlagPosition) => {
    setFourthFlagPosition(position)
    setFourthRaiseCommand({ position, duration: raiseDuration, trigger: Date.now() })
  }, [raiseDuration])

  const setFifthFlagPositionAndRaise = useCallback((position: FlagPosition) => {
    setFifthFlagPosition(position)
    setFifthRaiseCommand({ position, duration: raiseDuration, trigger: Date.now() })
  }, [raiseDuration])

  const setSixthFlagPositionAndRaise = useCallback((position: FlagPosition) => {
    setSixthFlagPosition(position)
    setSixthRaiseCommand({ position, duration: raiseDuration, trigger: Date.now() })
  }, [raiseDuration])

  const toggleSecondPoleEnabled = useCallback(() => {
    setIsSecondPoleEnabled(prev => !prev)
  }, [])

  const toggleThirdPoleEnabled = useCallback(() => {
    setIsThirdPoleEnabled(prev => !prev)
  }, [])

  const toggleFourthPoleEnabled = useCallback(() => {
    setIsFourthPoleEnabled(prev => !prev)
  }, [])

  const toggleFifthPoleEnabled = useCallback(() => {
    setIsFifthPoleEnabled(prev => !prev)
  }, [])

  const toggleSixthPoleEnabled = useCallback(() => {
    setIsSixthPoleEnabled(prev => !prev)
  }, [])

  const updateSecondPoleDistance = useCallback((distance: number) => {
    setSecondPoleDistance(distance)
  }, [])

  const updatePrimaryScale = useCallback((scale: number) => {
    setPrimaryScale(clampFlagScale(scale))
  }, [])

  const updateSecondaryScale = useCallback((scale: number) => {
    setSecondaryScale(clampFlagScale(scale))
  }, [])

  const updateTertiaryScale = useCallback((scale: number) => {
    setTertiaryScale(clampFlagScale(scale))
  }, [])

  const updateFourthScale = useCallback((scale: number) => {
    setFourthScale(clampFlagScale(scale))
  }, [])

  const updateFifthScale = useCallback((scale: number) => {
    setFifthScale(clampFlagScale(scale))
  }, [])

  const updateSixthScale = useCallback((scale: number) => {
    setSixthScale(clampFlagScale(scale))
  }, [])

  // Update raise duration
  const updateRaiseDuration = useCallback((duration: number) => {
    setRaiseDuration(duration)
  }, [])

  // Handlers for setting flag position with explicit duration (used by aux panel commands)
  const setPrimaryFlagPositionWithDuration = useCallback((position: FlagPosition, duration: number) => {
    setPrimaryFlagPosition(position)
    setPrimaryRaiseCommand({ position, duration, trigger: Date.now() })
  }, [])

  const setSecondaryFlagPositionWithDuration = useCallback((position: FlagPosition, duration: number) => {
    setSecondaryFlagPosition(position)
    setSecondaryRaiseCommand({ position, duration, trigger: Date.now() })
  }, [])

  const setTertiaryFlagPositionWithDuration = useCallback((position: FlagPosition, duration: number) => {
    setTertiaryFlagPosition(position)
    setTertiaryRaiseCommand({ position, duration, trigger: Date.now() })
  }, [])

  const setFourthFlagPositionWithDuration = useCallback((position: FlagPosition, duration: number) => {
    setFourthFlagPosition(position)
    setFourthRaiseCommand({ position, duration, trigger: Date.now() })
  }, [])

  const setFifthFlagPositionWithDuration = useCallback((position: FlagPosition, duration: number) => {
    setFifthFlagPosition(position)
    setFifthRaiseCommand({ position, duration, trigger: Date.now() })
  }, [])

  const setSixthFlagPositionWithDuration = useCallback((position: FlagPosition, duration: number) => {
    setSixthFlagPosition(position)
    setSixthRaiseCommand({ position, duration, trigger: Date.now() })
  }, [])

  // Per-flag width override for the secondary flag (height * its own aspect),
  // or null when no secondary image has been chosen.
  const secondaryWidth = secondaryAspect != null
    ? Number((params.height * secondaryAspect).toFixed(3))
    : null

  const tertiaryWidth = tertiaryAspect != null
    ? Number((params.height * tertiaryAspect).toFixed(3))
    : null

  const fourthWidth = fourthAspect != null
    ? Number((params.height * fourthAspect).toFixed(3))
    : null

  const fifthWidth = fifthAspect != null
    ? Number((params.height * fifthAspect).toFixed(3))
    : null

  const sixthWidth = sixthAspect != null
    ? Number((params.height * sixthAspect).toFixed(3))
    : null

  return {
    params,
    textureUrl,
    secondTextureUrl,
    thirdTextureUrl,
    fourthTextureUrl,
    fifthTextureUrl,
    sixthTextureUrl,
    secondaryWidth,
    tertiaryWidth,
    fourthWidth,
    fifthWidth,
    sixthWidth,
    isPaused,
    resetTrigger,
    selectedPreset,
    userPresets,
    isInitialized,
    isSecondPoleEnabled,
    isThirdPoleEnabled,
    isFourthPoleEnabled,
    isFifthPoleEnabled,
    isSixthPoleEnabled,
    secondPoleDistance,
    primaryScale,
    secondaryScale,
    tertiaryScale,
    fourthScale,
    fifthScale,
    sixthScale,
    primaryFlagPosition,
    secondaryFlagPosition,
    tertiaryFlagPosition,
    fourthFlagPosition,
    fifthFlagPosition,
    sixthFlagPosition,
    raiseDuration,
    primaryRaiseCommand,
    secondaryRaiseCommand,
    tertiaryRaiseCommand,
    fourthRaiseCommand,
    fifthRaiseCommand,
    sixthRaiseCommand,
    updateParams,
    handleImageChange,
    handleSecondImageChange,
    handleThirdImageChange,
    handleFourthImageChange,
    handleFifthImageChange,
    handleSixthImageChange,
    togglePause,
    reset,
    selectPreset,
    savePreset,
    loadPreset,
    setPrimaryFlagPosition: setPrimaryFlagPositionAndRaise,
    setSecondaryFlagPosition: setSecondaryFlagPositionAndRaise,
    setTertiaryFlagPosition: setTertiaryFlagPositionAndRaise,
    setFourthFlagPosition: setFourthFlagPositionAndRaise,
    setFifthFlagPosition: setFifthFlagPositionAndRaise,
    setSixthFlagPosition: setSixthFlagPositionAndRaise,
    setPrimaryFlagPositionWithDuration,
    setSecondaryFlagPositionWithDuration,
    setTertiaryFlagPositionWithDuration,
    setFourthFlagPositionWithDuration,
    setFifthFlagPositionWithDuration,
    setSixthFlagPositionWithDuration,
    toggleSecondPoleEnabled,
    toggleThirdPoleEnabled,
    toggleFourthPoleEnabled,
    toggleFifthPoleEnabled,
    toggleSixthPoleEnabled,
    updateSecondPoleDistance,
    updatePrimaryScale,
    updateSecondaryScale,
    updateTertiaryScale,
    updateFourthScale,
    updateFifthScale,
    updateSixthScale,
    updateRaiseDuration
  }
}
