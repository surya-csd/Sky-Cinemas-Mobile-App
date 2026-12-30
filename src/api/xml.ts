import { XMLParser } from 'fast-xml-parser'
import { ApiError } from './errors'

/** A parsed XML element: its child elements by name (one or many), or text. React Native has no DOMParser, so this stands in. */
export type XNode = { [name: string]: XNode | XNode[] | string } | string | undefined

const parser = new XMLParser({ ignoreAttributes: true, parseTagValue: false, trimValues: true, ignoreDeclaration: true, removeNSPrefix: true })

export function parseXml(text: string): XNode {
  try {
    const tree = parser.parse(text) as Record<string, XNode>
    const root = Object.keys(tree)[0]
    if (!root) throw new Error('empty')
    return tree[root]
  } catch {
    throw new ApiError('The cinema service returned an unreadable answer.', null, 'bad_response')
  }
}

export const toArray = <T,>(value: T | T[] | undefined): T[] => (value === undefined ? [] : Array.isArray(value) ? value : [value])

/** Child elements called `name`. */
export function children(parent: XNode, name: string): XNode[] {
  if (typeof parent !== 'object' || parent === null) return []
  return toArray(parent[name])
}

export const first = (parent: XNode, name: string): XNode => children(parent, name)[0]

/** Text of the direct child `name`, or null when absent or empty. */
export function field(parent: XNode, name: string): string | null {
  const node = first(parent, name)
  return typeof node === 'string' && node.trim() !== '' ? node.trim() : null
}

export const text = (node: XNode): string => (typeof node === 'string' ? node.trim() : '')
