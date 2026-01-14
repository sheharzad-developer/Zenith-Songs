'use client'

import { useEffect, useRef, useState } from 'react'
import { useScroll, useTransform, motion } from 'framer-motion'

const TOTAL_FRAMES = 80 // 1-80
const IMAGE_PATH = '/frames/frames/ezgif-frame-'

export default function HeadphoneScroll() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [images, setImages] = useState<HTMLImageElement[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadedCount, setLoadedCount] = useState(0)

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  })

  // Map scroll progress (0-1) to frame index (0-39, which maps to frames 1-40)
  const frameIndex = useTransform(scrollYProgress, [0, 1], [0, TOTAL_FRAMES - 1])

  // Load all images with full quality
  useEffect(() => {
    const loadImages = async () => {
      const imagePromises: Promise<HTMLImageElement>[] = []
      
      for (let i = 1; i <= TOTAL_FRAMES; i++) {
        const img = new Image()
        // Disable image decoding to ensure full quality
        img.decoding = 'async'
        const promise = new Promise<HTMLImageElement>((resolve, reject) => {
          img.onload = () => {
            setLoadedCount((prev) => prev + 1)
            resolve(img)
          }
          img.onerror = () => {
            // If image doesn't exist, create a placeholder
            const placeholder = new Image()
            placeholder.width = 1920
            placeholder.height = 1080
            setLoadedCount((prev) => prev + 1)
            resolve(placeholder)
          }
          // Frames are 1-indexed: ezgif-frame-001.jpg through ezgif-frame-080.jpg
          const paddedIndex = i.toString().padStart(3, '0')
          img.src = `${IMAGE_PATH}${paddedIndex}.jpg`
        })
        imagePromises.push(promise)
      }

      const loadedImages = await Promise.all(imagePromises)
      setImages(loadedImages)
      setIsLoading(false)
    }

    loadImages()
  }, [])

  // Draw current frame to canvas with smooth interpolation
  useEffect(() => {
    if (!canvasRef.current || images.length === 0) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d', { 
      alpha: false,
      desynchronized: true // Better performance
    })
    if (!ctx) return

    // Enable high-quality rendering
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    
    let rafId: number | null = null

    const drawFrame = (latest: number) => {
      // Cancel previous frame if still running
      if (rafId !== null) {
        cancelAnimationFrame(rafId)
      }

      rafId = requestAnimationFrame(() => {
        const currentFrame = latest
        const frame1 = Math.floor(currentFrame)
        const frame2 = Math.min(frame1 + 1, images.length - 1)
        const t = currentFrame - frame1 // Interpolation factor (0-1)
        
        const clampedFrame1 = Math.max(0, Math.min(frame1, images.length - 1))
        const clampedFrame2 = Math.max(0, Math.min(frame2, images.length - 1))
        
        const img1 = images[clampedFrame1]
        const img2 = images[clampedFrame2]

        if (img1 && img1.complete) {
          // Use CSS dimensions (not internal canvas dimensions) since context is scaled by dpr
          const rect = canvas.getBoundingClientRect()
          const cssWidth = rect.width
          const cssHeight = rect.height
          
          // Calculate aspect ratio and scaling
          const canvasAspect = cssWidth / cssHeight
          const imgAspect = img1.width / img1.height

          ctx.clearRect(0, 0, cssWidth, cssHeight)
          ctx.fillStyle = '#050505'
          ctx.fillRect(0, 0, cssWidth, cssHeight)

          let drawWidth = cssWidth
          let drawHeight = cssHeight
          let offsetX = 0
          let offsetY = 0

          if (imgAspect > canvasAspect) {
            // Image is wider - fit to height
            drawHeight = cssHeight
            drawWidth = drawHeight * imgAspect
            offsetX = (cssWidth - drawWidth) / 2
          } else {
            // Image is taller - fit to width
            drawWidth = cssWidth
            drawHeight = drawWidth / imgAspect
            offsetY = (cssHeight - drawHeight) / 2
          }

          // Draw current frame
          ctx.globalAlpha = 1 - t
          ctx.drawImage(img1, offsetX, offsetY, drawWidth, drawHeight)

          // Crossfade to next frame for ultra-smooth transitions
          if (img2 && img2.complete && clampedFrame2 !== clampedFrame1 && t > 0) {
            ctx.globalAlpha = t
            ctx.drawImage(img2, offsetX, offsetY, drawWidth, drawHeight)
          }

          ctx.globalAlpha = 1
        }
      })
    }

    const unsubscribe = frameIndex.on('change', drawFrame)

    return () => {
      unsubscribe()
      if (rafId !== null) {
        cancelAnimationFrame(rafId)
      }
    }
  }, [images, frameIndex])

  // Set canvas size with device pixel ratio for crisp rendering
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const resizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1
      const rect = canvas.getBoundingClientRect()
      
      // Set internal resolution (actual pixel size)
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      
      // Set display size (CSS size)
      canvas.style.width = `${rect.width}px`
      canvas.style.height = `${rect.height}px`
      
      // Scale context to account for device pixel ratio
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.scale(dpr, dpr)
        // Enable high-quality image rendering
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
      }
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    return () => window.removeEventListener('resize', resizeCanvas)
  }, [])

  // Text overlay animations based on scroll progress
  const titleOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0])
  const titleScale = useTransform(scrollYProgress, [0, 0.15], [1, 0.8])

  const precisionOpacity = useTransform(scrollYProgress, [0.25, 0.35, 0.55, 0.65], [0, 1, 1, 0])
  const precisionX = useTransform(scrollYProgress, [0.25, 0.35], [-100, 0])

  const titaniumOpacity = useTransform(scrollYProgress, [0.55, 0.65, 0.85, 0.95], [0, 1, 1, 0])
  const titaniumX = useTransform(scrollYProgress, [0.55, 0.65], [100, 0])

  const ctaOpacity = useTransform(scrollYProgress, [0.85, 0.95], [0, 1])
  const ctaScale = useTransform(scrollYProgress, [0.85, 0.95], [0.8, 1])

  return (
    <div ref={containerRef} className="relative w-full h-[400vh]">
      {/* Loading State */}
      {isLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-2 border-white/20 border-t-white/90 rounded-full animate-spin" />
            <p className="text-white/60 text-sm">
              Loading {loadedCount} / {TOTAL_FRAMES} frames
            </p>
          </div>
        </div>
      )}

      {/* Sticky Canvas */}
      <div className="sticky top-0 w-full h-screen flex items-center justify-center bg-[#050505]">
        <canvas
          ref={canvasRef}
          className="w-full h-full object-contain"
          style={{ 
            willChange: 'contents',
            imageRendering: 'auto'
          }}
        />
      </div>

      {/* Text Overlays */}
      {/* 0% Scroll: "Zenith X. Pure Sound." */}
      <motion.div
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none"
        style={{ opacity: titleOpacity, scale: titleScale }}
      >
        <h1 className="text-6xl md:text-8xl font-light tracking-tight text-white/90 text-center">
          Zenith X.
          <br />
          <span className="text-white/60">Pure Sound.</span>
        </h1>
      </motion.div>

      {/* 30% Scroll: "Precision Engineering." */}
      <motion.div
        className="fixed top-1/2 left-8 md:left-16 z-10 pointer-events-none"
        style={{ opacity: precisionOpacity, x: precisionX }}
      >
        <h2 className="text-4xl md:text-6xl font-light tracking-tight text-white/90">
          Precision
          <br />
          Engineering.
        </h2>
      </motion.div>

      {/* 60% Scroll: "Titanium Drivers." */}
      <motion.div
        className="fixed top-1/2 right-8 md:right-16 z-10 pointer-events-none text-right"
        style={{ opacity: titaniumOpacity, x: titaniumX }}
      >
        <h2 className="text-4xl md:text-6xl font-light tracking-tight text-white/90">
          Titanium
          <br />
          Drivers.
        </h2>
      </motion.div>

      {/* 90% Scroll: "Hear Everything." */}
      <motion.div
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none"
        style={{ opacity: ctaOpacity, scale: ctaScale }}
      >
        <h2 className="text-5xl md:text-7xl font-light tracking-tight text-white/90 text-center">
          Hear Everything.
        </h2>
        <motion.button
          className="mt-8 mx-auto block px-8 py-4 border border-white/30 text-white/90 hover:bg-white/10 transition-colors text-lg tracking-wide"
          style={{ opacity: ctaOpacity }}
        >
          Experience Zenith X
        </motion.button>
      </motion.div>
    </div>
  )
}

