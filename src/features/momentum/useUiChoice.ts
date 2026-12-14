import { useState } from 'react'
import { parseUiChoice, UI_CHOICE_KEY, type UiChoice } from './uiRules.ts'

function read(): UiChoice {
  try {
    return parseUiChoice(localStorage.getItem(UI_CHOICE_KEY))
  } catch {
    return 'classic'
  }
}

/** Which look this browser shows, kept between visits. */
export function useUiChoice(): [UiChoice, (next: UiChoice) => void] {
  const [choice, setChoice] = useState<UiChoice>(read)
  function change(next: UiChoice) {
    setChoice(next)
    try {
      localStorage.setItem(UI_CHOICE_KEY, next)
    } catch {
      // Private mode: the choice lasts until the page closes.
    }
  }
  return [choice, change]
}
