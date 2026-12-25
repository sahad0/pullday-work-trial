import { router } from 'expo-router';
import { useEffect } from 'react';

// Goes back to the Today that is already open, and does not add a second one.
export const openToday = () => router.dismissTo('/');

// For a screen that has nothing to show.
export function BackToToday() {
  useEffect(openToday, []);
  return null;
}
