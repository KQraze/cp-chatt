import { defineStore } from 'pinia'
import { ref } from 'vue'
import { Canvas, Rect, Point, type TPointerEvent } from 'fabric'
import type { CanvasWithDrag } from './interface'
import { useEventListener } from '@vueuse/core'

export const useCanvasStore = defineStore('canvas', () => {
  let fabricCanvas: CanvasWithDrag | null = null
  let lastPosX = 0
  let lastPosY = 0

  const keysForBinding: Record<KeyboardEvent['code'], { up: () => void, down: () => void }> = {
    Space: {
      up: () => isPanning.value = false,
      down: () => isPanning.value = true,
    }
  }

  const isPanning = ref(false)
  const selectedObjectId = ref<string | null>(null)

  const getCanvas = () => fabricCanvas!

  const drawGrid = (canvas: CanvasWithDrag) => {
    const width = canvas.getWidth()
    const height = canvas.getHeight()
    const vpt = canvas.viewportTransform
    if (!vpt) return

    const zoom = vpt[0]
    const panX = vpt[4]
    const panY = vpt[5]

    const gridSize = 50
    const color = 'rgba(128, 128, 128, 0.2)'
    const ctx = canvas.contextContainer

    if (!ctx) return

    ctx.strokeStyle = color
    ctx.lineWidth = 1

    const scaledGridSize = gridSize * zoom

    const offsetX = panX % scaledGridSize
    const offsetY = panY % scaledGridSize

    for (let x = offsetX; x < width; x += scaledGridSize) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }

    for (let y = offsetY; y < height; y += scaledGridSize) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
  }

  function handleMouseDown(this: CanvasWithDrag, opt: { e: TPointerEvent }) {
    if (isPanning.value) {
      const evt = opt.e as MouseEvent | PointerEvent
      this.isDragging = true
      this.selection = false
      lastPosX = 'clientX' in evt ? evt.clientX : 0
      lastPosY = 'clientY' in evt ? evt.clientY : 0
    }
  }

  function handleMouseMove(this: CanvasWithDrag, opt: { e: TPointerEvent }) {
    if (this.isDragging) {
      const e = opt.e as MouseEvent | PointerEvent
      const vpt = this.viewportTransform!
      vpt[4] += e.clientX - lastPosX
      vpt[5] += e.clientY - lastPosY
      this.requestRenderAll()
      lastPosX = e.clientX
      lastPosY = e.clientY
    }
  }

  function handleMouseUp(this: CanvasWithDrag) {
    this.isDragging = false
    this.selection = true
  }

  function handleMouseWheel(this: Canvas, opt: { e: WheelEvent }) {
    const delta = opt.e.deltaY
    let zoom = this.getZoom()
    zoom *= 0.999 ** delta
    if (zoom > 20) zoom = 20 // Max zoom
    if (zoom < 0.05) zoom = 0.05 // Min zoom

    // Zoom centered on the cursor
    this.zoomToPoint(new Point(opt.e.offsetX, opt.e.offsetY), zoom)

    opt.e.preventDefault()
    opt.e.stopPropagation()
  }

  function handleBeforeRender(this: CanvasWithDrag) {
    this.clearContext(this.contextContainer)
    drawGrid(this)
  }

  const setupEvents = () => {
    const c = getCanvas()
    c.on('mouse:down', handleMouseDown)
    c.on('mouse:move', handleMouseMove)
    c.on('mouse:up', handleMouseUp)
    c.on('mouse:wheel', handleMouseWheel)
    c.on('before:render', handleBeforeRender)
    c.on('selection:created', (e) => {
      const obj = e.selected[0] as unknown as { id?: string }
      selectedObjectId.value = obj?.id ?? null
    })
    c.on('selection:cleared', () => {
      selectedObjectId.value = null
    })
  }

  const bindingKeys = () => {
    useEventListener('keydown', (e) => keysForBinding[e.code].down())
    useEventListener('keyup', (e) =>keysForBinding[e.code].up())
  }

  const initCanvas = (canvas: HTMLCanvasElement) => {
    fabricCanvas = new Canvas(canvas) as CanvasWithDrag

    setupEvents()
    bindingKeys()

    fabricCanvas.add(new Rect({ width: 40, height: 40, fill: 'red', top: 10, left: 10 }))
  }

  const resizeCanvas = () => {
    if (!fabricCanvas) return
    const width = innerWidth
    const height = innerHeight

    const containers = document.querySelectorAll('div[data-fabric="wrapper"]')
    let outerContainer: HTMLElement | null = null
    containers.forEach((container) => {
      if (!container.parentElement?.closest('div[data-fabric="wrapper"]')) {
        outerContainer = container as HTMLElement
      }
    })

    outerContainer!.style.width = `${width}px`
    outerContainer!.style.height = `${height}px`
    const canvases = outerContainer!.querySelectorAll('canvas')
    canvases.forEach((canvas: HTMLCanvasElement) => {
      canvas.width = width
      canvas.height = height
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
    })
    fabricCanvas.setWidth(width)
    fabricCanvas.setHeight(height)
    fabricCanvas.requestRenderAll()
  }

  return {
    initCanvas,
    getCanvas,
    resizeCanvas,
    isPanning,
    selectedObjectId,
  }
})
