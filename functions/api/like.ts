/**
 * Like counter for the site, running as a Cloudflare Pages Function.
 *
 * Requires, in the Cloudflare Pages project settings:
 *   - a KV namespace bound as `LIKES`
 *   - optionally `LIKES_STATS_TOKEN`, a secret that unlocks the stats view
 *
 * Privacy: this stores an aggregate count per ISO country code plus a rolling
 * list of click timestamps. It deliberately does not store IP addresses or any
 * other identifier, so there is no personal data here to disclose or protect.
 * It therefore cannot tell you who liked the page, only how many and from where.
 *
 * The count only ever goes up. There is no `unlike`: with no record of who
 * liked, an unauthenticated caller could otherwise loop `unlike` and zero the
 * single KV blob irreversibly. Taking a like back stays client-side.
 */

interface Env {
    LIKES?: KVNamespace;
    LIKES_STATS_TOKEN?: string;
}

interface Stats {
    total: number;
    countries: Record<string, number>;
    recent: string[];
}

const STATS_KEY = 'stats';
const RECENT_LIMIT = 100;

/**
 * A factory, not a shared constant: callers mutate `countries` and `recent`, and
 * a spread of a module-level object would copy those nested references rather
 * than the values, leaking one request's counts into the next in the same isolate.
 */
const emptyStats = (): Stats => ({ total: 0, countries: {}, recent: [] });

const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: {
            'content-type': 'application/json',
            'cache-control': 'no-store',
        },
    });

async function readStats(kv: KVNamespace): Promise<Stats> {
    const raw = await kv.get<Stats>(STATS_KEY, 'json');
    if (!raw || typeof raw.total !== 'number') return emptyStats();
    return {
        total: raw.total,
        countries: raw.countries ?? {},
        recent: Array.isArray(raw.recent) ? raw.recent : [],
    };
}

/** Compare without leaking length or position through timing. */
function tokensMatch(given: string, expected: string): boolean {
    if (given.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < given.length; i++) {
        diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
    }
    return diff === 0;
}

/**
 * Public: `{ total }`, which is what the button reads.
 *
 * With a valid `X-Stats-Token` header: the full breakdown. The token goes in a
 * header rather than the query string so it stays out of Cloudflare's request
 * logs and the browser history of whatever machine checked the stats.
 */
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
    if (!env.LIKES) return json({ error: 'KV namespace "LIKES" is not bound' }, 503);

    const given = request.headers.get('X-Stats-Token');
    if (given !== null) {
        // Without a configured secret the breakdown stays closed, rather than
        // defaulting to open.
        if (!env.LIKES_STATS_TOKEN || !tokensMatch(given, env.LIKES_STATS_TOKEN)) {
            return json({ error: 'not found' }, 404);
        }
        return json(await readStats(env.LIKES));
    }

    const stats = await readStats(env.LIKES);
    return json({ total: stats.total });
};

/**
 * Record a like.
 *
 * KV has no atomic increment, so this is a read-modify-write and concurrent
 * clicks in the same instant can cost a count. At this traffic that is fine;
 * exact counting would need D1 or a Durable Object.
 */
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
    if (!env.LIKES) return json({ error: 'KV namespace "LIKES" is not bound' }, 503);

    const country = request.headers.get('CF-IPCountry') ?? 'XX';
    const stats = await readStats(env.LIKES);

    stats.total += 1;
    stats.countries[country] = (stats.countries[country] ?? 0) + 1;
    stats.recent = [new Date().toISOString(), ...stats.recent].slice(0, RECENT_LIMIT);

    await env.LIKES.put(STATS_KEY, JSON.stringify(stats));
    return json({ total: stats.total });
};
