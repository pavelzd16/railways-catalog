import './model-watermark.css'

export function ModelWatermark({ src = '/logo-prorels.svg' }: { src?: string }) {
  return <img className="model-watermark" src={src} width="368" height="82"
    alt="Водяной знак #ПроРельс" aria-hidden="true" draggable={false} />
}
