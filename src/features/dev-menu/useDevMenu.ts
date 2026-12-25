import { router } from 'expo-router';
import { useEffect, useEffectEvent, useRef } from 'react';
import { BackHandler } from 'react-native';

import { useUser } from '@/features/auth/session';

import { blockJsSoon } from './blockJs';
import { useDebugAction } from './useDebugAction';
import { useRevealPreview } from './useRevealPreview';
import { useServerUrl } from './useServerUrl';

// The state of the menu, and closing it.
export function useDevMenu() {
  const user = useUser();
  const action = useDebugAction();
  const server = useServerUrl();
  const preview = useRevealPreview();
  const closing = useRef(false);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    // After an action, also a failed one, a screen below the menu can show an old day. And opened by a link
    // there is no screen below. Then to Today: the guards of the root layout send a signed-out user to sign in.
    if (action.name === undefined && router.canGoBack()) router.back();
    else router.dismissTo('/');
  };

  const goBack = useEffectEvent(() => {
    if (preview.card) preview.close();
    else close();
  });
  useEffect(() => {
    const backButton = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    return () => backButton.remove();
  }, []);

  const blockJs = () => {
    if (closing.current) return;
    close();
    blockJsSoon();
  };

  return { user, action, server, preview, close, blockJs };
}
