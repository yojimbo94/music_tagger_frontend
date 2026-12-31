import { useCallback, useEffect, useState } from 'react'
import { ExternalLink, Loader2, RefreshCw } from 'lucide-react'
import {
  deleteRecoPlaylist, generateRecommendations, getRunRecommendations, matchRecommendations, publishRunPlaylists,
} from '../api/client'
import { useApp } from '../context/AppContext'

function formatDuration(seconds) {
  if (!seconds) return null
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

const PICKED_FROM = {
  Main: null,
  TrackAppearance: 'compilation',
}

const SERVICES = [
  { key: 'spotify', label: 'Spotify' },
  { key: 'ytmusic', label: 'YouTube' },
]

const MATCH_STYLE = {
  found: 'border-green-200 bg-green-50 text-green-800',
  doubtful: 'border-amber-200 bg-amber-50 text-amber-800',
  not_found: 'border-gray-200 bg-gray-50 text-gray-400',
}

// Résultat de la recherche d'un titre sur un service : trouvé (avec le score de
// confiance), douteux (à vérifier), introuvable, ou pas encore cherché.
function MatchBadge({ label, match, inPlaylist }) {
  if (!match) {
    return <span className="rounded border border-dashed border-gray-200 px-1.5 py-0.5 text-[11px] text-gray-300">{label} …</span>
  }
  const text = match.status === 'not_found'
    ? `${label} : introuvable`
    : `${label} ${match.status === 'doubtful' ? '?' : '✓'} ${match.score} %`
  const found = match.title ? `${match.artists || ''} – ${match.title}${match.kind === 'video' ? ' (vidéo)' : ''}` : null
  const tooltip = match.status === 'not_found'
    ? (found ? `Meilleur résultat, écarté : ${found} (${match.score ?? 0} %)` : 'Aucun résultat')
    : `${match.status === 'doubtful' ? 'À vérifier' : 'Trouvé'} : ${found}${inPlaylist ? ' — dans la playlist du jour' : ''}`
  const className = `rounded border px-1.5 py-0.5 text-[11px] whitespace-nowrap ${
    inPlaylist ? 'border-green-600 bg-green-600 text-white' : MATCH_STYLE[match.status]}`
  return match.url && match.status !== 'not_found' ? (
    <a href={match.url} target="_blank" rel="noopener noreferrer" title={tooltip} className={`${className} hover:underline`}>{text}</a>
  ) : (
    <span title={tooltip} className={className}>{text}</span>
  )
}

function RecommendationRow({ item }) {
  const duration = formatDuration(item.duration_seconds)
  const details = [
    item.release_title,
    item.release_year,
    [item.label_name, item.catno].filter(Boolean).join(' '),
    PICKED_FROM[item.picked_from],
  ].filter(Boolean).join(' · ')
  return (
    <div className="flex items-center gap-3 py-2">
      {item.image ? (
        <img src={item.image} alt="" loading="lazy" className="h-10 w-10 flex-shrink-0 rounded object-cover bg-gray-100" />
      ) : (
        <div className="h-10 w-10 flex-shrink-0 rounded bg-gray-100" />
      )}
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm text-gray-900">
          <span className="font-medium">{item.track_title}</span>
          <span className="text-gray-600"> — {item.artist}</span>
          {duration && <span className="text-gray-400"> ({duration})</span>}
        </div>
        <div className="truncate text-xs text-gray-500" title={details}>{details}</div>
        <div className="mt-1 flex flex-wrap gap-1">
          {SERVICES.map((s) => (
            <MatchBadge key={s.key} label={s.label} match={item.matches?.[s.key]} inPlaylist={item.in_playlists?.includes(s.key)} />
          ))}
        </div>
      </div>
      {item.discogs_url && (
        <a
          href={item.discogs_url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-shrink-0 text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1"
          title="Voir le disque sur Discogs"
        >
          Discogs <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  )
}

function Group({ title, items }) {
  if (items.length === 0) return null
  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-wide text-gray-500">{title} · {items.length}</div>
      <div className="divide-y divide-gray-100">
        {items.map((item, i) => <RecommendationRow key={`${item.discogs_release_id}-${i}`} item={item} />)}
      </div>
    </div>
  )
}

function SeedCard({ seed, isAdmin, busy, onGenerate, onMatch }) {
  const recs = seed.recommendations
  const artistItems = recs?.items?.filter((i) => i.origin === 'artist') || []
  const labelItems = recs?.items?.filter((i) => i.origin === 'label') || []

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        {seed.discogs_image && (
          <img src={seed.discogs_image} alt="" className="h-12 w-12 flex-shrink-0 rounded object-cover bg-gray-100" />
        )}
        <div className="min-w-0 flex-1">
          <div className="text-xs text-gray-500">À partir de</div>
          <div className="truncate font-medium text-gray-900">
            {seed.source_title} <span className="font-normal text-gray-600">— {seed.source_artist}</span>
          </div>
          <div className="truncate text-xs text-gray-500">
            {[seed.discogs_album, seed.discogs_label].filter(Boolean).join(' · ')}
            {seed.discogs_url && (
              <a href={seed.discogs_url} target="_blank" rel="noopener noreferrer" className="ml-2 text-blue-600 hover:text-blue-700">
                Discogs
              </a>
            )}
          </div>
        </div>
        {isAdmin && (
          <div className="flex flex-shrink-0 items-center gap-2">
            {busy ? (
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> {busy === 'match' ? 'Recherche…' : 'Tirage…'}
              </span>
            ) : recs?.status === 'done' ? (
              <>
                <button
                  type="button"
                  onClick={() => onGenerate(seed.release_id, 'random')}
                  className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"
                  title="Nouveau tirage au hasard"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Retirer au sort
                </button>
                <button
                  type="button"
                  onClick={() => onGenerate(seed.release_id, 'popular')}
                  className="text-xs text-gray-500 hover:text-gray-700"
                  title="Titres du label pris parmi les disques les plus recherchés"
                >
                  Label : les plus populaires
                </button>
                <button
                  type="button"
                  onClick={() => onMatch(seed.release_id)}
                  className="text-xs text-gray-500 hover:text-gray-700"
                  title="Chercher à nouveau ces titres sur Spotify et YouTube Music"
                >
                  Relancer la recherche
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onGenerate(seed.release_id, 'random')}
                className="rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
              >
                Générer
              </button>
            )}
          </div>
        )}
      </div>

      <div className="mt-3 space-y-3">
        {!recs && <p className="text-sm text-gray-400">Recommandations pas encore générées.</p>}
        {recs?.status === 'failed' && (
          <p className="text-sm text-red-600">
            Échec de la génération ({recs.attempts} tentative{recs.attempts > 1 ? 's' : ''}) : {recs.error}
          </p>
        )}
        {recs?.status === 'done' && (
          <>
            <Group title={`Même artiste${recs.artist_name ? ` — ${recs.artist_name}` : ''}`} items={artistItems} />
            <Group title={`Même label${recs.label_name ? ` — ${recs.label_name}` : ''}`} items={labelItems} />
            {recs.items.length === 0 && <p className="text-sm text-gray-400">Discogs n'a rien donné d'autre pour ce titre.</p>}
            {recs.strategy === 'popular' && (
              <p className="text-xs text-gray-400">Label : disques les plus recherchés sur Discogs.</p>
            )}
          </>
        )}
      </div>
    </div>
  )
}

const MODES = [
  { value: 'mix', label: 'Mix', title: 'Chaque titre sur le service du titre qui l’a inspiré, sinon sur l’autre' },
  { value: 'spotify', label: 'Tout sur Spotify', title: 'Seulement les titres trouvés sur Spotify' },
  { value: 'ytmusic', label: 'Tout sur YouTube Music', title: 'Seulement les titres trouvés sur YouTube Music' },
]

const SERVICE_LABEL = { spotify: 'Spotify', ytmusic: 'YouTube Music' }

function formatDay(iso) {
  return iso ? new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''
}

// Playlists du jour publiées pour ce passage : celles en place (avec lien et
// suppression), puis l'historique (remplacées par une nuit plus récente, ou
// supprimées). L'admin peut (re)créer selon la répartition choisie.
function PlaylistsPanel({ playlists, isAdmin, canPublish, onPublish, onDelete, working }) {
  const [mode, setMode] = useState('mix')
  const active = playlists.filter((p) => p.status === 'active')
  const ended = playlists.filter((p) => p.status !== 'active')

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm space-y-3">
      <div className="text-sm font-medium text-gray-900">Playlists</div>
      {active.length === 0 ? (
        <p className="text-sm text-gray-500">
          {ended.length > 0 ? 'Plus de playlist en place pour ce passage.' : 'Pas encore de playlist pour ce passage.'}
        </p>
      ) : (
        <div className="space-y-1.5">
          {active.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium text-gray-900">{SERVICE_LABEL[p.service]}</span>
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700 flex items-center gap-1">
                {p.name} <ExternalLink className="h-3 w-3" />
              </a>
              <span className="text-gray-500">{p.track_count} titre{p.track_count > 1 ? 's' : ''}</span>
              {p.mode !== 'mix' && <span className="text-xs text-gray-400">({MODES.find((m) => m.value === p.mode)?.label})</span>}
              {isAdmin && (
                <button
                  type="button"
                  disabled={working}
                  onClick={() => onDelete(p)}
                  className="ml-auto text-xs text-red-600 hover:text-red-700 disabled:opacity-50"
                  title="Vide la playlist sur le service (l’emplacement est libéré)"
                >
                  Supprimer
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {ended.length > 0 && (
        <div className="text-xs text-gray-400 space-y-0.5">
          {ended.map((p) => (
            <div key={p.id}>
              {SERVICE_LABEL[p.service]} · {p.name} · {p.track_count} titre{p.track_count > 1 ? 's' : ''} ·{' '}
              {p.status === 'replaced' ? 'remplacée' : 'supprimée'} le {formatDay(p.ended_at)}
            </div>
          ))}
        </div>
      )}
      {isAdmin && canPublish && (
        <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            disabled={working}
            className="rounded-md border border-gray-300 px-2 py-1 text-sm"
          >
            {MODES.map((m) => <option key={m.value} value={m.value} title={m.title}>{m.label}</option>)}
          </select>
          <button
            type="button"
            disabled={working}
            onClick={() => onPublish(mode)}
            className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1"
          >
            {working && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {active.length > 0 ? 'Recréer la playlist' : 'Créer la playlist'}
          </button>
          <span className="text-xs text-gray-400">
            Seuls les titres trouvés y vont. 5 playlists par service : la plus ancienne cède sa place.
          </span>
        </div>
      )}
    </div>
  )
}

/**
 * « Playlist du jour » d'un passage : les recommandations Discogs de chaque
 * titre trouvé (4 du même artiste, 4 du même label), avec leur provenance.
 */
function RunRecommendations({ runId, isAdmin }) {
  const { addNotification } = useApp()
  const [data, setData] = useState(null) // { seeds, playlists }
  const [busy, setBusy] = useState(() => new Set())
  const [working, setWorking] = useState(false)
  const seeds = data?.seeds ?? null

  const load = useCallback(() => getRunRecommendations(runId), [runId])

  useEffect(() => {
    let cancelled = false
    load()
      .then((d) => { if (!cancelled) setData(d) })
      .catch((err) => addNotification('error', `Erreur: ${err.message}`))
    return () => { cancelled = true }
  }, [load, addNotification])

  const [matching, setMatching] = useState(null)

  const rematch = useCallback(async (releaseId) => {
    setMatching(releaseId)
    try {
      await matchRecommendations(releaseId)
      setData(await load())
    } catch (err) {
      addNotification('error', `Recherche : ${err.message}`)
    } finally {
      setMatching(null)
    }
  }, [load, addNotification])

  const generate = useCallback(async (releaseIds, strategy) => {
    setBusy((b) => new Set([...b, ...releaseIds]))
    // Un titre après l'autre : Discogs limite à une requête par seconde.
    for (const releaseId of releaseIds) {
      try {
        await generateRecommendations(releaseId, strategy)
      } catch (err) {
        addNotification('error', `Recommandations : ${err.message}`)
      }
      try {
        setData(await load())
      } catch {
        // la liste sera rechargée au prochain affichage
      }
      setBusy((b) => {
        const next = new Set(b)
        next.delete(releaseId)
        return next
      })
    }
  }, [load, addNotification])

  if (seeds === null) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
      </div>
    )
  }
  if (seeds.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-6 text-center text-gray-500 shadow-sm">
        Aucun titre trouvé pendant ce passage : pas de playlist du jour.
      </div>
    )
  }

  const publish = async (mode) => {
    setWorking(true)
    try {
      const result = await publishRunPlaylists(runId, mode)
      for (const [service, r] of Object.entries(result)) {
        if (r.status === 'published') addNotification('success', `${SERVICE_LABEL[service]} : ${r.name} (${r.count} titres)`)
        if (r.status === 'error') addNotification('error', `${SERVICE_LABEL[service]} : ${r.error}`)
      }
      setData(await load())
    } catch (err) {
      addNotification('error', `Playlist : ${err.message}`)
    } finally {
      setWorking(false)
    }
  }

  const remove = async (playlist) => {
    if (!window.confirm(`Vider « ${playlist.name} » sur ${SERVICE_LABEL[playlist.service]} ?`)) return
    setWorking(true)
    try {
      await deleteRecoPlaylist(playlist.id)
      setData(await load())
    } catch (err) {
      addNotification('error', `Suppression : ${err.message}`)
    } finally {
      setWorking(false)
    }
  }

  const missing = seeds.filter((s) => s.recommendations?.status !== 'done').map((s) => s.release_id)
  const total = seeds.reduce((n, s) => n + (s.recommendations?.items?.length || 0), 0)
  const items = seeds.flatMap((s) => s.recommendations?.items || [])
  const foundOn = (service) => items.filter((i) => i.matches?.[service]?.status === 'found').length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-gray-600">
          {total} titre{total > 1 ? 's' : ''} recommandé{total > 1 ? 's' : ''} à partir de {seeds.length} titre{seeds.length > 1 ? 's' : ''} trouvé{seeds.length > 1 ? 's' : ''}
          {total > 0 && (
            <span className="text-gray-400">
              {' · '}{SERVICES.map((sv) => `${sv.label} : ${foundOn(sv.key)}/${total}`).join(' · ')}
            </span>
          )}
        </p>
        {isAdmin && missing.length > 0 && (
          <button
            type="button"
            disabled={busy.size > 0}
            onClick={() => generate(missing, 'random')}
            className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {busy.size > 0 ? `Génération… (${busy.size} restant${busy.size > 1 ? 's' : ''})` : `Générer les ${missing.length} manquante${missing.length > 1 ? 's' : ''}`}
          </button>
        )}
      </div>
      <PlaylistsPanel
        playlists={data.playlists}
        isAdmin={isAdmin}
        canPublish={SERVICES.some((sv) => foundOn(sv.key) > 0)}
        onPublish={publish}
        onDelete={remove}
        working={working}
      />
      {seeds.map((seed) => (
        <SeedCard
          key={seed.release_id}
          seed={seed}
          isAdmin={isAdmin}
          busy={matching === seed.release_id ? 'match' : busy.has(seed.release_id)}
          onGenerate={(releaseId, strategy) => generate([releaseId], strategy)}
          onMatch={rematch}
        />
      ))}
    </div>
  )
}

export default RunRecommendations
