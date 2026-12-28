import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { QUOTE_CATEGORIES, QUOTES } from '../data/quotesData'

const PHASES = [
  { id: 'bud', label: 'Bud', dot: '#e85a90' },
  { id: 'stem', label: 'Stem', dot: '#48b878' },
  { id: 'bloom', label: 'Bloom', dot: '#f598ba' },
  { id: 'quote', label: 'Quote', dot: '#f5d2dc' },
]

const THEME_SWATCHES = [
  { id: 'rose', label: 'Rose', color: '#bf1f5c' },
  { id: 'crimson', label: 'Crimson', color: '#a50e2b' },
  { id: 'blush', label: 'Blush', color: '#e89ab4' },
  { id: 'gold', label: 'Gold', color: '#dfa442' },
]

function phaseFor(time) {
  if (time < 7.2) return 'bud'
  if (time < 16.0) return 'stem'
  if (time < 32.0) return 'bloom'
  return 'quote'
}

const OverlayHUD = forwardRef(function OverlayHUD(
  {
    entries,
    totalCount,
    languageCount,
    theme,
    autoLoop,
    soundOn,
    dedication,
    hoverPhrase,
    focusTarget,
    onReplay,
    onToggleSound,
    onToggleLoop,
    onSelectTheme,
    onApplyDedication,
    onFocusLanguage,
    onNextSpot,
    onClearFocus,
  },
  ref
) {
  const [phase, setPhase] = useState('bud')
  const [done, setDone] = useState(false)
  const [panel, setPanel] = useState(null)
  const [query, setQuery] = useState('')
  const [draftTo, setDraftTo] = useState(dedication.to)
  const [draftQuote, setDraftQuote] = useState(dedication.quote)
  const [quoteCat, setQuoteCat] = useState('all')
  const [copied, setCopied] = useState(false)
  const countRef = useRef(null)
  const barRef = useRef(null)
  const lastPhase = useRef('bud')
  const lastDone = useRef(false)

  useEffect(() => {
    setDraftTo(dedication.to)
    setDraftQuote(dedication.quote)
  }, [dedication])

  useImperativeHandle(ref, () => ({
    update({ time, progress, assemble, done: isDone }) {
      if (countRef.current) {
        const current = Math.round(totalCount * Math.min(1, Math.max(0, assemble)))
        countRef.current.textContent = current.toLocaleString('en-US')
      }
      if (barRef.current) {
        barRef.current.style.width = `${Math.min(100, Math.max(0, progress * 100)).toFixed(2)}%`
      }
      const nextPhase = phaseFor(time)
      if (nextPhase !== lastPhase.current) {
        lastPhase.current = nextPhase
        setPhase(nextPhase)
      }
      if (isDone !== lastDone.current) {
        lastDone.current = isDone
        setDone(isDone)
      }
    },
  }), [totalCount])

  const filteredLanguages = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return entries
    return entries.filter((e) => e.lang.toLowerCase().includes(q) || e.text.toLowerCase().includes(q))
  }, [entries, query])

  const categoryQuotes = useMemo(
    () => (quoteCat === 'all' ? QUOTES : QUOTES.filter((q) => q.category === quoteCat)),
    [quoteCat]
  )
  const quoteIdx = categoryQuotes.findIndex((q) => q.text === draftQuote)

  const pickQuoteAt = (nextIdx) => {
    if (!categoryQuotes.length) return
    const wrapped = ((nextIdx % categoryQuotes.length) + categoryQuotes.length) % categoryQuotes.length
    const nextText = categoryQuotes[wrapped].text
    setDraftQuote(nextText)
    onApplyDedication({ to: draftTo, quote: nextText })
  }

  const pickRandomQuote = () => {
    if (categoryQuotes.length <= 1) return pickQuoteAt(0)
    let r = Math.floor(Math.random() * categoryQuotes.length)
    if (r === quoteIdx) r = (r + 1) % categoryQuotes.length
    pickQuoteAt(r)
  }

  const showQuote = phase === 'quote'
  const quoteLines = dedication.quote.split(/\r?\n|\|/).filter(Boolean)

  const handleSaveDedication = (e) => {
    e.preventDefault()
    onApplyDedication({ to: draftTo, quote: draftQuote })
    setPanel(null)
  }

  const handleCopyLink = async () => {
    onApplyDedication({ to: draftTo, quote: draftQuote })
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {}
  }

  const trackPointer = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
  }

  return (
    <div className="hud-layer" data-theme={theme}>
      <div className="hud-header">
        <div className="hud-stats">
          <div className="hud-metric">
            <span className="hud-label">sentences</span>
            <div className="hud-value-row">
              <span ref={countRef} className="hud-value">0</span>
              <span className="hud-total"> / {totalCount.toLocaleString('en-US')}</span>
            </div>
          </div>
          <div className="hud-metric">
            <span className="hud-label">languages</span>
            <div className="hud-value-row">
              <span className="hud-value">{languageCount}</span>
              <span className="hud-total"> / {languageCount}</span>
            </div>
          </div>
        </div>

        <div className="hud-phases">
          <div className="hud-progress-track">
            <div ref={barRef} className="hud-progress-fill" />
          </div>
          <div className="hud-phase-list">
            {PHASES.map((p) => (
              <span key={p.id} className={`hud-phase ${phase === p.id ? 'active' : ''}`}>
                <i className="hud-dot" style={{ background: p.dot }} />
                {p.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {hoverPhrase && (
        <div
          className="hud-tooltip"
          style={{
            left: `${Math.min(window.innerWidth - 220, Math.max(16, hoverPhrase.x + 14))}px`,
            top: `${Math.min(window.innerHeight - 90, Math.max(16, hoverPhrase.y - 48))}px`,
          }}
        >
          <span className="hud-tooltip-lang">{hoverPhrase.lang}</span>
          <span className="hud-tooltip-text">{hoverPhrase.text}</span>
        </div>
      )}

      {focusTarget && (
        <div className="hud-focus-pill">
          <div className="hud-focus-meta">
            <span className="hud-tooltip-lang">{focusTarget.lang}</span>
            <span className="hud-focus-phrase">{focusTarget.text}</span>
          </div>
          <div className="hud-focus-actions">
            <button type="button" className="hud-pill" onPointerMove={trackPointer} onClick={onNextSpot} title="Next sentence">
              Next Spot →
            </button>
            <button type="button" className="hud-pill" onPointerMove={trackPointer} onClick={onClearFocus} title="Close">
              Clear
            </button>
          </div>
        </div>
      )}

      {panel === 'languages' && (
        <div className="hud-modal hud-lang-modal">
          <div className="hud-modal-head">
            <span>Jump to Language</span>
            <button type="button" className="hud-modal-close" onClick={() => setPanel(null)} aria-label="Close">×</button>
          </div>
          <input
            type="text"
            className="hud-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search language or phrase..."
            autoFocus
          />
          <div className="hud-lang-list">
            {filteredLanguages.map((item) => (
              <button
                key={item.id}
                type="button"
                className="hud-lang-item"
                onClick={() => {
                  onFocusLanguage(item)
                  setPanel(null)
                }}
              >
                <span className="hud-lang-name">{item.lang}</span>
                <span className="hud-lang-text">{item.text}</span>
              </button>
            ))}
            {filteredLanguages.length === 0 && (
              <div className="hud-lang-empty">No matching language</div>
            )}
          </div>
        </div>
      )}

      {panel === 'dedicate' && (
        <form className="hud-modal hud-dedicate-modal" onSubmit={handleSaveDedication}>
          <div className="hud-modal-head">
            <span>Personalize & Share</span>
            <button type="button" className="hud-modal-close" onClick={() => setPanel(null)} aria-label="Close">×</button>
          </div>
          <div className="hud-field">
            <span>Flower Theme</span>
            <div className="hud-swatches">
              {THEME_SWATCHES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`hud-swatch ${theme === s.id ? 'active' : ''}`}
                  onClick={() => onSelectTheme(s.id)}
                  title={s.label}
                >
                  <i style={{ background: s.color }} />
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>
          <label className="hud-field">
            <span>For (optional)</span>
            <input
              type="text"
              value={draftTo}
              onChange={(e) => setDraftTo(e.target.value)}
              placeholder="e.g. Love"
              maxLength={48}
            />
          </label>
          <div className="hud-field">
            <div className="hud-quote-bar">
              <span>Quote Ideas ({quoteIdx >= 0 ? `${quoteIdx + 1}/${categoryQuotes.length}` : categoryQuotes.length})</span>
              <div className="hud-quote-nav">
                <button type="button" className="hud-mini-btn" onClick={() => pickQuoteAt((quoteIdx < 0 ? 0 : quoteIdx) - 1)} title="Previous quote">
                  ← Prev
                </button>
                <button type="button" className="hud-mini-btn" onClick={() => pickQuoteAt(quoteIdx + 1)} title="Next quote">
                  Next →
                </button>
                <button type="button" className="hud-mini-btn" onClick={pickRandomQuote} title="Random quote">
                  Shuffle
                </button>
              </div>
            </div>
            <div className="hud-cat-pills">
              {QUOTE_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`hud-cat-pill ${quoteCat === c.id ? 'active' : ''}`}
                  onClick={() => {
                    setQuoteCat(c.id)
                    const list = c.id === 'all' ? QUOTES : QUOTES.filter((q) => q.category === c.id)
                    if (list.length && !list.some((q) => q.text === draftQuote)) {
                      setDraftQuote(list[0].text)
                      onApplyDedication({ to: draftTo, quote: list[0].text })
                    }
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          <label className="hud-field">
            <span>Closing quote (editable)</span>
            <textarea
              rows={3}
              value={draftQuote}
              onChange={(e) => setDraftQuote(e.target.value)}
              maxLength={180}
            />
          </label>
          <div className="hud-modal-actions">
            <button type="button" className="hud-pill" onPointerMove={trackPointer} onClick={handleCopyLink}>
              {copied ? 'Link Copied!' : 'Copy Share Link'}
            </button>
            <button type="submit" className="hud-pill hud-pill-primary" onPointerMove={trackPointer}>Apply</button>
          </div>
        </form>
      )}

      <div className="hud-bottom">
        <div className={`hud-quote ${showQuote && !focusTarget ? 'visible' : ''}`}>
          {dedication.to && <p className="hud-dedicate-to">For {dedication.to},</p>}
          {quoteLines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>

        <div className="hud-footer">
          <div className="hud-controls">
            <button
              type="button"
              className={`hud-pill ${panel === 'languages' ? 'active' : ''}`}
              onPointerMove={trackPointer}
              onClick={() => setPanel((p) => (p === 'languages' ? null : 'languages'))}
            >
              <svg className="hud-btn-icon hud-icon-globe" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <circle cx="8" cy="8" r="6" />
                <ellipse cx="8" cy="8" rx="2.7" ry="6" />
                <line x1="2.3" y1="8" x2="13.7" y2="8" />
              </svg>
              <span>Languages</span>
            </button>
            <button
              type="button"
              className={`hud-pill ${soundOn ? 'active' : ''}`}
              onPointerMove={trackPointer}
              onClick={onToggleSound}
            >
              <span className={`hud-eq ${soundOn ? 'on' : ''}`} aria-hidden="true">
                <i /><i /><i />
              </span>
              <span>{soundOn ? 'Sound: On' : 'Sound: Off'}</span>
            </button>
            <button
              type="button"
              className={`hud-pill ${autoLoop ? 'active' : ''}`}
              onPointerMove={trackPointer}
              onClick={onToggleLoop}
            >
              <svg className={`hud-btn-icon hud-icon-loop ${autoLoop ? 'on' : ''}`} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12.5 5.5A5 5 0 0 0 3.7 4.7" />
                <polyline points="12.5 2.5 12.5 5.5 9.5 5.5" />
                <path d="M3.5 10.5A5 5 0 0 0 12.3 11.3" />
                <polyline points="3.5 13.5 3.5 10.5 6.5 10.5" />
              </svg>
              <span>{autoLoop ? 'Loop: On' : 'Loop: Off'}</span>
            </button>
            <button
              type="button"
              className={`hud-pill ${panel === 'dedicate' ? 'active' : ''}`}
              onPointerMove={trackPointer}
              onClick={() => setPanel((p) => (p === 'dedicate' ? null : 'dedicate'))}
            >
              <svg className="hud-btn-icon hud-icon-heart" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M8 13.7s-4.8-3.1-5.8-6.2C1.5 5.3 2.9 3.2 5 3.2c1.2 0 2.3.7 3 1.7.7-1 1.8-1.7 3-1.7 2.1 0 3.5 2.1 2.8 4.3-1 3.1-5.8 6.2-5.8 6.2z" />
              </svg>
              <span>Dedicate</span>
            </button>
            <button
              type="button"
              className={`hud-pill hud-replay ${done ? 'ready' : ''}`}
              onPointerMove={trackPointer}
              onClick={onReplay}
              title="Replay growth (R)"
            >
              <svg className="hud-btn-icon hud-icon-replay" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3.2 6.5A5.2 5.2 0 1 1 4 11.3" />
                <polyline points="2.5 3.5 2.9 6.8 6.2 6.4" />
              </svg>
              <span>Replay (R)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
})

export default OverlayHUD
