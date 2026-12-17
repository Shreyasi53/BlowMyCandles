import { useCallback, useEffect, useRef, useState } from 'react';

export const MAX_NAME = 30;
export const MAX_WISH = 150;

export function formatRelativeTime(isoString, nowMs = Date.now()) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.max(0, Math.floor((nowMs - date.getTime()) / 1000));
  if (diffSec < 45) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

const DEVICE_ID_KEY = 'bmc_device_id';
const LIKED_IDS_KEY = 'bmc_liked_wishes';

function getOrCreateDeviceId() {
  if (typeof window === 'undefined') return '';
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return '';
  }
}

function loadLikedIds() {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(LIKED_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveLikedIds(set) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LIKED_IDS_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage quota errors
  }
}

export function useWishes() {
  const [wishes, setWishes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isPaused, setIsPaused] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );

  const likedIdsRef = useRef(loadLikedIds());
  const deviceIdRef = useRef(getOrCreateDeviceId());

  const fetchWishes = useCallback(async () => {
    try {
      const res = await fetch('/api/wishes', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data.wishes)) return;

      setWishes(
        data.wishes.map((item) => ({
          ...item,
          liked: likedIdsRef.current.has(item._id),
        }))
      );
    } catch {
      // Keep current list on transient network errors
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Update relative timestamps dynamically every 30s
  useEffect(() => {
    const ticker = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(ticker);
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      const hidden = document.hidden;
      setIsPaused(hidden);
      if (!hidden) {
        setNowMs(Date.now());
        fetchWishes();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [fetchWishes]);

  useEffect(() => {
    fetchWishes();
    if (isPaused) return undefined;
    const timer = setInterval(fetchWishes, 5000);
    return () => clearInterval(timer);
  }, [isPaused, fetchWishes]);

  const submitWish = useCallback(
    async (rawName, rawWish) => {
      if (isSubmitting) return { ok: false, error: 'Already sending your wish...' };

      const cleanName = rawName.trim();
      const cleanWish = rawWish.trim();
      if (!cleanName || !cleanWish) {
        return { ok: false, error: 'Please enter both your name and a wish.' };
      }

      const tempId = `temp-${Date.now()}`;
      const optimisticEntry = {
        _id: tempId,
        name: cleanName.slice(0, MAX_NAME),
        wish: cleanWish.slice(0, MAX_WISH),
        createdAt: new Date().toISOString(),
        likes: 0,
        liked: false,
      };

      setWishes((prev) => [optimisticEntry, ...prev]);
      setIsSubmitting(true);

      try {
        const res = await fetch('/api/wishes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: optimisticEntry.name, wish: optimisticEntry.wish }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setWishes((prev) => prev.filter((item) => item._id !== tempId));
          return { ok: false, error: data.error || 'Could not post wish. Please try again.' };
        }

        if (data.wish) {
          setWishes((prev) =>
            prev.map((item) => (item._id === tempId ? { ...data.wish, liked: false } : item))
          );
        }
        return { ok: true };
      } catch {
        setWishes((prev) => prev.filter((item) => item._id !== tempId));
        return { ok: false, error: 'Network error. Could not post wish.' };
      } finally {
        setIsSubmitting(false);
      }
    },
    [isSubmitting]
  );

  const toggleHeart = useCallback(async (id) => {
    let delta = 1;
    let shouldPersist = false;

    setWishes((prev) =>
      prev.map((item) => {
        if (item._id !== id || id.startsWith('temp-')) return item;
        shouldPersist = true;
        const nextLiked = !item.liked;
        delta = nextLiked ? 1 : -1;
        if (nextLiked) likedIdsRef.current.add(id);
        else likedIdsRef.current.delete(id);
        saveLikedIds(likedIdsRef.current);
        return { ...item, liked: nextLiked, likes: Math.max(0, item.likes + delta) };
      })
    );

    if (!shouldPersist) return;
    try {
      const res = await fetch('/api/wishes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, delta, deviceId: deviceIdRef.current }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.wish) {
        setWishes((prev) =>
          prev.map((item) =>
            item._id === id ? { ...data.wish, liked: likedIdsRef.current.has(id) } : item
          )
        );
      }
    } catch {
      // Non-critical UI interaction
    }
  }, []);

  const deleteWish = useCallback(async (id, adminSecret) => {
    if (!adminSecret.trim()) {
      return { ok: false, error: 'Enter admin secret to delete comments.' };
    }
    try {
      const res = await fetch(`/api/wishes?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'x-admin-secret': adminSecret },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'Delete failed.' };
      }
      setWishes((prev) => prev.filter((item) => item._id !== id));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while deleting.' };
    }
  }, []);

  const submitReply = useCallback(async (id, rawName, rawText) => {
    const cleanName = rawName.trim();
    const cleanText = rawText.trim();
    if (!cleanName || !cleanText) {
      return { ok: false, error: 'Enter both your name and a reply.' };
    }
    try {
      const res = await fetch('/api/wishes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          reply: {
            name: cleanName.slice(0, MAX_NAME),
            text: cleanText.slice(0, MAX_WISH),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not post reply.' };
      }
      if (data.wish) {
        setWishes((prev) =>
          prev.map((item) =>
            item._id === id ? { ...data.wish, liked: likedIdsRef.current.has(id) } : item
          )
        );
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error. Could not post reply.' };
    }
  }, []);

  return {
    wishes,
    nowMs,
    isLoading,
    isSubmitting,
    submitWish,
    submitReply,
    toggleHeart,
    deleteWish,
  };
}
