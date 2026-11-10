import type { MouseEvent } from 'react'

// Names the tapped item's blood-type tile so it morphs into the big circle on the request page
// (see `[data-tile-active]` in index.css). Only the tapped tile gets the name, because a
// view-transition-name must be unique on the page and one request can appear in several places.
// Use it as `onClick={markTile}` on the link; the tile is the first `[data-tile]` inside the link,
// or inside the nearest `[data-row]` when the link is only a button in a row.
export function markTile(e: MouseEvent<HTMLElement>) {
  const scope = e.currentTarget.closest('[data-row]') ?? e.currentTarget
  scope.querySelector('[data-tile]')?.setAttribute('data-tile-active', '')
}
