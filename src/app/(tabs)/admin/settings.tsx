import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Button, LoadingView, ScreenHeader, TextField } from '@/components/ui';
import { hideOldSellerPhones } from '@/services/books';
import { errorMessage } from '@/services/firestore';
import { getAppSettings, saveAppSettings } from '@/services/settings';

const PHONE = /^(\+?977)?9[78]\d{8}$/;

/** Operator contact details shown to users under Profile → Contact BookDaraz and on their orders. */
export default function AdminSettingsScreen() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hiding, setHiding] = useState(false);
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    getAppSettings(true)
      .then((s) => {
        setPhone(s.supportPhone ?? '');
        setWhatsapp(s.supportWhatsapp ?? '');
        setEmail(s.supportEmail ?? '');
      })
      .catch((e) => Alert.alert('Could not load', errorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  const clean = (v: string) => v.replace(/[\s-]/g, '');
  const phoneError = phone && !PHONE.test(clean(phone)) ? 'Enter a valid mobile number' : undefined;
  const waError = whatsapp && !PHONE.test(clean(whatsapp)) ? 'Enter a valid mobile number' : undefined;
  const emailError = email && !/^\S+@\S+\.\S+$/.test(email.trim()) ? 'Enter a valid email' : undefined;

  const save = async () => {
    if (phoneError || waError || emailError) return;
    setSaving(true);
    try {
      await saveAppSettings({ supportPhone: clean(phone), supportWhatsapp: clean(whatsapp), supportEmail: email });
      Alert.alert('Saved', 'Users will see these under Profile → Contact BookDaraz and on their orders.');
    } catch (e) {
      Alert.alert('Could not save', errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const hidePhones = async () => {
    setHiding(true);
    try {
      const moved = await hideOldSellerPhones();
      Alert.alert('Done', moved ? `${moved} seller numbers are now private.` : 'All seller numbers are already private.');
    } catch (e) {
      Alert.alert('Could not finish', errorMessage(e));
    } finally {
      setHiding(false);
    }
  };

  if (loading) return <LoadingView />;

  return (
    <Screen>
      <ScreenHeader title="App settings" back />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
          <Text className="mb-4 text-sm leading-5 text-gray-500">
            Contact details for BookDaraz support. Leave a field empty to hide that option from users.
          </Text>
          <TextField label="Support phone" placeholder="98XXXXXXXX" keyboardType="phone-pad" value={phone} onChangeText={setPhone} error={phoneError} />
          <TextField label="WhatsApp number" placeholder="98XXXXXXXX" keyboardType="phone-pad" value={whatsapp} onChangeText={setWhatsapp} error={waError} />
          <TextField
            label="Support email"
            placeholder="support@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            error={emailError}
          />
          <Button title="Save" onPress={save} loading={saving} />

          <View className="mt-8 border-t border-gray-100 pt-5">
            <Text className="text-base font-bold text-gray-900">Seller phone numbers</Text>
            <Text className="mb-3 mt-1 text-sm leading-5 text-gray-500">
              Listings made in older app versions stored the number where any user could read it. Run this to make them private. Safe to run again.
            </Text>
            <Button title="Make old numbers private" variant="secondary" loading={hiding} onPress={hidePhones} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
