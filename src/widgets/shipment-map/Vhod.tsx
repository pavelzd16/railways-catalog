import { useRef, useState, type FormEvent } from 'react'
import { FiFlag, FiLock, FiPlay } from 'react-icons/fi'
import { imyaIgroka, RAZGON } from './model/igra.ts'
import { nachat, OshibkaVhoda, type Reys } from './rekordy'

function opisanie(error: OshibkaVhoda) {
  if (error.message === 'PIN_EXISTS') return 'Это имя уже защищено. Введите его PIN или выберите другое имя.'
  if (error.message === 'PIN_WRONG') return `Неверный PIN. Осталось попыток за 24 часа — ${error.remaining} из 10.`
  if (error.message === 'PIN_LOCKED' && error.retryAt) {
    const next = new Date(Math.ceil(error.retryAt / 60000) * 60000)
    const time = next.toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
    return `10 ошибок за 24 часа. Повторите вход ${time} по вашему времени.`
  }
  if (error.message === '429') return 'Слишком много запросов. Попробуйте через минуту.'
  return 'Не удалось начать рейс. Обновите страницу и проверьте имя и PIN.'
}

export function Vhod({ initialName, onStart }: { initialName: string; onStart: (data: Reys) => void }) {
  const [imya, setImya] = useState(initialName)
  const [pin, setPin] = useState('')
  const [pervyy, setPervyy] = useState('')
  const [oshibka, setOshibka] = useState('')
  const [zhdem, setZhdem] = useState(false)
  const [offline, setOffline] = useState(false)
  const pole = useRef<HTMLInputElement>(null)
  const povtor = !!pervyy

  function ochistit() {
    setOshibka('')
    setOffline(false)
  }
  function novyyPin() {
    setPin('')
    requestAnimationFrame(() => pole.current?.focus({ preventScroll: true }))
  }
  async function start(e: FormEvent) {
    e.preventDefault()
    if (zhdem) return
    const name = imyaIgroka(imya)
    ochistit()
    if (!name) {
      setOshibka('От 2 до 16 знаков. Начните с буквы. Можно добавить пробел, дефис или до трёх цифр подряд.')
      return
    }
    if (!/^[0-9]{4}$/.test(pin)) {
      setOshibka('Введите 4 цифры PIN-кода.')
      return
    }
    if (povtor && pin !== pervyy) {
      setOshibka('PIN-коды не совпали. Повторите первый PIN или измените его.')
      novyyPin()
      return
    }
    setImya(name)
    setZhdem(true)
    try {
      const data = await nachat(name, pin, povtor)
      if (!Number.isInteger(data.seed) || !data.id || !data.name) throw new Error()
      onStart(data)
    } catch (error) {
      setZhdem(false)
      novyyPin()
      if (error instanceof OshibkaVhoda && error.message === 'PIN_NEW') {
        setPervyy(pin)
        return
      }
      setPervyy('')
      if (error instanceof OshibkaVhoda) setOshibka(opisanie(error))
      else {
        setOffline(true)
        setOshibka('Сервер рекордов недоступен. Повторите попытку или поиграйте как гость.')
      }
    }
  }

  return (
    <form onSubmit={(e) => void start(e)} className="reys-start" autoComplete="off">
      <span className="reys-tag">
        <FiFlag /> Игра ПроРельс
      </span>
      <h3>
        РЕЙС <i>1500</i>
      </h3>
      <p>
        Проезжайте по 1 500 км в сутки. За {RAZGON} секунд скорость удвоится. Берите кофе по понедельникам и следите
        за обгонами. Каждые 4 минуты ищите выход из пробки. После первой разгоняйтесь до ×8!
      </p>
      <div className="reys-forma">
        <label htmlFor="reys-nick">
          Имя игрока
          <input
            id="reys-nick"
            placeholder="Ваше имя или ник"
            autoComplete="off"
            maxLength={16}
            required
            value={imya}
            disabled={zhdem || povtor}
            onChange={(e) => {
              setImya(e.target.value)
              setPin('')
              ochistit()
            }}
            aria-describedby="reys-public"
          />
        </label>
        <label htmlFor="reys-pin" className="reys-pin">
          <span>
            <FiLock aria-hidden />
            {povtor ? 'Повторите PIN' : 'PIN-код'}
          </span>
          <input
            id="reys-pin"
            className="ym-disable-keys ym-hide-content"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            pattern="[0-9]{4}"
            placeholder="4 цифры"
            maxLength={4}
            required
            value={pin}
            ref={pole}
            disabled={zhdem}
            onChange={(e) => {
              setPin(e.target.value.replace(/[^0-9]/g, ''))
              ochistit()
            }}
            aria-describedby="reys-public"
          />
        </label>
        <button type="submit" className="reys-glavnaya" disabled={zhdem}>
          <FiPlay />
          {zhdem ? 'Проверяем…' : povtor ? 'Закрепить ник' : 'В путь!'}
        </button>
      </div>
      <small id="reys-public" role="status">
        {povtor ? (
          <>
            Повторите PIN, чтобы закрепить за собой имя «{imya}» и его рекорд.{' '}
            <button
              type="button"
              disabled={zhdem}
              onClick={() => {
                setPervyy('')
                ochistit()
                novyyPin()
              }}
            >
              Изменить имя или PIN
            </button>
          </>
        ) : (
          'Для нового имени придумайте PIN из 4 цифр. Имя и рекорд увидят все. Допускается 10 ошибок за 24 часа.'
        )}
      </small>
      {oshibka && (
        <div role="alert">
          {oshibka}
          {offline && (
            <button
              type="button"
              onClick={() => onStart({ name: 'Гость', id: '', seed: Math.floor(Math.random() * 4294967296) })}
            >
              Тренировка без записи
            </button>
          )}
        </div>
      )}
    </form>
  )
}
