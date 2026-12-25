import { useState } from 'react'
import { artTint, ProduceArt } from './ProduceArt'

/** Free Unsplash photos, served from Unsplash's own CDN. Keys match Product.art. */
const photos: Record<string, string> = {
  tomato: '1546094096-0df4bcaaa337', onion: '1565685225009-fc85d9109c80', chilli: '1576763595295-c0371a32af78', brinjal: '1683543122945-513029986574',
  okra: '1425543103986-22abb7d7e8d2', carrot: '1598170845058-32b9d6a5da37', potato: '1518977676601-b53f82aba655', spinach: '1576045057995-568f588f82fb',
  herbs: '1535189487909-a262ad10c165', rice: '1613728913341-8f29b02b8253', groundnut: '1549978113-29eb25c8177f', turmeric: '1666818398897-381dd5eb9139',
  mango: '1553279768-865429fa0078', banana: '1571771894821-ce9b6c11b08e', guava: '1536511132770-e5058c7e8c46', coconut: '1603779046675-2eccbab9b982',
  milk: '1576186726115-4d51596775d1', eggs: '1582722872445-44dc5f7e3c8f', honey: '1587049352851-8d4e89133924',
}
export const scenes = { crate: '1624668430039-0175a0fbf006', basket: '1690934167884-08c184b6c606', field: '1530507629858-e4977d30e9e0', soil: '1492496913980-501348b61469' }

const url = (id: string, w: number, h: number) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=70&w=${w}&h=${h}`

/** A cropped photo that falls back to the drawn version when it cannot load. */
export function Photo({ art, scene, w = 400, h = w, alt = '', eager }: { art?: string; scene?: keyof typeof scenes; w?: number; h?: number; alt?: string; eager?: boolean }) {
  const [failed, setFailed] = useState<string>()
  const id = scene ? scenes[scene] : photos[art ?? '']
  if (!id || failed === id) return <span className="photo drawn" style={{ background: artTint(art ?? 'spinach') }}><ProduceArt name={art ?? 'spinach'} title={alt || undefined} /></span>
  return <img className="photo" src={url(id, w, h)} srcSet={`${url(id, w, h)} 1x, ${url(id, w * 2, h * 2)} 2x`} width={w} height={h} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(id)} />
}
export const Thumb = ({ art }: { art: string }) => <span className="thumb"><Photo art={art} w={56} /></span>
