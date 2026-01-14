# Zenith X - Scrollytelling Landing Page

A high-end scroll-linked animation landing page built with Next.js 14, Framer Motion, and HTML5 Canvas.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Add your image sequence:
   - Create a `public/frames/` directory
   - Add your 192 frame images (0-191) with naming: `frame_000_delay-0.04s.webp`, `frame_001_delay-0.04s.webp`, etc.
   - The component expects frames from `frame_000` to `frame_191`

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Features

- **Scroll-linked animation**: Smoothly transitions through 192 frames as you scroll
- **Text overlays**: Dynamic text that fades in/out at specific scroll percentages
- **Canvas rendering**: High-performance image sequence playback
- **Responsive design**: Works on desktop and mobile
- **Loading state**: Shows progress while images preload

## Image Sequence

The component expects images in `public/frames/` with the naming pattern:
- `frame_000_delay-0.04s.webp`
- `frame_001_delay-0.04s.webp`
- ...
- `frame_191_delay-0.04s.webp`

You can adjust `TOTAL_FRAMES` in `components/HeadphoneScroll.tsx` if you have a different number of frames.

# Zenith-Songs
