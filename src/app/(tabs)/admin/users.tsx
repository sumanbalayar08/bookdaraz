import { useCallback, useMemo, useState } from 'react';
import { Alert, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Screen } from '@/components/Screen';
import { SearchBar } from '@/components/SearchBar';
import { SimpleList } from '@/components/SimpleList';
import { Badge, Button, ScreenHeader } from '@/components/ui';
import { useProfile } from '@/hooks/useAuth';
import { useAsyncList } from '@/hooks/useAsyncList';
import { errorMessage } from '@/services/firestore';
import { listUsers, setUserStatus } from '@/services/users';
import type { AppUser, UserStatus } from '@/types';
import { Text } from '@/components/Text';

const STATUS_TONE = { active: 'green', blocked: 'red', suspended: 'amber' } as const;

export default function AdminUsersScreen() {
  const me = useProfile();
  const list = useAsyncList(useCallback(() => listUsers(), []));
  const [query, setQuery] = useState('');

  const users = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list.items;
    return list.items.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.phone ?? '').includes(q));
  }, [list.items, query]);

  const change = (user: AppUser, status: UserStatus) => {
    const verb = status === 'active' ? 'Reactivate' : status === 'blocked' ? 'Block' : 'Suspend';
    Alert.alert(`${verb} ${user.name}?`, status === 'active' ? 'They will be able to use the app again.' : 'They will be signed out and cannot list books or send requests.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: verb,
        style: status === 'active' ? 'default' : 'destructive',
        onPress: async () => {
          const previous = list.items;
          list.setItems(previous.map((u) => (u.id === user.id ? { ...u, status } : u)));
          try {
            await setUserStatus(user.id, status);
          } catch (e) {
            list.setItems(previous);
            Alert.alert('Action failed', errorMessage(e));
          }
        },
      },
    ]);
  };

  return (
    <Screen>
      <ScreenHeader title="Users" back />
      <View className="mb-3">
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search name, email or phone" />
      </View>
      <SimpleList
        {...list}
        items={users}
        onRefresh={list.refresh}
        onRetry={list.retry}
        keyExtractor={(u) => u.id}
        empty={{ title: query ? 'No users match' : 'No users yet' }}
        renderItem={(u) => (
          <View className="mb-3 rounded-xl border border-gray-100 bg-white p-3">
            <View className="flex-row items-center">
              <Avatar uri={u.photoURL} name={u.name} size={44} />
              <View className="ml-3 flex-1">
                <Text className="text-sm font-semibold text-gray-900" numberOfLines={1}>
                  {u.name}
                </Text>
                <Text className="text-xs text-gray-500" numberOfLines={1}>
                  {u.email}
                  {u.phone ? ` · ${u.phone}` : ''}
                </Text>
                <View className="mt-1 flex-row flex-wrap gap-1.5">
                  <Badge label={u.status} tone={STATUS_TONE[u.status]} />
                  {u.role === 'admin' && <Badge label="admin" tone="teal" />}
                </View>
              </View>
            </View>
            {u.id !== me.id && u.role !== 'admin' && (
              <View className="mt-3 flex-row flex-wrap gap-2 border-t border-gray-100 pt-3">
                {u.status !== 'active' && <Button title="Reactivate" size="sm" onPress={() => change(u, 'active')} />}
                {u.status !== 'suspended' && <Button title="Suspend" size="sm" variant="secondary" onPress={() => change(u, 'suspended')} />}
                {u.status !== 'blocked' && <Button title="Block" size="sm" variant="ghost" onPress={() => change(u, 'blocked')} />}
              </View>
            )}
          </View>
        )}
      />
    </Screen>
  );
}
