import { AlertTriangle, Loader2 } from 'lucide-react'

/**
 * Où en est le titre en cours (cf. `status` de useHiddenPlayer) : chargement,
 * lecture, titre qui ne démarre pas, ou erreur du lecteur. `missing` : le titre
 * n'a même pas pu être envoyé au lecteur (identifiant illisible).
 *
 * Jamais la source (YouTube/Spotify) : ce serait un indice. Toujours rendu, avec
 * une hauteur fixe, pour que rien ne bouge quand l'état change ou disparaît.
 */
function PlaybackStatus({ status, missing = false, hidden = false }) {
  return (
    <p
      className={`mt-2 flex h-5 items-center justify-center gap-1.5 text-xs ${hidden ? 'invisible' : ''}`}
      role="status"
    >
      {!hidden && <Content status={status} missing={missing} />}
    </p>
  )
}

function Content({ status, missing }) {
  if (missing) {
    return <Line tone="error" icon={<AlertTriangle className="h-3.5 w-3.5" />}>Lecture impossible : lien du titre illisible</Line>
  }
  switch (status.state) {
    case 'loading':
      return <Line tone="muted" icon={<Loader2 className="h-3.5 w-3.5 animate-spin" />}>Chargement…</Line>
    case 'playing':
      return <Line tone="ok" icon={<span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />}>En lecture</Line>
    case 'stalled':
      return (
        <Line tone="warn" icon={<AlertTriangle className="h-3.5 w-3.5" />}>
          Toujours rien après 10 s : titre peut-être indisponible dans ce pays
        </Line>
      )
    case 'error':
      return <Line tone="error" icon={<AlertTriangle className="h-3.5 w-3.5" />}>Lecture impossible : {status.message}</Line>
    default:
      return null
  }
}

const TONES = {
  muted: 'text-gray-400',
  ok: 'text-green-700',
  warn: 'text-amber-700',
  error: 'text-red-600',
}

function Line({ tone, icon, children }) {
  return (
    <span className={`flex items-center gap-1.5 ${TONES[tone]}`}>
      {icon}
      <span>{children}</span>
    </span>
  )
}

export default PlaybackStatus
