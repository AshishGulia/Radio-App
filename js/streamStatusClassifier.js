// js/streamStatusClassifier.js - Strict non-guessing stream status classifier for Radio Mind / Radio Nerve

const StreamStatusClassifier = (() => {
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

  function classifyStreamStatus(rawTitle, stationName) {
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
      let parts = [];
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

    return 'unclear';
  }

  function filterStationsBySongState(stations, songsPlayingOnly, includeUnclear = false) {
    if (!songsPlayingOnly) {
      return stations;
    }

    return stations.filter(station => {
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

  return {
    classifyStreamStatus,
    filterStationsBySongState
  };
})();
