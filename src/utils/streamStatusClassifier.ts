// src/utils/streamStatusClassifier.ts

export type StreamStatusState = 'song' | 'ad_talk' | 'unclear';

const AD_TALK_KEYWORDS = [
  'ad',
  'advert',
  'commercial',
  'sponsor',
  'promo',
  'promotion',
  'news',
  'rj',
  'talk',
  'jingle',
  'station id',
  'announcement',
  'podcast',
  'interview',
  'weather',
  'traffic',
  'commercial break',
  'talk show',
  'broadcast',
  'station break'
];

const GENERIC_TITLES = [
  'live',
  'radio',
  'broadcast',
  'stream',
  'online',
  'music',
  'station',
  'default',
  'tuning icy metadata'
];

export function classifyStreamStatus(rawTitle?: string | null, stationName?: string | null): StreamStatusState {
  if (!rawTitle || typeof rawTitle !== 'string') {
    return 'unclear';
  }

  const trimmedTitle = rawTitle.trim();
  if (!trimmedTitle) {
    return 'unclear';
  }

  const lowerTitle = trimmedTitle.toLowerCase();
  const lowerStation = (stationName || '').trim().toLowerCase();

  // If title is identical to station name or generic placeholder
  if (lowerStation && lowerTitle === lowerStation) {
    return 'unclear';
  }

  if (GENERIC_TITLES.some(g => lowerTitle === g || lowerTitle.includes(g))) {
    // Check if it's purely a generic title without track structure
    if (!lowerTitle.includes('-') && !lowerTitle.includes('–') && !lowerTitle.includes('—') && !lowerTitle.includes(' by ')) {
      return 'unclear';
    }
  }

  // Check for Ad / Talk / News signals
  const hasAdTalkSignal = AD_TALK_KEYWORDS.some(keyword => {
    const regex = new RegExp(`\\b${keyword}\\b`, 'i');
    return regex.test(lowerTitle) || lowerTitle.includes(keyword);
  });

  if (hasAdTalkSignal) {
    return 'ad_talk';
  }

  // Check for clear song/track pattern (e.g. Artist - Title)
  const hasSeparator = lowerTitle.includes('-') || lowerTitle.includes('–') || lowerTitle.includes('—') || lowerTitle.includes(' by ');

  if (hasSeparator) {
    // Split by separator to ensure both sides have content
    let parts: string[] = [];
    if (lowerTitle.includes(' by ')) {
      parts = lowerTitle.split(' by ');
    } else if (lowerTitle.includes('–')) {
      parts = lowerTitle.split('–');
    } else if (lowerTitle.includes('—')) {
      parts = lowerTitle.split('—');
    } else {
      parts = lowerTitle.split('-');
    }

    if (parts.length >= 2) {
      const left = parts[0].trim();
      const right = parts[1].trim();
      if (left.length > 1 && right.length > 1 && left !== lowerStation && right !== lowerStation) {
        return 'song';
      }
    }
  }

  // Without explicit separator or strong song pattern, default strictly to unclear (no guessing)
  return 'unclear';
}

export function filterStationsBySongState(
  stations: any[],
  songsPlayingOnly: boolean,
  includeUnclear: boolean = false
): any[] {
  if (!songsPlayingOnly) {
    return stations;
  }

  return stations.filter(station => {
    // Determine current metadata title for station from NowPlaying or station object
    const currentTitle = station.currentSong || station.nowPlaying || station.title || station.song || '';
    const status = classifyStreamStatus(currentTitle, station.name);

    if (status === 'song') {
      return true;
    }
    if (includeUnclear && status === 'unclear') {
      return true;
    }
    return false;
  });
}
