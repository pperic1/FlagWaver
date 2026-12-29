'use client'

import { useEffect, useState, useRef } from 'react'
import { ControlPanel } from '@/components/control-panel'
import { ClothParams, ClothPreset, FlagPosition } from '@/lib/cloth-simulation'
import { ProcessedImage } from '@/lib/image-utils'

export default function AuxControlsPage() {
  const bcRef = useRef<BroadcastChannel | null>(null)
  const versionRef = useRef<number>(0)
  const [ready, setReady] = useState(false)
  const [params, setParams] = useState<ClothParams | any>({})
  const [isPaused, setIsPaused] = useState(false)
  const [isSecondPoleEnabled, setIsSecondPoleEnabled] = useState(false)
  const [isThirdPoleEnabled, setIsThirdPoleEnabled] = useState(false)
  const [isFourthPoleEnabled, setIsFourthPoleEnabled] = useState(false)
  const [isFifthPoleEnabled, setIsFifthPoleEnabled] = useState(false)
  const [isSixthPoleEnabled, setIsSixthPoleEnabled] = useState(false)
  const [primaryScale, setPrimaryScale] = useState(1)
  const [secondaryScale, setSecondaryScale] = useState(1)
  const [tertiaryScale, setTertiaryScale] = useState(1)
  const [fourthScale, setFourthScale] = useState(1)
  const [fifthScale, setFifthScale] = useState(1)
  const [sixthScale, setSixthScale] = useState(1)
  const [secondPoleDistance, setSecondPoleDistance] = useState(2)
  const [primaryFlagPosition, setPrimaryFlagPosition] = useState<FlagPosition>('raised')
  const [secondaryFlagPosition, setSecondaryFlagPosition] = useState<FlagPosition>('raised')
  const [tertiaryFlagPosition, setTertiaryFlagPosition] = useState<FlagPosition>('raised')
  const [fourthFlagPosition, setFourthFlagPosition] = useState<FlagPosition>('raised')
  const [fifthFlagPosition, setFifthFlagPosition] = useState<FlagPosition>('raised')
  const [sixthFlagPosition, setSixthFlagPosition] = useState<FlagPosition>('raised')
  const [raiseDuration, setRaiseDuration] = useState(2)
  const [textureUrl, setTextureUrl] = useState<string | null>(null)
  const [secondTextureUrl, setSecondTextureUrl] = useState<string | null>(null)
  const [thirdTextureUrl, setThirdTextureUrl] = useState<string | null>(null)
  const [fourthTextureUrl, setFourthTextureUrl] = useState<string | null>(null)
  const [fifthTextureUrl, setFifthTextureUrl] = useState<string | null>(null)
  const [sixthTextureUrl, setSixthTextureUrl] = useState<string | null>(null)
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null)
  const [userPresets, setUserPresets] = useState<ClothPreset[]>([])

  // Helper to apply state from payload
  const applyState = (s: any) => {
    if (s.params) setParams(s.params)
    if (typeof s.isPaused === 'boolean') setIsPaused(s.isPaused)
    if (typeof s.isSecondPoleEnabled === 'boolean') setIsSecondPoleEnabled(s.isSecondPoleEnabled)
    if (typeof s.isThirdPoleEnabled === 'boolean') setIsThirdPoleEnabled(s.isThirdPoleEnabled)
    if (typeof s.isFourthPoleEnabled === 'boolean') setIsFourthPoleEnabled(s.isFourthPoleEnabled)
    if (typeof s.isFifthPoleEnabled === 'boolean') setIsFifthPoleEnabled(s.isFifthPoleEnabled)
    if (typeof s.isSixthPoleEnabled === 'boolean') setIsSixthPoleEnabled(s.isSixthPoleEnabled)
    if (typeof s.primaryScale === 'number') setPrimaryScale(s.primaryScale)
    if (typeof s.secondaryScale === 'number') setSecondaryScale(s.secondaryScale)
    if (typeof s.tertiaryScale === 'number') setTertiaryScale(s.tertiaryScale)
    if (typeof s.fourthScale === 'number') setFourthScale(s.fourthScale)
    if (typeof s.fifthScale === 'number') setFifthScale(s.fifthScale)
    if (typeof s.sixthScale === 'number') setSixthScale(s.sixthScale)
    if (typeof s.secondPoleDistance === 'number') setSecondPoleDistance(s.secondPoleDistance)
    if (s.primaryFlagPosition) setPrimaryFlagPosition(s.primaryFlagPosition)
    if (s.secondaryFlagPosition) setSecondaryFlagPosition(s.secondaryFlagPosition)
    if (s.tertiaryFlagPosition) setTertiaryFlagPosition(s.tertiaryFlagPosition)
    if (s.fourthFlagPosition) setFourthFlagPosition(s.fourthFlagPosition)
    if (s.fifthFlagPosition) setFifthFlagPosition(s.fifthFlagPosition)
    if (s.sixthFlagPosition) setSixthFlagPosition(s.sixthFlagPosition)
    if (typeof s.raiseDuration === 'number') setRaiseDuration(s.raiseDuration)
    if (typeof s.textureUrl === 'string') setTextureUrl(s.textureUrl)
    if (typeof s.secondTextureUrl === 'string') setSecondTextureUrl(s.secondTextureUrl)
    if (typeof s.thirdTextureUrl === 'string') setThirdTextureUrl(s.thirdTextureUrl)
    if (typeof s.fourthTextureUrl === 'string') setFourthTextureUrl(s.fourthTextureUrl)
    if (typeof s.fifthTextureUrl === 'string') setFifthTextureUrl(s.fifthTextureUrl)
    if (typeof s.sixthTextureUrl === 'string') setSixthTextureUrl(s.sixthTextureUrl)
    if (typeof s.selectedPreset === 'string' || s.selectedPreset === null) setSelectedPreset(s.selectedPreset)
    if (Array.isArray(s.userPresets)) setUserPresets(s.userPresets)
    setReady(true)
  }

  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return
    const bc = new BroadcastChannel('flag-controls')
    bcRef.current = bc

    bc.onmessage = (ev) => {
      const msg = ev.data
      if (!msg || typeof msg !== 'object') return

      if (msg.type === 'state' && msg.payload) {
        // version check
        if (typeof msg.version === 'number' && msg.version <= versionRef.current) return
        if (typeof msg.version === 'number') versionRef.current = msg.version
        applyState(msg.payload)
      }
    }

    // Try to get initial state from opener (main window)
    const getInitialState = async () => {
      try {
        if (window.opener && typeof window.opener.getFlagWaverState === 'function') {
          const state = window.opener.getFlagWaverState()
          if (state && typeof state === 'object') {
            applyState(state)
            return
          }
        }
      } catch (e) {
        // ignore CORS/access errors
      }

      // Fallback: request initial state via BroadcastChannel
      try {
        bc.postMessage({ type: 'requestInit' })
        // Set a timeout to ensure we mark as ready even if no response
        const timeout = setTimeout(() => {
          if (!ready) setReady(true)
        }, 1000)
        return () => clearTimeout(timeout)
      } catch (e) {
        // ignore
      }
    }

    getInitialState()

    return () => {
      try { bc.close() } catch (e) {}
      bcRef.current = null
    }
  }, [])

  // Add a timeout safety net to ensure the aux window shows content even if state sync fails
  useEffect(() => {
    const timeout = setTimeout(() => {
      setReady(true)
    }, 2000)
    return () => clearTimeout(timeout)
  }, [])

  // wrapper handlers send commands to the main window via BroadcastChannel
  const post = (action: string, payload?: any) => {
    const bc = bcRef.current
    if (!bc) return
    bc.postMessage({ type: 'command', action, payload })
  }
  const handleParamsChange = (p: Partial<ClothParams>) => post('setParams', p)
  const handlePauseToggle = () => post('togglePause')
  const handleReset = () => post('reset')
  const handlePresetSelect = (preset: ClothPreset) => post('selectPreset', preset)
  const handlePresetSave = (name: string) => post('savePreset', name)
  const handleSecondPoleToggle = (checked?: boolean) => post('setSecondPole', typeof checked === 'boolean' ? checked : !isSecondPoleEnabled)
  const handleThirdPoleToggle = (checked?: boolean) => post('setThirdPole', typeof checked === 'boolean' ? checked : !isThirdPoleEnabled)
  const handleFourthPoleToggle = (checked?: boolean) => post('setFourthPole', typeof checked === 'boolean' ? checked : !isFourthPoleEnabled)
  const handleFifthPoleToggle = (checked?: boolean) => post('setFifthPole', typeof checked === 'boolean' ? checked : !isFifthPoleEnabled)
  const handleSixthPoleToggle = (checked?: boolean) => post('setSixthPole', typeof checked === 'boolean' ? checked : !isSixthPoleEnabled)
  const handlePrimaryScale = (v: number) => post('setPrimaryScale', v)
  const handleSecondaryScale = (v: number) => post('setSecondaryScale', v)
  const handleTertiaryScale = (v: number) => post('setTertiaryScale', v)
  const handleFourthScale = (v: number) => post('setFourthScale', v)
  const handleFifthScale = (v: number) => post('setFifthScale', v)
  const handleSixthScale = (v: number) => post('setSixthScale', v)
  const handlePrimaryFlagPosition = (pos: FlagPosition) => post('setPrimaryFlagPosition', { pos, duration: raiseDuration })
  const handleSecondaryFlagPosition = (pos: FlagPosition) => post('setSecondaryFlagPosition', { pos, duration: raiseDuration })
  const handleTertiaryFlagPosition = (pos: FlagPosition) => post('setTertiaryFlagPosition', { pos, duration: raiseDuration })
  const handleFourthFlagPosition = (pos: FlagPosition) => post('setFourthFlagPosition', { pos, duration: raiseDuration })
  const handleFifthFlagPosition = (pos: FlagPosition) => post('setFifthFlagPosition', { pos, duration: raiseDuration })
  const handleSixthFlagPosition = (pos: FlagPosition) => post('setSixthFlagPosition', { pos, duration: raiseDuration })
  const handleAllFlagsPosition = (pos: FlagPosition) => {
    setPrimaryFlagPosition(pos)
    if (isSecondPoleEnabled) setSecondaryFlagPosition(pos)
    if (isSecondPoleEnabled && isThirdPoleEnabled) setTertiaryFlagPosition(pos)
    if (isSecondPoleEnabled && isThirdPoleEnabled && isFourthPoleEnabled) setFourthFlagPosition(pos)
    if (isSecondPoleEnabled && isThirdPoleEnabled && isFourthPoleEnabled && isFifthPoleEnabled) setFifthFlagPosition(pos)
    if (isSecondPoleEnabled && isThirdPoleEnabled && isFourthPoleEnabled && isFifthPoleEnabled && isSixthPoleEnabled) setSixthFlagPosition(pos)
    post('setAllFlagsPosition', { pos, duration: raiseDuration })
  }
  const handleRaiseDuration = (v: number) => {
    setRaiseDuration(v)
    post('setRaiseDuration', v)
  }

  // Image sending: try postMessage to opener with Blob, fallback to BroadcastChannel with processedImage
  const sendImageToMain = async (slot: 'primary'|'secondary'|'tertiary'|'fourth'|'fifth'|'sixth', processed: ProcessedImage) => {
    try {
      if (typeof window !== 'undefined' && window.opener && window.opener !== window) {
        // convert dataUrl to blob then postMessage
        const res = await fetch(processed.dataUrl)
        const blob = await res.blob()
        try {
          window.opener.postMessage({ type: 'uploadImage', slot, blob }, '*')
          return
        } catch (e) {
          // fallback to BroadcastChannel
        }
      }
    } catch (e) {
      // ignore and fallback to bc
    }

    // fallback: send processed image via BroadcastChannel
    post('uploadImage', { slot, processedImage: processed })
  }

  const handleImageChange = (slot: 'primary'|'secondary'|'tertiary'|'fourth'|'fifth'|'sixth', processed: ProcessedImage | null) => {
    if (processed) {
      sendImageToMain(slot, processed)
    } else {
      post('clearImage', slot)
    }
  }

  return (
    <div className="h-screen w-screen bg-background">
      <div className="max-w-[900px] mx-auto h-full">
        <h1 className="p-4 text-lg font-semibold">FlagWaver — Controls (aux window)</h1>
        {!ready && (
          <div className="p-4 text-sm text-muted-foreground">Waiting for main window to supply initial state...</div>
        )}

        <div className="h-[calc(100%-64px)] border-t border-border">
          <ControlPanel
            params={params}
            onParamsChange={handleParamsChange}
            isPaused={isPaused}
            onPauseToggle={handlePauseToggle}
            onReset={handleReset}
            currentImage={textureUrl}
            onImageChange={(image) => handleImageChange('primary', image)}
            secondImage={secondTextureUrl}
            onSecondImageChange={(image) => handleImageChange('secondary', image)}
            thirdImage={thirdTextureUrl}
            onThirdImageChange={(image) => handleImageChange('tertiary', image)}
            fourthImage={fourthTextureUrl}
            onFourthImageChange={(image) => handleImageChange('fourth', image)}
            fifthImage={fifthTextureUrl}
            onFifthImageChange={(image) => handleImageChange('fifth', image)}
            sixthImage={sixthTextureUrl}
            onSixthImageChange={(image) => handleImageChange('sixth', image)}
            selectedPreset={selectedPreset}
            onPresetSelect={handlePresetSelect}
            userPresets={userPresets}
            onSavePreset={handlePresetSave}
            onLoadPreset={handlePresetSelect}
            isSecondPoleEnabled={isSecondPoleEnabled}
            isThirdPoleEnabled={isThirdPoleEnabled}
            isFourthPoleEnabled={isFourthPoleEnabled}
            isFifthPoleEnabled={isFifthPoleEnabled}
            isSixthPoleEnabled={isSixthPoleEnabled}
            secondPoleDistance={secondPoleDistance}
            onSecondPoleToggle={handleSecondPoleToggle}
            onThirdPoleToggle={handleThirdPoleToggle}
            onFourthPoleToggle={handleFourthPoleToggle}
            onFifthPoleToggle={handleFifthPoleToggle}
            onSixthPoleToggle={handleSixthPoleToggle}
            onSecondPoleDistanceChange={(v) => post('setSecondPoleDistance', v)}
            primaryScale={primaryScale}
            secondaryScale={secondaryScale}
            tertiaryScale={tertiaryScale}
            fourthScale={fourthScale}
            fifthScale={fifthScale}
            sixthScale={sixthScale}
            onPrimaryScaleChange={handlePrimaryScale}
            onSecondaryScaleChange={handleSecondaryScale}
            onTertiaryScaleChange={handleTertiaryScale}
            onFourthScaleChange={handleFourthScale}
            onFifthScaleChange={handleFifthScale}
            onSixthScaleChange={handleSixthScale}
            primaryFlagPosition={primaryFlagPosition}
            secondaryFlagPosition={secondaryFlagPosition}
            tertiaryFlagPosition={tertiaryFlagPosition}
            fourthFlagPosition={fourthFlagPosition}
            fifthFlagPosition={fifthFlagPosition}
            sixthFlagPosition={sixthFlagPosition}
            raiseDuration={raiseDuration}
            onPrimaryFlagPositionChange={handlePrimaryFlagPosition}
            onSecondaryFlagPositionChange={handleSecondaryFlagPosition}
            onTertiaryFlagPositionChange={handleTertiaryFlagPosition}
            onFourthFlagPositionChange={handleFourthFlagPosition}
            onFifthFlagPositionChange={handleFifthFlagPosition}
            onSixthFlagPositionChange={handleSixthFlagPosition}
            onAllFlagsPositionChange={handleAllFlagsPosition}
            onRaiseDurationChange={handleRaiseDuration}
            backend={'WebGL'}
          />
        </div>
      </div>
    </div>
  )
}
