import type { NextApiRequest, NextApiResponse } from 'next';

const SPORT_PATHS = {
  nfl: 'football/nfl',
  mlb: 'baseball/mlb',
  nba: 'basketball/nba',
  nhl: 'hockey/nhl',
  college_football: 'football/college-football',
  college_basketball: 'basketball/mens-college-basketball',
  soccer: 'soccer/eng.1',
} as const;

type Sport = keyof typeof SPORT_PATHS;
type SportsData = { scores: unknown[]; news: unknown[]; teams: unknown[] };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SportsData | { error: string }>,
) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const sport = typeof req.query.sport === 'string' ? req.query.sport : '';
  if (!Object.prototype.hasOwnProperty.call(SPORT_PATHS, sport)) {
    return res.status(400).json({ error: 'Unsupported sport.' });
  }

  const sportPath = SPORT_PATHS[sport as Sport];
  const baseUrl = `https://site.api.espn.com/apis/site/v2/sports/${sportPath}`;

  try {
    const sections = ['scoreboard', 'news', 'teams'] as const;
    const responses = await Promise.all(
      sections.map((section) =>
        fetch(`${baseUrl}/${section}`, { signal: AbortSignal.timeout(10000) }),
      ),
    );

    if (responses.some((response) => !response.ok)) {
      return res.status(502).json({ error: 'Sports data is temporarily unavailable.' });
    }

    const [scoreboard, news, teams] = await Promise.all(
      responses.map((response) => response.json()),
    );

    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json({
      scores: scoreboard.events ?? [],
      news: news.articles ?? [],
      teams: teams.sports?.[0]?.leagues?.[0]?.teams?.map(({ team }: { team: unknown }) => team) ?? [],
    });
  } catch {
    return res.status(502).json({ error: 'Sports data is temporarily unavailable.' });
  }
}
