import { FiAward } from 'react-icons/fi'
import { useState } from 'react'
import { chislo, type Tablica } from './rekordy'

export function Tablo({ dannye, nedostupno }: { dannye: Tablica | null; nedostupno: boolean }) {
  const [vse, setVse] = useState(false)
  const pyaterka = dannye?.[vse ? 'best' : 'recent'] ?? []
  return (
    <section className="reys-tablo" aria-labelledby="reys-luchshie">
      <div>
        <h4 id="reys-luchshie">
          <FiAward aria-hidden />
          Лучшие в доставке
        </h4>
        <div className="reys-tabs" role="group" aria-label="Рекорды игроков">
          <button type="button" aria-pressed={!vse} onClick={() => setVse(false)}>
            Последние 5
          </button>
          <button type="button" aria-pressed={vse} onClick={() => setVse(true)}>
            За всё время
          </button>
        </div>
      </div>
      <ol>
        {Array.from({ length: 5 }, (_, i) => {
          const r = pyaterka[i]
          return (
            <li key={i}>
              <span>{vse ? i + 1 : String(i + 1).padStart(2, '0')}</span>
              {r ? (
                <>
                  <b>{r.name}</b>
                  <small>
                    {chislo(r.score)} очк. · {chislo(r.km)} км
                  </small>
                </>
              ) : (
                <em>{nedostupno ? '—' : 'Место свободно'}</em>
              )}
            </li>
          )
        })}
      </ol>
      <p>
        {nedostupno
          ? 'Не удалось обновить рекорды. Повторим автоматически.'
          : vse
            ? 'Пять лучших результатов за всё время.'
            : 'Пять последних личных рекордов. У каждого игрового имени одно место.'}
      </p>
    </section>
  )
}
