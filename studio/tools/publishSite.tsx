/**
 * « Mise en ligne » — the button that puts the site online, and what became of
 * it.
 *
 * Pressing it does not call GitHub: that would take a password, and a Studio is
 * a page anybody can download. It writes the time into one small document, and
 * the webhook set up by `../scripts/connect-publishing.mjs` — which holds the
 * password on Sanity's side — starts the publishing. « Publier » on any fiche
 * goes through the same webhook, so the button is for the times an editor wants
 * to be sure, or a publishing failed.
 *
 * What it shows is read from GitHub's public API, which needs no account
 * because the repository is public.
 */
import { EarthGlobeIcon } from '@sanity/icons/EarthGlobe';
import { Button, Card, Container, Flex, Heading, Spinner, Stack, Text } from '@sanity/ui';
import { useCallback, useEffect, useState } from 'react';
import { type Tool, useClient } from 'sanity';
import { SITE_URL } from '../actions/openVisuals';
import { CONTENT_TYPES, type Moments, type ReleaseState, releaseState } from './release';

/** The document the button writes. The dataset is public: it holds a time, no name. */
const REQUEST = { _id: 'mise-en-ligne', _type: 'siteRelease' };

const RUNS =
  'https://api.github.com/repos/AlexikM/ugab-suisse/actions/workflows/deploy.yml/runs?event=workflow_dispatch&per_page=1';

const MOMENTS = `{
  "changedAt": *[_type in ${JSON.stringify(CONTENT_TYPES)}] | order(_updatedAt desc)[0]._updatedAt,
  "requestedAt": *[_id == "${REQUEST._id}"][0].requestedAt
}`;

/** GitHub answers sixty anonymous questions an hour: often only while it matters. */
const WATCHING = 15 * 1000;
const RESTING = 5 * 60 * 1000;

const hour = new Intl.DateTimeFormat('fr-CH', { dateStyle: 'long', timeStyle: 'short' });

const WORDS: Record<ReleaseState['name'], { tone: Tone; title: string; detail: string }> = {
  unknown: {
    tone: 'default',
    title: 'État inconnu pour le moment',
    detail:
      'Cette page n’arrive pas à savoir où en est le site. Vous pouvez quand même utiliser le bouton.',
  },
  starting: {
    tone: 'primary',
    title: 'La mise en ligne démarre…',
    detail: 'Vous pouvez quitter cette page.',
  },
  running: {
    tone: 'primary',
    title: 'Mise en ligne en cours…',
    detail: 'Comptez environ trois minutes. Vous pouvez quitter cette page.',
  },
  stalled: {
    tone: 'critical',
    title: "La mise en ligne n'a pas démarré",
    detail: 'Rien n’est perdu : vos textes sont enregistrés. Prévenez le webmaster.',
  },
  failed: {
    tone: 'critical',
    title: 'La dernière mise en ligne a échoué',
    detail:
      'Le site est resté tel qu’il était et vos textes sont enregistrés. Réessayez une fois ; si cela recommence, prévenez le webmaster.',
  },
  waiting: {
    tone: 'caution',
    title: 'Des modifications ne sont pas encore en ligne',
    detail: 'Appuyez sur « Mettre le site en ligne ».',
  },
  online: {
    tone: 'positive',
    title: 'Le site est à jour',
    detail: 'Tout ce qui est publié ici est en ligne.',
  },
};

type Tone = 'default' | 'primary' | 'positive' | 'caution' | 'critical';

function PublishSite() {
  const client = useClient({ apiVersion: '2025-02-19' });
  const [state, setState] = useState<ReleaseState | null>(null);
  const [refused, setRefused] = useState(false);

  const read = useCallback(async () => {
    const run = fetch(RUNS, { cache: 'no-store' })
      .then((answer) => (answer.ok ? answer.json() : Promise.reject(answer.status)))
      .then((body) => (body.workflow_runs[0] ?? null) as Moments['run'])
      .catch(() => undefined);
    const moments = client
      .withConfig({ useCdn: false, perspective: 'published' })
      .fetch<Pick<Moments, 'changedAt' | 'requestedAt'>>(MOMENTS)
      .catch(() => ({ changedAt: null, requestedAt: null }));
    setState(releaseState({ ...(await moments), run: await run, now: Date.now() }));
  }, [client]);

  const busy = state?.name === 'starting' || state?.name === 'running';

  useEffect(() => {
    void read();
    const timer = setInterval(read, busy ? WATCHING : RESTING);
    return () => clearInterval(timer);
  }, [read, busy]);

  const publish = async () => {
    setRefused(false);
    try {
      await client.createOrReplace({ ...REQUEST, requestedAt: new Date().toISOString() });
      setState({ name: 'starting' });
    } catch {
      setRefused(true);
    }
  };

  const words = state && WORDS[state.name];

  return (
    <Container width={1} padding={5}>
      <Stack gap={5}>
        <Heading as="h1" size={3}>
          Mise en ligne
        </Heading>
        <Text>
          Chaque fois que vous appuyez sur « Publier » dans une fiche, le site se met à jour tout
          seul en quelques minutes. Ce bouton relance la mise en ligne quand vous en avez besoin.
        </Text>

        <Card padding={4} radius={2} border tone={words?.tone ?? 'default'} aria-live="polite">
          <Flex gap={3} align="flex-start">
            {(busy || !state) && <Spinner />}
            <Stack gap={3} flex={1}>
              <Text weight="semibold">{words?.title ?? 'Lecture de l’état du site…'}</Text>
              {words && <Text size={1}>{words.detail}</Text>}
              {state?.name === 'online' && state.since && (
                <Text size={1} muted>
                  Dernière mise en ligne : {hour.format(new Date(state.since))}.
                </Text>
              )}
            </Stack>
          </Flex>
        </Card>

        {refused && (
          <Card padding={4} radius={2} border tone="critical" role="alert">
            <Text size={1}>
              La demande n’a pas pu être enregistrée. Votre accès permet peut-être seulement de
              lire.
            </Text>
          </Card>
        )}

        <Flex gap={3} wrap="wrap">
          <Button
            text="Mettre le site en ligne"
            tone="primary"
            fontSize={2}
            padding={4}
            disabled={busy || !state}
            onClick={publish}
          />
          <Button
            as="a"
            href={SITE_URL}
            target="_blank"
            rel="noopener"
            text="Voir le site"
            mode="ghost"
            fontSize={2}
            padding={4}
          />
        </Flex>
      </Stack>
    </Container>
  );
}

export const publishSite: Tool = {
  name: 'mise-en-ligne',
  title: 'Mise en ligne',
  icon: EarthGlobeIcon,
  component: PublishSite,
};
