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
          // Get canvas CSS dimensions (what's actually displayed)
          const rect = canvas.getBoundingClientRect()
          const canvasWidth = Math.max(rect.width || window.innerWidth, 1)
          const canvasHeight = Math.max(rect.height || window.innerHeight, 1)
          
          // Calculate aspect ratios
          const canvasAspect = canvasWidth / canvasHeight
          const imgAspect = img1.width / img1.height

          // Clear and fill background to match #050505
          ctx.clearRect(0, 0, canvasWidth, canvasHeight)
          ctx.fillStyle = '#050505'
          ctx.fillRect(0, 0, canvasWidth, canvasHeight)

          // Calculate image dimensions to fit within canvas (object-fit: contain)
          let imageDrawWidth: number
          let imageDrawHeight: number
          let offsetX: number
          let offsetY: number

          if (imgAspect > canvasAspect) {
            // Image is wider than canvas - fit to canvas width
            imageDrawWidth = canvasWidth
            imageDrawHeight = imageDrawWidth / imgAspect
            offsetX = 0
            offsetY = (canvasHeight - imageDrawHeight) / 2
          } else {
            // Image is taller than canvas - fit to canvas height
            imageDrawHeight = canvasHeight
            imageDrawWidth = imageDrawHeight * imgAspect
            offsetX = (canvasWidth - imageDrawWidth) / 2
            offsetY = 0
          }

          // Ensure we don't draw outside canvas bounds
          const maxWidth = Math.min(imageDrawWidth, canvasWidth)
          const maxHeight = Math.min(imageDrawHeight, canvasHeight)
          
          // Clamp offsets to ensure image stays within bounds
          offsetX = Math.max(0, Math.min(offsetX, canvasWidth - maxWidth))
          offsetY = Math.max(0, Math.min(offsetY, canvasHeight - maxHeight))

          // Draw current frame
          ctx.globalAlpha = 1 - t
          ctx.drawImage(img1, offsetX, offsetY, imageDrawWidth, imageDrawHeight)

          // Crossfade to next frame for ultra-smooth transitions
          if (img2 && img2.complete && clampedFrame2 !== clampedFrame1 && t > 0) {
            ctx.globalAlpha = t
            ctx.drawImage(img2, offsetX, offsetY, imageDrawWidth, imageDrawHeight)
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
      
      // Ensure we have valid dimensions - use viewport as fallback
      const width = Math.max(rect.width || window.innerWidth, 1)
      const height = Math.max(rect.height || window.innerHeight, 1)
      
      // Set internal resolution (actual pixel size)
      canvas.width = width * dpr
      canvas.height = height * dpr
      
      // Set display size (CSS size)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      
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
    
    // Use ResizeObserver for more accurate resize detection
    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas()
    })
    
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement)
    }
    
    window.addEventListener('resize', resizeCanvas)
    window.addEventListener('orientationchange', () => {
      setTimeout(resizeCanvas, 100) // Delay to ensure dimensions are updated
    })
    
    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', resizeCanvas)
      window.removeEventListener('orientationchange', resizeCanvas)
    }
  }, [])

  // Text overlay animations based on scroll progress
  const titleOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0])
  const titleScale = useTransform(scrollYProgress, [0, 0.15], [1, 0.8])

  // Use smaller animation distances that work well on both mobile and desktop
  const precisionOpacity = useTransform(scrollYProgress, [0.25, 0.35, 0.55, 0.65], [0, 1, 1, 0])
  const precisionX = useTransform(scrollYProgress, [0.25, 0.35], [-50, 0])

  const titaniumOpacity = useTransform(scrollYProgress, [0.55, 0.65, 0.85, 0.95], [0, 1, 1, 0])
  const titaniumX = useTransform(scrollYProgress, [0.55, 0.65], [50, 0])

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
      <div className="sticky top-0 w-full h-screen min-h-screen flex items-center justify-center bg-[#050505] overflow-hidden">
        <canvas
          ref={canvasRef}
          className="w-full h-full object-contain object-center"
          style={{ 
            willChange: 'contents',
            imageRendering: 'auto',
            touchAction: 'none',
            display: 'block',
            maxWidth: '100%',
            maxHeight: '100%'
          }}
        />
      </div>

      {/* Text Overlays */}
      {/* 0% Scroll: "Zenith X. Pure Sound." */}
      <motion.div
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none px-4"
        style={{ opacity: titleOpacity, scale: titleScale }}
      >
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-normal tracking-tight text-white text-center drop-shadow-[0_0_20px_rgba(0,0,0,0.8)] [text-shadow:_0_2px_10px_rgba(0,0,0,0.9)]">
          Zenith X.
          <br />
          <span className="text-white/95">Pure Sound.</span>
        </h1>
      </motion.div>

      {/* 30% Scroll: "Precision Engineering." */}
      <motion.div
        className="fixed top-1/2 left-4 sm:left-6 md:left-8 lg:left-16 z-50 pointer-events-none px-4 max-w-[90vw] sm:max-w-none"
        style={{ opacity: precisionOpacity, x: precisionX }}
      >
        <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-normal tracking-tight text-white drop-shadow-[0_0_20px_rgba(0,0,0,0.8)] [text-shadow:_0_2px_10px_rgba(0,0,0,0.9)]">
          Precision
          <br />
          Engineering.
        </h2>
      </motion.div>

      {/* 60% Scroll: "Titanium Drivers." */}
      <motion.div
        className="fixed top-1/2 right-4 sm:right-6 md:right-8 lg:right-16 z-50 pointer-events-none text-right px-4 max-w-[90vw] sm:max-w-none"
        style={{ opacity: titaniumOpacity, x: titaniumX }}
      >
        <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-normal tracking-tight text-white drop-shadow-[0_0_20px_rgba(0,0,0,0.8)] [text-shadow:_0_2px_10px_rgba(0,0,0,0.9)]">
          Titanium
          <br />
          Drivers.
        </h2>
      </motion.div>

      {/* 90% Scroll: "Hear Everything." */}
      <motion.div
        className="fixed bottom-20 sm:bottom-24 md:bottom-32 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 w-full max-w-[90vw] sm:max-w-2xl"
        style={{ opacity: ctaOpacity, scale: ctaScale }}
      >
        <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-normal tracking-tight text-white text-center drop-shadow-[0_0_30px_rgba(0,0,0,0.9)] [text-shadow:_0_4px_20px_rgba(0,0,0,1)] mb-8 sm:mb-10 md:mb-12">
          Hear Everything.
        </h2>
        <motion.button
          className="mx-auto block px-8 sm:px-10 md:px-12 py-4 sm:py-5 md:py-6 border-2 border-white text-white bg-white/10 backdrop-blur-md hover:bg-white/20 hover:border-white hover:scale-105 active:bg-white/30 active:scale-100 transition-all text-lg sm:text-xl md:text-2xl tracking-wider touch-manipulation font-medium shadow-[0_0_30px_rgba(255,255,255,0.3)] rounded-sm"
          style={{ opacity: ctaOpacity }}
        >
          Experience Zenith X
        </motion.button>
      </motion.div>
    </div>
  )
}

