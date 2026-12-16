import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/hooks/useAuth';

/** Admin area: non-admins are sent home even if they deep-link here. Rules enforce it server-side too. */
export default function AdminLayout() {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />;
}
