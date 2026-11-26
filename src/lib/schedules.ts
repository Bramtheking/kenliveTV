/**
 * KenLive - Firestore Schedules Service
 * =======================================
 * Reads schedule slots from the shared Firestore `schedules` collection.
 * Falls back to the static config if Firestore returns nothing.
 *
 * Firestore schedule document shape (from your Firebase console):
 *   title: string
 *   swahiliTitle?: string
 *   startTime: string   "HH:MM"
 *   endTime: string     "HH:MM"
 *   presenter: string
 *   description: string
 *   category: string
 *   isActive: boolean
 *   showSlug?: string
 *   days?: string[]     e.g. ["monday","tuesday"] — if absent, shows every day
 */

import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
} from 'firebase/firestore';
import { getDb } from './firebase';
import { WEEKLY_SCHEDULE, ScheduleSlot, DayOfWeek } from '../config/schedule';

export async function fetchTodaySchedule(day: DayOfWeek): Promise<ScheduleSlot[]> {
  const db = getDb();
  if (!db) return WEEKLY_SCHEDULE[day] || WEEKLY_SCHEDULE.monday;

  try {
    const q = query(
      collection(db, 'schedules'),
      where('isActive', '==', true),
      orderBy('startTime', 'asc')
    );
    const snap = await getDocs(q);
    if (snap.empty) return WEEKLY_SCHEDULE[day] || WEEKLY_SCHEDULE.monday;

    const slots: ScheduleSlot[] = [];
    snap.forEach((doc) => {
      const d = doc.data();
      // If the doc has a `days` array, only include it if today's day is listed
      if (d.days && Array.isArray(d.days)) {
        if (!d.days.includes(day)) return;
      }
      slots.push({
        id: doc.id,
        startTime: d.startTime || '00:00',
        endTime: d.endTime || '01:00',
        title: d.title || 'KenLive Program',
        swahiliTitle: d.swahiliTitle,
        showSlug: d.showSlug || 'kenlive-news-hour',
        presenter: d.presenter || 'KenLive Team',
        category: d.category || 'news',
        description: d.description || '',
        isLiveBroadcast: d.isLiveBroadcast ?? false,
      });
    });

    return slots.length > 0 ? slots : WEEKLY_SCHEDULE[day] || WEEKLY_SCHEDULE.monday;
  } catch (err) {
    console.warn('Firestore schedule fetch failed, using static:', err);
    return WEEKLY_SCHEDULE[day] || WEEKLY_SCHEDULE.monday;
  }
}
