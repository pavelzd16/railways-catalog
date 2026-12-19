import { useState } from 'react'
import { FiFlag, FiPlay } from 'react-icons/fi'
import { nachat, type Reys } from './rekordy'

export function Vhod({ onStart }: { onStart: (data: Reys) => void }) {
  const [zhdem, setZhdem] = useState(false)
  const [offline, setOffline] = useState(false)

  async function start() {
    setZhdem(true)
    setOffline(false)
    try {
      const data = await nachat()
      if (!Number.isInteger(data.seed) || !data.id) throw new Error()
      onStart(data)
    } catch {
      setZhdem(false)
      setOffline(true)
    }
  }

  return (
    <div className="reys-start">
      <span className="reys-tag">
        <FiFlag /> Игра ПроРельс
      </span>
      <h3>
        РЕЙС <i>1500</i>
      </h3>
      <p>Проезжайте по 1 500 км в сутки. Берите кофе по понедельникам и следите за обгонами.</p>
      <button type="button" className="reys-glavnaya" disabled={zhdem} onClick={start}>
        <FiPlay />
        {zhdem ? 'Начинаем…' : 'В путь!'}
      </button>
      {offline && (
        <div role="alert">
          Сервер рекордов недоступен. Повторите попытку или начните тренировку.
          <button type="button" onClick={() => onStart({ id: '', seed: Math.floor(Math.random() * 4294967296) })}>
            Играть без записи результата
          </button>
        </div>
      )}
    </div>
  )
}
