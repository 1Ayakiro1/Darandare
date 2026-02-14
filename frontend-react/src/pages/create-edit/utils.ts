/**
 * Shared utilities for CreateArticlePage and EditArticlePage.
 */

import type { Area } from 'react-easy-crop'
import type { Block } from '@blocknote/core'

/** Extracts plain text from BlockNote blocks (incl. nested children and link text). Used for char count/limit. */
export function getPlainTextFromBlocks(blocks: Block[] | null | undefined): string {
  if (!blocks || !Array.isArray(blocks)) return ''
  let text = ''
  for (const block of blocks) {
    if (block.content) {
      if (typeof block.content === 'string') {
        text += block.content
      } else if (Array.isArray(block.content)) {
        text += extractTextFromInlineContent(block.content)
      }
    }
    text += '\n'
    if (block.children && block.children.length > 0) {
      text += getPlainTextFromBlocks(block.children) + '\n'
    }
  }
  return text
}

function extractTextFromInlineContent(content: unknown[]): string {
  let out = ''
  for (const item of content) {
    if (!item || typeof item !== 'object') continue
    const obj = item as Record<string, unknown>
    if (obj.type === 'text' && typeof obj.text === 'string') {
      out += obj.text
    } else if (obj.type === 'link' && Array.isArray(obj.content)) {
      out += extractTextFromInlineContent(obj.content)
    }
  }
  return out
}

const HTML_DETECTION_REGEX = /<\/?[a-z][\s\S]*>/i

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', (error) => reject(error))
    image.setAttribute('crossOrigin', 'anonymous')
    image.src = src
  })
}

export async function createCroppedImageBlob(imageSrc: string, pixelCrop: Area): Promise<Blob> {
  const image = await loadImage(imageSrc)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Failed to create canvas context')
  }

  const scaleX = image.naturalWidth / image.width
  const scaleY = image.naturalHeight / image.height

  canvas.width = pixelCrop.width
  canvas.height = pixelCrop.height

  ctx.drawImage(
    image,
    pixelCrop.x * scaleX,
    pixelCrop.y * scaleY,
    pixelCrop.width * scaleX,
    pixelCrop.height * scaleY,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  )

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('Canvas is empty'))
        }
      },
      'image/jpeg',
      0.92
    )
  })
}

export function normalizeRichText(value: string | null | undefined): string {
  if (!value) return ''
  const trimmed = value.trim()
  if (!trimmed) return ''
  if (HTML_DETECTION_REGEX.test(trimmed)) {
    return trimmed
  }
  const paragraphs = trimmed
    .split(/\n{2,}/)
    .map((paragraph) => {
      const safeParagraph = paragraph.replace(/\n/g, '<br />')
      return `<p>${safeParagraph}</p>`
    })
    .join('')
  return paragraphs || ''
}

export function getPlainTextFromHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?[^>]+(>|$)/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
